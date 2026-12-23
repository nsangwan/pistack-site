import { createExecutionContext, SELF, waitOnExecutionContext } from "cloudflare:test";
import { createHash } from "node:crypto";
import { expect, it, vi } from "vitest";
import worker from "../src/index";

const endpoint = "https://pistacks.com/api/v1/service-intake";
const payload = {
  service: "billing-leakage-audit", requestType: "free_scope_check",
  company: "Demo & Co", email: "buyer+test@example.com", billingSystemOrSource: "Stripe",
  notes: "A & B\n3 contracts",
};

function post(body: string, headers = {}, url = endpoint) {
  return new Request(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body });
}

it("prepares a deterministic reference and an encoded draft without caching contact data", async () => {
  const response = await worker.fetch(post(JSON.stringify(payload)), {} as Env);
  expect(response.status).toBe(200);
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  const data = await response.json<{ ok: boolean; delivered: boolean; referenceId: string; mailtoHref: string; nextSteps: string }>();
  expect(data.ok).toBe(true);
  expect(data.delivered).toBe(false);
  expect(data.referenceId).toMatch(/^ref_[a-f0-9]{16}$/);
  expect(data.nextSteps).toContain("no files are needed");
  const draft = new URL(data.mailtoHref);
  expect(draft.pathname).toBe("nitin@pistacks.com");
  for (const field of [data.referenceId, payload.company, payload.email, payload.notes]) {
    expect(draft.searchParams.get("body")).toContain(field);
  }
  const retry = await worker.fetch(post(JSON.stringify(payload)), {} as Env);
  expect(await retry.json()).toEqual(data);
});

it.each([
  ["billing-leakage-audit", "$399"],
  ["excel-sales-dashboard", "$299"],
])("keeps the %s email fallback aligned with the selected request", async (service, price) => {
  const html = await (await SELF.fetch(`https://pistacks.com/services/${service}`)).text();
  const invoice = new URL(/data-invoice-href="([^"]+)"/.exec(html)![1].replaceAll("&amp;", "&"));
  expect(invoice.protocol + invoice.pathname).toBe("mailto:nitin@pistacks.com");
  expect(invoice.searchParams.get("subject")).toContain(price + " Wise B2B invoice");
  expect(invoice.searchParams.get("body")).toContain("approved scope");
  const response = await worker.fetch(post(JSON.stringify({ service, email: payload.email })), {} as Env);
  expect(await response.json()).toMatchObject({
    delivered: false, nextSteps: expect.stringContaining("no files are needed"),
  });
});

it("sends the validated request to Nitin with a safe reply address", async () => {
  const send = vi.fn().mockResolvedValue({ messageId: "test" });
  const env = { INTAKE_EMAIL: { send } } as unknown as Env;
  const request = post(JSON.stringify({ ...payload, notes: "<b>test</b>" }));
  const response = await worker.fetch(request, env);
  const data = await response.json<{ referenceId: string; mailtoHref: string }>();
  expect(data).toMatchObject({ ok: true, delivered: true, nextSteps: expect.stringContaining("24 hours") });
  expect(send).toHaveBeenCalledExactlyOnceWith({
    from: "intake@pistacks.com", to: "nitin.sngwn@gmail.com", replyTo: payload.email,
    subject: "ClearRenewal — Free scope check — " + data.referenceId,
    text: new URL(data.mailtoHref).searchParams.get("body"),
    html: expect.stringContaining("&lt;b&gt;test&lt;/b&gt;"),
  });
});

it.each(["rejected send", "missing binding"])("keeps the draft and reports only a scrubbed error on %s", async mode => {
  const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("ok"));
  try {
    const send = vi.fn().mockRejectedValue(new Error(JSON.stringify(payload)));
    const env = mode === "missing binding" ? {} : { INTAKE_EMAIL: { send } };
    const ctx = createExecutionContext();
    const request = post(JSON.stringify(payload), { "x-ops-telemetry-test": "1" });
    const response = await worker.fetch(request, env as unknown as Env, ctx);
    await waitOnExecutionContext(ctx);
    expect(response.status).toBe(200);
    expect(send).toHaveBeenCalledTimes(mode === "missing binding" ? 0 : 1);
    const data = await response.json<{ referenceId: string; mailtoHref: string }>();
    expect(data).toMatchObject({ ok: true, delivered: false, nextSteps: expect.stringContaining("hasn’t been sent") });
    const draft = new URL(data.mailtoHref);
    expect(draft.protocol).toBe("mailto:");
    expect(draft.pathname).toBe("nitin@pistacks.com");
    expect(draft.searchParams.get("body")).toContain(payload.notes);

    expect(spy).toHaveBeenCalledTimes(2);
    const calls = spy.mock.calls;
    const ops = calls.find(([url]) => url === "https://ops.pistacks.com/v1/ingest");
    const sentry = calls.find(([url]) => String(url).includes(".sentry.io/api/"));
    const message = `Intake email delivery failed for ${payload.service} (${data.referenceId})`;
    expect(JSON.parse(String(ops?.[1]?.body))).toEqual({
      app: "pistack-site", kind: "error", route: "/api/v1/service-intake",
      errorName: "IntakeEmailDeliveryError", message,
    });
    const event = JSON.parse(String(sentry?.[1]?.body).split("\n")[2]);
    expect(event.exception.values).toEqual([{ type: "IntakeEmailDeliveryError", value: message }]);
    for (const [, init] of calls) {
      expect(String(init?.body)).not.toMatch(/lead_intent|buyer\+test|Demo & Co|3 contracts|Stripe/);
    }
  } finally {
    spy.mockRestore();
  }
});

it("rejects malformed and invalid input", async () => {
  const bad = [{ email: "bad" }, { email: "a@example.com\r\nBcc: b@example.com" }, { email: "a@example.com\n" }, { company: [] }, { requestType: "invalid" }, { service: "other" },
    { notes: "x".repeat(3001) }, { billingSystemOrSource: [] }, { notes: "\ud800" }];
  for (const body of ["{", "null", ...bad.map(change => JSON.stringify({ ...payload, ...change }))]) {
    expect((await SELF.fetch(post(body))).status).toBe(400);
  }
});

it("caps actual UTF-8 bytes even without content length", async () => {
  const body = JSON.stringify({ ...payload, notes: "€".repeat(6000) });
  expect((await SELF.fetch(post(body))).status).toBe(413);
  const stream = new Response(body).body;
  const request = new Request(endpoint, { method: "POST", body: stream });
  expect((await worker.fetch(request, {} as Env)).status).toBe(413);
});

it("limits repeated malformed submissions per client", async () => {
  const headers = { "CF-Connecting-IP": "192.0.2.40" };
  for (let i = 0; i < 10; i++) expect((await worker.fetch(post("{", headers), {} as Env)).status).toBe(400);
  expect((await worker.fetch(post("{", headers), {} as Env)).status).toBe(429);
});

it.each([endpoint, endpoint.replace("pistacks.com", "hub.pistacks.com")])(
  "reports only public production invoice intent at %s and omits buyer details", async (endpoint) => {
  const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("ok"));
  try {
    const body = JSON.stringify({ ...payload, service: "excel-sales-dashboard", requestType: "fixed_invoice" });
    const send = vi.fn().mockResolvedValue({ messageId: "test" });
    const env = { INTAKE_EMAIL: { send } } as unknown as Env;
    for (const [url, internal] of [[endpoint, "1"], ["https://localhost/api/v1/service-intake", "0"], [endpoint, "0"]]) {
      send.mockClear();
      const ctx = createExecutionContext();
      const req = post(body, { "x-ops-telemetry-test": "1", "X-PiStack-Internal": internal }, url);
      const res = await worker.fetch(req, env, ctx);
      expect(res.status).toBe(200);
      const data = await res.json<{ delivered: boolean; mailtoHref: string }>();
      expect(data.delivered).toBe(internal !== "1");
      expect(send).toHaveBeenCalledTimes(internal === "1" ? 0 : 1);
      expect(decodeURIComponent(data.mailtoHref)).toContain("$299");
      await waitOnExecutionContext(ctx);
      if (url !== endpoint || internal === "1") expect(spy).not.toHaveBeenCalled();
    }
    expect(spy).toHaveBeenCalledTimes(1);
    const [url, init] = spy.mock.calls[0];
    expect(url).toBe("https://ops.pistacks.com/v1/ingest");
    expect(JSON.parse(String(init?.body))).toEqual({
      app: "pistack-site", kind: "funnel", stage: "lead_intent", route: "/api/v1/service-intake",
      context: "excel-sales-dashboard:fixed_invoice",
    });
  } finally {
    spy.mockRestore();
  }
});

it("links live workbenches from home and their product pages", async () => {
  const home = await (await SELF.fetch("https://hub.pistacks.com/")).text();
  const polarWorkbenches = new Set(["cleardeduct", "clearcatalog"]);
  const entries: Array<[string, string]> = [
    ["ClearDeduct", "cleardeduct"],
    ["ClearDeal", "cleardeal"],
    ["ClearFiduciary", "clearfiduciary"],
    ["ClearCosIng", "clearcosing"],
    ["ClearPO", "clearpo"],
    ["ClearLevel", "clearlevel"],
    ["ClearLease", "clearlease"],
    ["ClearCatalog", "clearcatalog"],
    ["ClearRoof", "clearroof"],
    ["ClearBid", "clearbid"],
    ["ClearDraw", "cleardraw"],
    ["ClearEPR", "clearepr"],
    ["ClearSPA", "clearspa"],
    ["Prop 65 Watch", "prop65watch"],
  ];
  for (const [name, slug] of entries) {
    const href = `href="https://${slug}.pistacks.com"`;
    expect(home).toContain(href);
    expect(home).toContain(`href="/products/${slug}"`);
    const product = await SELF.fetch("https://hub.pistacks.com/products/" + slug);
    expect(product.status).toBe(200);
    const html = await product.text();
    expect(html).toContain(`<h1>${name}</h1>`);
    expect(html).toContain(href);
    if (polarWorkbenches.has(slug)) {
      expect(html).toMatch(/https:\/\/buy\.polar\.sh\/polar_cl_/);
    } else {
      expect(html).not.toMatch(/polar\.sh/i);
    }
  }
});

it.each([
  ["cleardraw", "$149/month for up to 12 draws"],
  ["clearepr", "$149/file"],
  ["clearspa", "$149/month Solo · $299/month Team"],
])("shows Wise invoice pricing on the %s card and profile", async (slug, price) => {
  const home = await (await SELF.fetch("https://hub.pistacks.com/")).text();
  const card = home.split(`id="product-${slug}"`)[1]?.split("</article>")[0];
  const profile = await (await SELF.fetch("https://hub.pistacks.com/products/" + slug)).text();
  expect(card).toContain(price + " · Wise B2B invoice");
  expect(card).not.toMatch(/polar\.sh/i);
  expect(profile).toContain(price + " · Wise B2B invoice");
});

it.each([
  ["clearfiduciary", "$29/file (capped 150 pages)"],
  ["clearpo", "$19 5-Shipment Pack · $29/mo Ops · $79/mo Agency"],
  ["clearlevel", "$29 Single · $79 3-Pack · $49/mo Solo · $149/mo Team"],
  ["clearlease", "$29/lease · $299/building"],
  ["clearroof", "$19 homeowner · $49/mo PM"],
])("shows direct invoice pricing on the %s profile", async (slug, price) => {
  const html = await (await SELF.fetch("https://hub.pistacks.com/products/" + slug)).text();
  expect(html).toContain(price + " · Direct B2B invoice");
});

it.each(["billing-leakage-audit", "excel-sales-dashboard"])("keeps Polar checkout off the entire %s page", async slug => {
  const response = await SELF.fetch("https://pistacks.com/services/" + slug);
  expect(response.status).toBe(200);
  expect(await response.text()).not.toMatch(/buy\.polar\.sh/i);
});

it("preserves all four lifetime and sunset clauses byte for byte", async () => {
  const html = await (await SELF.fetch("https://pistacks.com/terms")).text();
  const section = html.slice(html.indexOf("    <h2>4. Lifetime Licenses"), html.indexOf("    <h2>5. AI-Metered"));
  expect(section.match(/<li>/g)).toHaveLength(4);
  expect(createHash("sha256").update(section).digest("hex")).toBe(
    "d46da911b3e014f237e848aeb4a8917b412fb76975bbe66155d82e1f2151d1d4"
  );
});

it("links the ClearInvoice and ClearSheet workbenches with their existing profiles", async () => {
  const home = await (await SELF.fetch("https://hub.pistacks.com/")).text();
  for (const slug of ["clearinvoice-eu", "clearsheet-mcp"]) {
    expect(home).toContain(`href="/products/${slug}"`);
    expect(home).toContain(`href="https://${slug.split("-")[0]}.pistacks.com${slug === "clearinvoice-eu" ? "/setup" : ""}"`);
  }
});

it("discloses optional AI processing and intake email on the privacy page", async () => {
  const html = await (await SELF.fetch("https://pistacks.com/privacy")).text();
  for (const phrase of ["ClearLease and ClearDeal", "mask personal identifiers (PII) in your browser",
    "ClearFiduciary", "export PDF pages as PNG or JPEG images", "Redact sensitive identifiers",
    "zero-upload local CSV mode", "paid OpenAI Vision API", "gpt-5.4-mini", "response storage turned off", "Cloudflare Workers AI",
    "Neither OpenAI nor Cloudflare", "service request"]) expect(html).toContain(phrase);
  expect(html).not.toMatch(/gemini|store:\s*false/i);
});

it.each([
  { company_website: "https://bot.example" },
  { email: "Ryan@submiapp.com" },
  { notes: "We can submit your startup to 500+ directories" },
  { billingSystemOrSource: "List PiStack in our AI directory" },
  { company: "We offer paid directory submissions" },
])("silently drops spam without mail or telemetry %j", async change => {
  const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("ok"));
  try {
    const send = vi.fn();
    const ctx = createExecutionContext();
    const request = post(JSON.stringify({ ...payload, ...change }), { "x-ops-telemetry-test": "1" });
    const response = await worker.fetch(request, { INTAKE_EMAIL: { send } } as unknown as Env, ctx);
    await waitOnExecutionContext(ctx);
    expect(await response.json()).toEqual({ ok: true });
    expect(send).not.toHaveBeenCalled();
    expect(spy).not.toHaveBeenCalled();
  } finally {
    spy.mockRestore();
  }
});

it.each(["billing-leakage-audit", "excel-sales-dashboard"])("accepts email alone and directory buyers on %s", async service => {
  for (const extra of [{}, { notes: "Check Stripe revenue for our directory https://example.org", company_website: " " }]) {
    const send = vi.fn().mockResolvedValue({});
    const request = post(JSON.stringify({ service, email: payload.email, ...extra }));
    const response = await worker.fetch(request, { INTAKE_EMAIL: { send } } as unknown as Env);
    expect(await response.json()).toMatchObject({
      delivered: true, nextSteps: expect.stringContaining("redacted scope within 24 hours"),
    });
    expect(send).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      replyTo: payload.email, subject: expect.stringContaining("Free scope check"),
    }));
  }
});

it.each(["USD", "GBP", "EUR"] as const)("propagates %s invoice currency into draft and send_email payload", async currency => {
  const send = vi.fn().mockResolvedValue({ messageId: "test" });
  const env = { INTAKE_EMAIL: { send } } as unknown as Env;
  const req = post(JSON.stringify({
    service: "billing-leakage-audit",
    requestType: "fixed_invoice",
    currency,
    email: "vcfo@ukfirm.co.uk",
    notes: "4 Stripe contracts",
  }));
  const res = await worker.fetch(req, env);
  expect(res.status).toBe(200);
  const data = await res.json<{ ok: boolean; currency: string; delivered: boolean; referenceId: string; mailtoHref: string }>();
  expect(data).toMatchObject({ ok: true, currency, delivered: true });
  const draft = new URL(data.mailtoHref);
  expect(draft.searchParams.get("subject")).toBe(`ClearRenewal — Fixed $399 B2B invoice (${currency}) — ${data.referenceId}`);
  expect(draft.searchParams.get("body")).toContain(`Invoice currency: ${currency}`);
  expect(send).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    subject: `ClearRenewal — Fixed $399 B2B invoice (${currency}) — ${data.referenceId}`,
    text: expect.stringContaining(`Invoice currency: ${currency}`),
    html: expect.stringContaining(`Invoice currency: ${currency}`),
  }));
});

it.each(["CAD", "JPY", "usd", "gbp", "", null, 123, "<script>"])("rejects disallowed currency %j on service intake", async currency => {
  const res = await SELF.fetch(post(JSON.stringify({ ...payload, currency })));
  expect(res.status).toBe(400);
});

it("returns null Polar URLs from /api/v1/config when env vars are unset and allows HEAD/OPTIONS", async () => {
  const res = await SELF.fetch("https://pistacks.com/api/v1/config");
  expect(res.status).toBe(200);
  expect(res.headers.get("Cache-Control")).toBe("no-store");
  expect(await res.json()).toEqual({
    polarAuditCheckoutUrl: null,
    polarDashboardCheckoutUrl: null,
    supportedCurrencies: ["USD", "GBP", "EUR"],
  });
  const head = await SELF.fetch("https://pistacks.com/api/v1/config", { method: "HEAD" });
  expect(head.status).toBe(200);
  expect(await head.text()).toBe("");
  const postRes = await SELF.fetch("https://pistacks.com/api/v1/config", { method: "POST" });
  expect(postRes.status).toBe(405);
});

it("validates Polar checkout URLs in /api/v1/config and rejects unsafe or non-Polar URLs", async () => {
  const validAudit = "https://buy.polar.sh/polar_cl_audit123";
  const validDashboard = "https://polar.sh/pistack/checkout/dash456";
  const okRes = await worker.fetch(new Request("https://pistacks.com/api/v1/config"), {
    POLAR_CHECKOUT_AUDIT_URL: `  ${validAudit}  `,
    POLAR_CHECKOUT_DASHBOARD_URL: validDashboard,
  } as unknown as Env);
  expect(okRes.status).toBe(200);
  expect(await okRes.json()).toEqual({
    polarAuditCheckoutUrl: validAudit,
    polarDashboardCheckoutUrl: validDashboard,
    supportedCurrencies: ["USD", "GBP", "EUR"],
  });

  const invalidUrls = [
    "http://buy.polar.sh/polar_cl_insecure",
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "https://evil.com/buy.polar.sh/checkout",
    "https://buy.polar.sh.evil.com/polar_cl_spoof",
    "https://user:pass@buy.polar.sh/polar_cl_creds",
    "https://buy.polar.sh:8443/polar_cl_port",
    "https://polar.sh/",
    "not-a-url",
  ];
  for (const bad of invalidUrls) {
    const res = await worker.fetch(new Request("https://pistacks.com/api/v1/config"), {
      POLAR_CHECKOUT_AUDIT_URL: bad,
      POLAR_CHECKOUT_DASHBOARD_URL: bad,
    } as unknown as Env);
    expect(await res.json(), bad).toEqual({
      polarAuditCheckoutUrl: null,
      polarDashboardCheckoutUrl: null,
      supportedCurrencies: ["USD", "GBP", "EUR"],
    });
  }
});

it.each([
  ["billing-leakage-audit", "POLAR_CHECKOUT_AUDIT_URL", "https://buy.polar.sh/polar_cl_audit123", "$399"],
  ["excel-sales-dashboard", "POLAR_CHECKOUT_DASHBOARD_URL", "https://polar.sh/pistack/checkout/dash456", "$299"],
])("renders validated Polar card checkout on %s only when configured with a valid Polar URL", async (slug, envKey, validUrl, price) => {
  const withValid = await worker.fetch(
    new Request(`https://pistacks.com/services/${slug}`),
    { [envKey]: validUrl } as unknown as Env
  );
  expect(withValid.status).toBe(200);
  const validHtml = await withValid.text();
  expect(validHtml).toContain(`href="${validUrl}" data-ops-stage="upgrade_click" data-ops-context="${slug}:polar_checkout"`);
  expect(validHtml).toContain(`Pay ${price} by card (Polar)`);

  const withInvalid = await worker.fetch(
    new Request(`https://pistacks.com/services/${slug}`),
    { [envKey]: "javascript:alert(1)" } as unknown as Env
  );
  expect(withInvalid.status).toBe(200);
  const invalidHtml = await withInvalid.text();
  expect(invalidHtml).not.toContain("javascript:alert");
  expect(invalidHtml).not.toContain("by card (Polar)");
});
