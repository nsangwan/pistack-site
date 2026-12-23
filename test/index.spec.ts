import { createExecutionContext, SELF, waitOnExecutionContext } from "cloudflare:test";
import { describe, expect, it, vi } from "vitest";
import { PRODUCTS } from "../src/catalog";
import worker from "../src/index";

describe("pistacks.com Worker Suite Hub", () => {
  it("keeps Polar checkout links on software cards and out of services", async () => {
    const html = await (await SELF.fetch("https://hub.pistacks.com/")).text();
    expect(html.split('id="services"')[1].split("</section>")[0]).not.toMatch(/polar/i);
    const software = PRODUCTS.filter(p => p.checkoutUrl?.startsWith("https://buy.polar.sh/"));
    expect(software).toHaveLength(10);
    for (const product of software) {
      expect(html).toContain(`href="${product.checkoutUrl}" data-ops-stage="upgrade_click" data-ops-context="pro:${product.slug}"`);
    }
    expect(html).toContain('href="https://buy.polar.sh/polar_cl_Gz7KtX0d4SmhRht7dndfGVIDMQwPQlkYD3ppU4YFR2G" data-ops-stage="upgrade_click" data-ops-context="pro:clearcatalog">Buy Solo ($149)</a>');
    expect(html).toContain('href="https://buy.polar.sh/polar_cl_ITL1AF07zEtGfyzGfBmYHC19pYk0b07hqV0WS0MdoJM" data-ops-stage="upgrade_click" data-ops-context="pro:cleardeduct">Buy one batch ($12)</a>');
    expect(html).toContain('href="https://buy.polar.sh/polar_cl_NnpQJi8twMGRFuVQgc00G8zj0XcMu16e5Aiys11Saxo" data-ops-stage="upgrade_click" data-ops-context="pro:cleardora">Subscribe (ClearDORA Pro $149/mo)</a>');
  });

  it.each([
    ["excel-sales-dashboard", "$299", "excel-sales-dashboard-sample.xlsx"],
    ["billing-leakage-audit", "$399", "clearrenewal-leakage-audit-sample.xlsx"],
  ])("offers inline scoping, sample and invoicing on %s", async (slug, price, sample) => {
    for (const query of ["", "?checkout=success"]) {
      const html = await (await SELF.fetch(`https://pistacks.com/services/${slug}${query}`)).text();
      expect(html).not.toMatch(/buy\.polar\.sh/i);
      expect(html).toContain('href="#scope-intake">Request free scope check</a>');
      expect(html).toContain('<form id="scope-intake" action="/api/v1/service-intake" method="post"');
      expect(html).toContain(`name="service" value="${slug}"`);
      for (const name of ["email", "requestType", "currency", "notes"]) {
        expect(html).toContain(`name="${name}"`);
      }
      for (const code of ["USD", "GBP", "EUR"]) {
        expect(html).toContain(`name="currency" value="${code}"`);
      }
      expect(html).toContain(`data-mode="fixed_invoice" aria-pressed="false" data-ops-stage="upgrade_click" data-ops-context="${slug}:invoice_mode"`);
      expect(html).toContain("Or email nitin@pistacks.com directly");
      expect(html).toContain("Copy scope summary");
      expect(html).toContain('name="company_website" tabindex="-1" autocomplete="off"');
      expect(html).not.toMatch(/name="(?:company|billingSystemOrSource)"|data-ops-stage="lead_intent"/);
      expect(html.match(/<input[^>]+ required>/g)).toEqual([expect.stringContaining('name="email"')]);
      expect(html).toContain(">Get my free scope</button>");
      expect(html).not.toMatch(/don’t save your contact details/i);
      expect(html).toContain(`download href="/samples/${sample}" data-ops-stage="proof_click"`);
      const invoice = html.split("Already scoped? ")[1].split("</a>")[0];
      expect(invoice).toContain(`>Request a fixed ${price} Wise B2B invoice`);
      expect(invoice).toContain('href="#scope-intake" data-select-request="invoice"');
      expect(invoice).not.toContain("mailto:");
      expect(html).toContain(`name="requestType" value="free_scope_check"`);
      const receipt = html.split('<div id="intake-result"')[1].split('</div>')[0];
      const links = receipt.match(/<a [^>]+>/g);
      expect(links).toHaveLength(2);
      for (const link of links!) expect(link).toContain('href="mailto:nitin@pistacks.com"');
      expect(html).toMatch(/#scope-intake button\[type="submit"\]\s*\{[^}]*min-height:\s*44px/);
    }
  });

  it.each([
    ["www.pistacks.com", "pistacks.com"],
    ["pistack.preps.in", "hub.pistacks.com"],
    ["www.hub.pistacks.com", "hub.pistacks.com"],
    ["clearmark.preps.in", "clearmark.pistacks.com"],
    ["cleartest.preps.in", "cleartest.pistacks.com"],
    ["clearbudget.preps.in", "clearbudget.pistacks.com"],
    ["clearlabels.preps.in", "clearlabels.pistacks.com"],
  ])("permanently redirects %s to %s with path and query intact", async (from, to) => {
    for (const path of ["/", "/docs/a%20b?ref=a%2Fb&ref=c+d", "/logo.png?v=2"]) {
      for (const method of ["GET", "HEAD"]) {
        const res = await SELF.fetch(`https://${from}${path}`, { method, redirect: "manual" });
        expect(res.status).toBe(301);
        expect(res.headers.get("location")).toBe(`https://${to}${path}`);
      }
    }
  });

  it("supports HEAD on hub pages, discovery, static assets and Atlassian docs", async () => {
    const urls = [
      "/", "/health", "/mcp", "/.well-known/mcp.json", "/.well-known/mcp/server-card.json",
      "/llms.txt", "/logo.png", "/sitemap.xml",
    ]
      .map((path) => `https://hub.pistacks.com${path}`);
    for (const app of ["clearmark", "cleartest", "clearbudget", "clearlabels"]) {
      for (const path of ["/", "/docs", "/eula", "/privacy"]) {
        urls.push(`https://${app}.pistacks.com${path}`);
      }
    }
    for (const url of urls) {
      const response = await SELF.fetch(url, { method: "HEAD", redirect: "manual" });
      expect(response.status, url).toBe(200);
      expect(await response.text(), url).toBe("");
    }
  });

  it("links the ClearDORA profile to its compiler, validator and MCP server", async () => {
    const res = await SELF.fetch("https://hub.pistacks.com/products/cleardora");
    expect(res.status).toBe(200);
    const html = await res.text();
    for (const value of [
      "ClearDORA", "$149/mo", "30-rule", "ITS (EU) 2024/2956", "EBA Framework 4.0",
      "15-template xBRL-CSV ZIP", "/supplier/:token", "NCA hubs", 'href="https://cleardora.pistacks.com"',
      "https://cleardora.pistacks.com/dora-xbrl-csv-validator", "https://cleardora.pistacks.com/mcp",
    ]) expect(html).toContain(value);
  });

  it("directs private Apify pipeline inquiries to support", async () => {
    const res = await SELF.fetch("https://hub.pistacks.com/products/apify-google-play-intel-scraper");
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("Private · Cloud run verified");
    expect(html).toContain('href="/support">Ask about availability');
    expect(html).not.toContain("https://apify.com/");
  });

  it("renders homepage with accessible rail filter tabs, responsive matrix, and Organization JSON-LD", async () => {
    const res = await SELF.fetch("https://hub.pistacks.com/");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    const csp = res.headers.get("content-security-policy") ?? "";
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("script-src 'self' 'unsafe-inline' https://ops.pistacks.com https://static.cloudflareinsights.com");
    expect(csp).toContain("connect-src 'self' https://ops.pistacks.com https://cloudflareinsights.com");
    const html = await res.text();
    expect(html).toContain('<link rel="canonical" href="https://hub.pistacks.com/">');
    expect(html).toContain('href="https://pistacks.com">B2B Sourcing Network');
    expect(html).toContain("Business tools that check messy files");
    expect(html).toContain('role="tablist"');
    expect(html).toContain('id="catalog-search"');
    expect(html).toContain("ClearInvoice EU");
    expect(html).toContain("ClearRecon");
    expect(html).toContain("ClearCBAM");
    expect(html).toContain("ClearDPP");
    expect(html).toContain("ClearDPP Pro $99/mo");
    expect(html).toContain("https://cleardpp.pistacks.com/pricing");
    expect(html).toContain("AgentReady");
    expect(html).toContain("AgentReady Pro $99/mo");
    expect(html).toContain("https://buy.polar.sh/polar_cl_1fmaBRsouwWWV63Cnj7PH6WjH7gncyPkGtsPM1SE7ps");
    expect(html).toContain("ClearApprove for monday.com");
    expect(html).toContain("Submitted to monday.com Marketplace");
    expect(html).toContain("All Live Tools (46)");
    expect(html).toContain("Prop 65 Watch");
    expect(html).toContain("https://prop65watch.pistacks.com");
    expect(html).toContain("ClearDORA Pro $149/mo");
    expect(html).toContain("Try a Popular Free Checker in 1 Click");
    expect(html).toContain("https://clearinvoice.pistacks.com/stripe-to-xrechnung");
    expect(html).toContain("https://cleardpp.pistacks.com/eu-battery-passport-qr-checker");
    expect(html).toContain("https://clearcbam.pistacks.com/cn-7318-fasteners-cbam-calculator");
    expect(html).toContain("https://agentready.pistacks.com/leaderboard");
    expect(html).toContain("https://clearrecon.pistacks.com/tally-vendor-reconciliation");
    expect(html).toContain("https://cleardora.pistacks.com/dora-xbrl-csv-validator");
    expect(html.match(/class="validator-card"/g)).toHaveLength(7);
    expect(html).toContain('data-ops-stage="real_run"');
    expect(html).toContain('data-ops-stage="upgrade_click"');
    expect(html).toContain("https://ops.pistacks.com/v1/beacon");
    expect(html).toContain('https://ops.pistacks.com/beacon.js');
    expect(html).toContain("data-ops-report");
    expect(html).toContain("application/ld+json");
  });

  it("links both fixed-price services from the homepage and discovery file", async () => {
    for (const path of ["/", "/llms.txt"]) {
      const body = await (await SELF.fetch("https://hub.pistacks.com" + path)).text();
      expect(body).toContain("ClearInvoice EU Setup");
      expect(body).toContain("$329 / $649 / $1,089");
      expect(body).toContain("€299 / €599 / €999");
      expect(body).toContain("https://clearinvoice.pistacks.com/setup");
      expect(body).toContain("ClearRenewal Revenue-Leakage Audit");
      expect(body).toContain("$399");
      expect(body).toContain("/services/billing-leakage-audit");
    }
  });

  it.each(["?source=polar&audit_paid=clearrenewal&ref=a%2Fb&ref=c+d", "?source=polar", "?audit_paid="])(
    "preserves legacy checkout returns on the apex for %s", async query => {
      const response = await SELF.fetch("https://pistacks.com/" + query, { redirect: "manual" });
      expect(response.status).toBe(302);
      expect(response.headers.get("Location")).toBe("https://hub.pistacks.com/" + query);
      expect(response.headers.get("Cache-Control")).toBe("no-store");
    }
  );

  it.each(["preview.test", "pistacks.com.example", "unknown.pistacks.com.", "constructor", "__proto__"])(
    "rejects unrecognized host %s before routing", async host => {
      for (const path of ["/", "/services/clearrenewal-audit", "/api/v1/service-intake", "/logo.png"]) {
        const response = await worker.fetch(new Request(`https://${host}${path}`), {} as Env);
        expect(response.status).toBe(421);
      }
    }
  );

  it("normalizes trailing dots before routing apex, hub, alias and Atlassian requests", async () => {
    const get = (host: string) => worker.fetch(new Request(`https://${host}/`), {} as Env);
    expect((await get("pistacks.com.")).status).toBe(503);
    expect((await get("127.0.0.1")).status).toBe(503);
    expect(await (await get("hub.pistacks.com..")).text()).toContain('rel="canonical" href="https://hub.pistacks.com/"');
    expect((await get("www.pistacks.com.")).headers.get("Location")).toBe("https://pistacks.com/");
    expect(await (await get("clearmark.pistacks.com.")).text()).toContain("Runs on Atlassian");
  });

  it("shows uncached audit instructions only on the ClearRenewal return", async () => {
    const res = await SELF.fetch("https://hub.pistacks.com/?source=polar&audit_paid=clearrenewal");
    expect(res.headers.get("cache-control")).toBe("no-store");
    const banner = (await res.text()).split('<section class="hero">')[0];
    expect(banner).toContain('class="audit-confirmation"');
    expect(banner).toContain("mailto:nitin@pistacks.com");
    expect(banner).toContain("invoice or reference number");
    expect(banner).toContain("1–5 redacted signed agreement PDFs");
    expect(banner).toContain("subscription or invoice CSV");
    expect(banner).toContain("48-hour clock");
    for (const query of ["", "?audit_paid=other"]) {
      const home = await SELF.fetch("https://hub.pistacks.com/" + query);
      expect(await home.text()).not.toContain('class="audit-confirmation"');
    }
  });

  const clearSheetCheckout = "https://buy.polar.sh/polar_cl_nQPtlPd2Yfnh5jXgud3w40IdkbroAqFWbrcL22pDYzD";

  it("attributes ClearSheet compiler, skill and credit-pack clicks on the homepage", async () => {
    const html = await (await SELF.fetch("https://hub.pistacks.com/")).text();
    expect(html).toContain('href="https://clearsheet.pistacks.com" data-ops-stage="upgrade_click" data-ops-context="home:clearsheet-mcp">Open ClearSheet Workbook Compiler</a>');
    const pro = 'data-ops-stage="upgrade_click" data-ops-context="pro:clearsheet-mcp"';
    expect(html).toContain(`href="https://clawhub.ai/nsangwan/skills/clearsheet-mcp" ${pro}`);
    expect(html).toContain(`href="${clearSheetCheckout}" ${pro}>Buy 500 credits for $10</a>`);
  });

  it("serves the canonical ClearSheet profile with MCP and one-time pricing", async () => {
    const url = "https://hub.pistacks.com/products/clearsheet-mcp";
    const res = await SELF.fetch(url);
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain(`<link rel="canonical" href="${url}">`);
    expect(html).toContain("https://clearsheet.pistacks.com/mcp");
    expect(html).toContain(`href="${clearSheetCheckout}"`);
    expect(html).toContain("100 free credits · $10 / 500 or $29 / 2,000 credits");
  });

  it("serves /.well-known/mcp.json with CORS and all 32 Streamable HTTP server definitions", async () => {
    const res = await SELF.fetch("https://hub.pistacks.com/.well-known/mcp.json");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/json; charset=utf-8");
    expect(res.headers.get("cache-control")).toBe("public, max-age=300");
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    expect(res.headers.has("set-cookie")).toBe(false);
    const raw = await res.text();
    expect(raw).toContain("cleardeal.pistacks.com/mcp");
    expect(raw).toContain("cleardeduct.pistacks.com/mcp");
    const body = JSON.parse(raw) as {
      publisher: { name: string };
      serverCard: string;
      servers: Array<{
        id: string;
        endpoint: string;
        serverCard: string;
        llmsTxt?: string;
        websiteUrl?: string;
        registryName?: string;
        tools?: string[];
      }>;
    };
    expect(body.publisher).toMatchObject({
      name: "PiStack",
      url: "https://hub.pistacks.com",
      support_email: "hello@pistacks.com",
      logo: "https://hub.pistacks.com/logo.png",
    });
    expect(body.serverCard).toBe("https://hub.pistacks.com/.well-known/mcp/server-card.json");
    expect(body.servers).toHaveLength(32);
    expect(body.servers.map((s) => s.endpoint)).toEqual([
      "https://clearsheet.pistacks.com/mcp",
      "https://clearinvoice.pistacks.com/mcp",
      "https://clearrecon.pistacks.com/mcp",
      "https://agentready.pistacks.com/mcp",
      "https://clearintake.pistacks.com/mcp",
      "https://clearsync.pistacks.com/mcp",
      "https://clearcbam.pistacks.com/mcp",
      "https://cleardpp.pistacks.com/mcp",
      "https://cleardora.pistacks.com/mcp",
      "https://clearpo.pistacks.com/mcp",
      "https://cleardeduct.pistacks.com/mcp",
      "https://clearlevel.pistacks.com/mcp",
      "https://clearcatalog.pistacks.com/mcp",
      "https://clearlease.pistacks.com/mcp",
      "https://cleardeal.pistacks.com/mcp",
      "https://clearcosing.pistacks.com/mcp",
      "https://clearfiduciary.pistacks.com/mcp",
      "https://cleardraw.pistacks.com/mcp",
      "https://prop65watch.pistacks.com/mcp",
      "https://subguard.pistacks.com/mcp",
      "https://clearepr.pistacks.com/mcp",
      "https://clearspa.pistacks.com/mcp",
      "https://clearcast.pistacks.com/mcp",
      "https://clearapprove.pistacks.com/mcp",
      "https://wageproof.pistacks.com/mcp",
      "https://recallshield.pistacks.com/mcp",
      "https://abatewatch.pistacks.com/mcp",
      "https://demurrageguard.pistacks.com/mcp",
      "https://tailradar.pistacks.com/mcp",
      "https://practicepulse.pistacks.com/mcp",
      "https://certvault.pistacks.com/mcp",
      "https://tikappeal.pistacks.com/mcp",
    ]);
    for (const server of body.servers) {
      const origin = new URL(server.endpoint).origin;
      expect(server.serverCard).toBe(`${origin}/.well-known/mcp/server-card.json`);
    }
    const registryNames = body.servers.map((s) => s.registryName).filter((name): name is string => Boolean(name));
    expect(registryNames).toHaveLength(20);
    expect(registryNames).toEqual([
      "io.github.nsangwan/clearsheet-mcp",
      "io.github.nsangwan/clearinvoice-eu",
      "io.github.nsangwan/clearrecon",
      "io.github.nsangwan/agentready",
      "io.github.nsangwan/clearintake",
      "io.github.nsangwan/clearsync",
      "io.github.nsangwan/clearcbam",
      "io.github.nsangwan/cleardpp",
      "io.github.nsangwan/cleardora",
      "com.pistacks.clearpo/clearpo",
      "com.pistacks.cleardeduct/cleardeduct",
      "com.pistacks.clearlevel/clearlevel",
      "com.pistacks.cleardeal/cleardeal",
      "com.pistacks.clearcosing/clearcosing",
      "com.pistacks.prop65watch/prop65-watch",
      "com.pistacks.subguard/subguard-ca",
      "com.pistacks.clearepr/clearepr",
      "com.pistacks.clearspa/clearspa",
      "io.github.nsangwan/clearcast-monday",
      "io.github.nsangwan/clearapprove-monday",
    ]);
    expect(body.servers.find((s) => s.id === "clearpo")).toMatchObject({
      registryName: "com.pistacks.clearpo/clearpo",
      tools: ["reconcile_shipment", "apply_po_override", "draft_supplier_credit_claim"],
    });
    expect(body.servers.find((s) => s.id === "clearlevel")?.registryName).toBe("com.pistacks.clearlevel/clearlevel");
    expect(body.servers.find((s) => s.id === "clearcosing")?.registryName).toBe("com.pistacks.clearcosing/clearcosing");
    expect(body.servers.find((s) => s.id === "prop65-catalog-watch")?.registryName).toBe("com.pistacks.prop65watch/prop65-watch");
    expect(body.servers.find((s) => s.id === "subguard-ca")).toMatchObject({
      registryName: "com.pistacks.subguard/subguard-ca",
      tools: ["audit_ca_subcontractor_roster", "check_ca_cslb_license"],
    });
    expect(body.servers.find((s) => s.id === "clearepr")).toMatchObject({
      registryName: "com.pistacks.clearepr/clearepr",
      endpoint: "https://clearepr.pistacks.com/mcp",
      serverCard: "https://clearepr.pistacks.com/.well-known/mcp/server-card.json",
      tools: ["sample", "reconcile", "action"],
    });
    expect(body.servers.find((s) => s.id === "clearspa")).toMatchObject({
      registryName: "com.pistacks.clearspa/clearspa",
      endpoint: "https://clearspa.pistacks.com/mcp",
      serverCard: "https://clearspa.pistacks.com/.well-known/mcp/server-card.json",
      tools: ["list_sample_spa", "reconcile_spa"],
    });
    expect(body.servers.find((s) => s.id === "clearcast-monday")).toMatchObject({
      registryName: "io.github.nsangwan/clearcast-monday",
      endpoint: "https://clearcast.pistacks.com/mcp",
      serverCard: "https://clearcast.pistacks.com/.well-known/mcp/server-card.json",
      llmsTxt: "https://clearcast.pistacks.com/llms.txt",
      websiteUrl: "https://clearcast.pistacks.com",
      tools: ["compile_monday_formula", "list_formula_templates"],
    });
    expect(body.servers.find((s) => s.id === "clearapprove-monday")).toMatchObject({
      registryName: "io.github.nsangwan/clearapprove-monday",
      endpoint: "https://clearapprove.pistacks.com/mcp",
      serverCard: "https://clearapprove.pistacks.com/.well-known/mcp/server-card.json",
      llmsTxt: "https://clearapprove.pistacks.com/llms.txt",
      websiteUrl: "https://clearapprove.pistacks.com",
      tools: ["compile_approval_rule", "evaluate_approval_routing"],
    });
    expect(body.servers.find((s) => s.id === "wageproof")).toMatchObject({
      name: "WageProof",
      endpoint: "https://wageproof.pistacks.com/mcp",
      tools: ["preflight_check"],
    });
    expect(body.servers.find((s) => s.id === "recallshield")).toMatchObject({
      name: "RecallShield",
      endpoint: "https://recallshield.pistacks.com/mcp",
      tools: ["check_manifest_rows", "lookup_recall_feed", "normalize_recall_text"],
    });
    expect(body.servers.find((s) => s.id === "abatewatch")).toMatchObject({
      name: "AbateWatch",
      endpoint: "https://abatewatch.pistacks.com/mcp",
      tools: ["search_osha_inspections", "search_osha_citations", "get_contest_clock"],
    });
    expect(body.servers.find((s) => s.id === "demurrageguard")).toMatchObject({
      name: "DemurrageGuard",
      endpoint: "https://demurrageguard.pistacks.com/mcp",
      tools: ["audit_dd_invoice", "check_fmc_scope", "validate_outbound_nvocc_invoice"],
    });
    expect(body.servers.find((s) => s.id === "tailradar")).toMatchObject({
      name: "tailradar",
      endpoint: "https://tailradar.pistacks.com/mcp",
      tools: ["search_tail_transfers", "list_year_two_renewals", "list_47_40_expirations", "lookup_tail_record"],
    });
    expect(body.servers.find((s) => s.id === "practicepulse")).toMatchObject({
      name: "PracticePulse",
      endpoint: "https://practicepulse.pistacks.com/mcp",
      purpose: expect.stringContaining("Solo Rep $79/mo, Regional Agency $199/mo, Nationwide & MCP API $399/mo"),
      tools: ["list_new_practices", "get_practice_brief", "list_deactivated_npis"],
    });
    expect(body.servers.find((s) => s.id === "certvault")).toMatchObject({
      name: "CertVault",
      endpoint: "https://certvault.pistacks.com/mcp",
      purpose: expect.stringContaining("Free for 5 certificates, Starter $19/mo for 100, Growth $59/mo for 500, Wholesale Plus $149/mo"),
      tools: ["check_resale_reciprocity", "build_shopify_exemption_mutation", "list_certvault_plans"],
    });
    expect(body.servers.find((s) => s.id === "tikappeal")).toMatchObject({
      name: "TikAppeal",
      endpoint: "https://tikappeal.pistacks.com/mcp",
      purpose: expect.stringContaining("Single case $39 once, Seller Shield $79/mo for 6 cases, Agency Desk $199/mo for 25 cases"),
      tools: ["triage_ahr_violation", "audit_consistency_redflags", "get_tsp_plans"],
    });

    const headRes = await SELF.fetch("https://hub.pistacks.com/.well-known/mcp.json", { method: "HEAD" });
    expect(headRes.status).toBe(200);
    expect(headRes.headers.get("content-type")).toBe("application/json; charset=utf-8");
    expect(headRes.headers.get("cache-control")).toBe("public, max-age=300");
    expect(headRes.headers.get("access-control-allow-origin")).toBe("*");
    expect(headRes.headers.has("set-cookie")).toBe(false);
    expect(await headRes.text()).toBe("");

    for (const path of ["/.well-known/mcp.json", "/mcp.json"]) {
      const postRes = await SELF.fetch(`https://hub.pistacks.com${path}`, { method: "POST" });
      expect(postRes.status, path).toBe(405);
      expect(postRes.headers.get("allow")).toBe("GET, HEAD, OPTIONS");
      expect(postRes.headers.get("cache-control")).toBe("no-store");
    }
  });

  it("serves GET and HEAD /.well-known/mcp/server-card.json as canonical 32-server directory card", async () => {
    const getRes = await SELF.fetch("https://hub.pistacks.com/.well-known/mcp/server-card.json");
    expect(getRes.status).toBe(200);
    expect(getRes.headers.get("content-type")).toBe("application/json; charset=utf-8");
    expect(getRes.headers.get("cache-control")).toBe("public, max-age=300");
    expect(getRes.headers.get("access-control-allow-origin")).toBe("*");
    expect(getRes.headers.has("set-cookie")).toBe(false);
    const raw = await getRes.text();
    expect(raw).toContain("cleardeal.pistacks.com/mcp");
    expect(raw).toContain("cleardeduct.pistacks.com/mcp");
    const card = JSON.parse(raw) as {
      serverInfo: { name: string; websiteUrl: string; description: string };
      directory: boolean;
      discovery: { serverCard: string; mcpManifest: string; llmsTxt: string };
      serverCount: number;
      servers: Array<{ id: string; endpoint: string; serverCard: string; registryName?: string }>;
    };
    expect(card.serverInfo.name).toBe("pistack-hub");
    expect(card.serverInfo.websiteUrl).toBe("https://hub.pistacks.com");
    expect(card.serverInfo.description).toContain("32 live PiStack Streamable HTTP MCP servers");
    expect(card.directory).toBe(true);
    expect(card.discovery).toEqual({
      serverCard: "https://hub.pistacks.com/.well-known/mcp/server-card.json",
      mcpManifest: "https://hub.pistacks.com/.well-known/mcp.json",
      llmsTxt: "https://hub.pistacks.com/llms.txt",
    });
    expect(card.serverCount).toBe(32);
    expect(card.servers).toHaveLength(32);
    expect(card.servers.filter((s) => Boolean(s.registryName))).toHaveLength(20);
    expect(card.servers.every((s) => s.serverCard.endsWith("/.well-known/mcp/server-card.json"))).toBe(true);

    const headRes = await SELF.fetch("https://hub.pistacks.com/.well-known/mcp/server-card.json", { method: "HEAD" });
    expect(headRes.status).toBe(200);
    expect(headRes.headers.get("content-type")).toBe("application/json; charset=utf-8");
    expect(headRes.headers.get("cache-control")).toBe("public, max-age=300");
    expect(headRes.headers.get("access-control-allow-origin")).toBe("*");
    expect(headRes.headers.has("set-cookie")).toBe(false);
    expect(await headRes.text()).toBe("");

    const postRes = await SELF.fetch("https://hub.pistacks.com/.well-known/mcp/server-card.json", { method: "POST" });
    expect(postRes.status).toBe(405);
    expect(postRes.headers.get("allow")).toBe("GET, HEAD, OPTIONS");
    expect(postRes.headers.get("cache-control")).toBe("no-store");
  });

  it("renders /mcp, /security, /support, /privacy, and /terms pages with aria-current navigation", async () => {
    for (const path of ["/mcp", "/security", "/support", "/privacy", "/terms"]) {
      const res = await SELF.fetch(`https://hub.pistacks.com${path}`);
      expect(res.status).toBe(200);
      const html = await res.text();
      expect(html).toContain("hello@pistacks.com");
      expect(html).toContain(`href="https://hub.pistacks.com${path}"`);
      if (path === "/mcp") {
        expect(html).toContain("https://cleardpp.pistacks.com/mcp");
        expect(html).toContain("https://clearcbam.pistacks.com/mcp");
        expect(html).toContain("io.github.nsangwan/cleardora");
        expect(html).toContain("https://cleardora.pistacks.com/mcp");
        expect(html).toContain("io.github.nsangwan/clearsheet-mcp");
        expect(html).toContain("9 Registry-published verification");
      }
      if (path === "/terms") {
        expect(html).toContain("Lifetime Licenses (100% Deterministic Products Only)");
        expect(html).toContain("Product lifetime, not company lifetime");
        expect(html).toContain("license-free offline or self-hostable final build");
        expect(html).toContain("AI-Metered &amp; Public-Data Usage Caps");
        expect(html).toContain("Wise Business");
      }
    }
  });

  it("publishes current workbench prices and live product links in the LLM directory", async () => {
    const lines = (await (await SELF.fetch("https://hub.pistacks.com/llms.txt")).text()).split("\n");
    for (const [name, host, price] of [
      ["ClearDeal", "cleardeal", "$19/deal"],
      ["ClearDeduct", "cleardeduct", "$12/batch · $29/mo"],
      ["ClearDraw", "cleardraw", "$149/month for up to 12 draws"],
      ["ClearFiduciary", "clearfiduciary", "$29/file"],
      ["ClearRoof", "clearroof", "$19 homeowner · $49/mo PM"],
      ["ClearInvoice EU", "clearinvoice", "Free 3 exports · $19 Pack · Pro $49/mo"],
      ["ClearBid", "clearbid", "$29 Single-Kitchen Audit Pack · $49/mo Starter · $119/mo Firm"],
      ["ClearPO", "clearpo", "$19 5-Shipment Pack · $29/mo Ops · $79/mo Agency"],
      ["ClearLevel", "clearlevel", "$29 Single · $79 3-Pack · $49/mo Solo · $149/mo Team"],
    ]) {
      const entry = lines.find(line => line.startsWith(`- [${name}](https://${host}.pistacks.com`));
      expect(entry).toContain(price);
    }
  });

  it("serves /llms.txt, /robots.txt, /sitemap.xml, and IndexNow verification key", async () => {
    const llms = await SELF.fetch("https://hub.pistacks.com/llms.txt");
    expect(llms.status).toBe(200);
    expect(llms.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(llms.headers.get("cache-control")).toBe("public, max-age=300");
    expect(llms.headers.get("access-control-allow-origin")).toBe("*");
    expect(llms.headers.get("access-control-allow-methods")).toBe("GET, HEAD, OPTIONS");
    expect(llms.headers.has("set-cookie")).toBe(false);

    const llmsHead = await SELF.fetch("https://hub.pistacks.com/llms.txt", { method: "HEAD" });
    expect(llmsHead.status).toBe(200);
    expect(llmsHead.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(llmsHead.headers.get("cache-control")).toBe("public, max-age=300");
    expect(llmsHead.headers.get("access-control-allow-origin")).toBe("*");
    expect(llmsHead.headers.get("access-control-allow-methods")).toBe("GET, HEAD, OPTIONS");
    expect(llmsHead.headers.has("set-cookie")).toBe(false);
    expect(await llmsHead.text()).toBe("");

    const llmsPost = await SELF.fetch("https://hub.pistacks.com/llms.txt", { method: "POST" });
    expect(llmsPost.status).toBe(405);
    expect(llmsPost.headers.get("allow")).toBe("GET, HEAD, OPTIONS");
    expect(llmsPost.headers.get("cache-control")).toBe("no-store");

    const llmsText = await llms.text();
    expect(llmsText).toContain("https://clearinvoice.pistacks.com/mcp");
    expect(llmsText).toContain("MCP Server Card: https://hub.pistacks.com/.well-known/mcp/server-card.json");
    expect(llmsText).toContain("Live Streamable HTTP MCP Servers (32)");
    expect(llmsText).toContain("https://clearpo.pistacks.com/mcp");
    expect(llmsText).toContain("com.pistacks.clearpo/clearpo");
    expect(llmsText).toContain("https://clearlevel.pistacks.com/mcp");
    expect(llmsText).toContain("com.pistacks.clearlevel/clearlevel");
    expect(llmsText).toContain("https://clearcatalog.pistacks.com/mcp");
    expect(llmsText).toContain("https://clearlease.pistacks.com/mcp");
    expect(llmsText).toContain("https://clearcosing.pistacks.com/mcp");
    expect(llmsText).toContain("com.pistacks.clearcosing/clearcosing");
    expect(llmsText).toContain("https://clearfiduciary.pistacks.com/mcp");
    expect(llmsText).toContain("https://cleardraw.pistacks.com/mcp");
    expect(llmsText).toContain("https://prop65watch.pistacks.com/mcp");
    expect(llmsText).toContain("com.pistacks.prop65watch/prop65-watch");
    expect(llmsText).toContain("https://subguard.pistacks.com/mcp");
    expect(llmsText).toContain("com.pistacks.subguard/subguard-ca");
    expect(llmsText).toContain("https://subguard.pistacks.com/.well-known/mcp/server-card.json");
    expect(llmsText).toContain("https://clearepr.pistacks.com/mcp");
    expect(llmsText).toContain("https://clearepr.pistacks.com/.well-known/mcp/server-card.json");
    expect(llmsText).toContain("com.pistacks.clearepr/clearepr");
    expect(llmsText).toContain("https://clearspa.pistacks.com/mcp");
    expect(llmsText).toContain("https://clearspa.pistacks.com/.well-known/mcp/server-card.json");
    expect(llmsText).toContain("com.pistacks.clearspa/clearspa");
    expect(llmsText).toContain("https://clearcast.pistacks.com/mcp");
    expect(llmsText).toContain("https://clearcast.pistacks.com/.well-known/mcp/server-card.json");
    expect(llmsText).toContain("io.github.nsangwan/clearcast-monday");
    expect(llmsText).toContain("compile_monday_formula, list_formula_templates");
    expect(llmsText).toContain("https://clearapprove.pistacks.com/mcp");
    expect(llmsText).toContain("https://clearapprove.pistacks.com/.well-known/mcp/server-card.json");
    expect(llmsText).toContain("io.github.nsangwan/clearapprove-monday");
    expect(llmsText).toContain("compile_approval_rule, evaluate_approval_routing");
    expect(llmsText).toContain("[WageProof](https://wageproof.pistacks.com/mcp)");
    expect(llmsText).toContain("Tools: preflight_check");
    expect(llmsText).toContain("[RecallShield](https://recallshield.pistacks.com/mcp)");
    expect(llmsText).toContain("Tools: check_manifest_rows, lookup_recall_feed, normalize_recall_text");
    expect(llmsText).toContain("[AbateWatch](https://abatewatch.pistacks.com/mcp)");
    expect(llmsText).toContain("Tools: search_osha_inspections, search_osha_citations, get_contest_clock");
    expect(llmsText).toContain("[DemurrageGuard](https://demurrageguard.pistacks.com/mcp)");
    expect(llmsText).toContain("Tools: audit_dd_invoice, check_fmc_scope, validate_outbound_nvocc_invoice");
    expect(llmsText).toContain("[tailradar](https://tailradar.pistacks.com/mcp)");
    expect(llmsText).toContain("Tools: search_tail_transfers, list_year_two_renewals, list_47_40_expirations, lookup_tail_record");
    expect(llmsText).toContain("[PracticePulse](https://practicepulse.pistacks.com/mcp)");
    expect(llmsText).toContain("Tools: list_new_practices, get_practice_brief, list_deactivated_npis");
    expect(llmsText).toContain("[CertVault](https://certvault.pistacks.com/mcp)");
    expect(llmsText).toContain("Tools: check_resale_reciprocity, build_shopify_exemption_mutation, list_certvault_plans");
    expect(llmsText).toContain("[TikAppeal](https://tikappeal.pistacks.com/mcp)");
    expect(llmsText).toContain("Tools: triage_ahr_violation, audit_consistency_redflags, get_tsp_plans");
    expect(llmsText).toContain("mailto:hello@pistacks.com");
    expect(llmsText).toContain("ClearDPP");
    expect(llmsText).toContain("io.github.nsangwan/clearsheet-mcp");
    expect(llmsText).toContain("Product Directory (51)");
    expect(llmsText).toContain("cleardeal.pistacks.com/mcp");
    expect(llmsText).toContain("cleardeduct.pistacks.com/mcp");
    expect(llmsText).toContain("https://prop65watch.pistacks.com");
    expect(llmsText).toContain("io.github.nsangwan/cleardora");
    expect(llmsText).toContain("https://cleardora.pistacks.com/dora-xbrl-csv-validator");
    expect(llmsText).toContain("https://cleardpp.pistacks.com/mcp");
    expect(llmsText).toContain("https://cleardpp.pistacks.com/eu-battery-passport-qr-checker");

    const robots = await SELF.fetch("https://hub.pistacks.com/robots.txt");
    expect(robots.status).toBe(200);
    expect(await robots.text()).toContain("Sitemap: https://hub.pistacks.com/sitemap.xml");

    const sitemap = await SELF.fetch("https://hub.pistacks.com/sitemap.xml");
    expect(sitemap.status).toBe(200);
    expect(sitemap.headers.get("content-type")).toContain("application/xml");
    const sitemapText = await sitemap.text();
    expect(sitemapText).toContain("<loc>https://hub.pistacks.com/mcp</loc>");
    expect(sitemapText).toContain("<loc>https://hub.pistacks.com/products/cleardpp</loc>");

    expect(sitemapText).toContain("<loc>https://hub.pistacks.com/products/cleardora</loc>");
    expect(sitemapText).toContain("<loc>https://hub.pistacks.com/products/clearsheet-mcp</loc>");
    expect(sitemapText).toContain("<loc>https://hub.pistacks.com/products/prop65watch</loc>");
    expect(new Set(sitemapText.match(/<loc>https:\/\/hub\.pistacks\.com\/products\/[^<]+/g)).size).toBe(51);

    const keyRes = await SELF.fetch("https://hub.pistacks.com/7f4e9a2c1b8d4e6f9a0c3b5d7e1f2a4c.txt");
    expect(keyRes.status).toBe(200);
    expect(await keyRes.text()).toBe("7f4e9a2c1b8d4e6f9a0c3b5d7e1f2a4c");
  });

  it("serves static /logo.png and /favicon.png assets and JSON /api/catalog", async () => {
    const logo = await SELF.fetch("https://hub.pistacks.com/logo.png");
    expect(logo.status).toBe(200);
    expect(logo.headers.get("content-type")).toContain("image/png");

    const catalog = await SELF.fetch("https://hub.pistacks.com/api/catalog");
    expect(catalog.status).toBe(200);
    const json = (await catalog.json()) as {
      count: number;
      products: Array<{ slug: string; mcpUrl?: string }>;
      mcp_servers: Array<{ endpoint: string }>;
    };
    const alias = await SELF.fetch("https://hub.pistacks.com/catalog.json");
    expect(alias.status).toBe(200);
    expect(await alias.json()).toEqual(json);
    expect(json.products).toContainEqual(expect.objectContaining({
      slug: "clearsheet-mcp", rail: "agents", checkoutUrl: clearSheetCheckout,
    }));
    expect(json.mcp_servers).toContainEqual(expect.objectContaining({
      id: "clearsheet-mcp",
      endpoint: "https://clearsheet.pistacks.com/mcp",
      tools: [
        "compile_verified_xlsx",
        "verify_spreadsheet_formulas",
        "verify_workbook_spec",
        "render_verified_svg_chart",
        "check_credit_balance",
      ],
    }));
    expect(json.count).toBe(51);
    expect(json.products.some((p) => p.slug === "prop65watch")).toBe(true);
    expect(json.products.some((p) => p.slug === "cleardpp" && p.mcpUrl === "https://cleardpp.pistacks.com/mcp")).toBe(true);
    expect(json.mcp_servers).toHaveLength(9);
  });

  it("serves canonical /products/:slug detail pages including ClearDPP and returns 404 for unknown slugs", async () => {
    const res = await SELF.fetch("https://hub.pistacks.com/products/cleardpp");
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain("ClearDPP");
    expect(html).toContain("2023/1542");
    expect(html).toContain("26-rule Regulation (EU) 2023/1542 check");
    expect(html).toContain("https://cleardpp.pistacks.com/eu-battery-passport-qr-checker");
    expect(html).toContain("https://cleardpp.pistacks.com/mcp");
    expect(html).toContain("https://cleardpp.pistacks.com/pricing");
    expect(html).toContain("SoftwareApplication");

    const missing = await SELF.fetch("https://hub.pistacks.com/products/does-not-exist");
    expect(missing.status).toBe(404);
  });

  it("serves dedicated Atlassian Marketplace docs, EULA, and privacy sites across clearmark, cleartest, clearbudget, and clearlabels hosts", async () => {
    for (const [host, expectedTitle] of [
      ["clearmark.pistacks.com", "ClearMark for Confluence"],
      ["cleartest.pistacks.com", "ClearTest for Jira"],
      ["clearbudget.pistacks.com", "ClearBudget for Jira"],
      ["clearlabels.pistacks.com", "ClearLabels for Confluence"],
    ] as const) {
      const home = await SELF.fetch(`https://${host}/`, { redirect: "manual" });
      expect(home.status).toBe(200);
      const html = await home.text();
      expect(html).toContain(expectedTitle);
      expect(html).toContain("verified Atlassian Marketplace Partner");
      expect(html).toContain("Runs on Atlassian");
      expect(html).toContain("$0.20 / user / month");
      expect(html).toContain("More tools by PiStack");
      expect(html).toContain('href="https://hub.pistacks.com/">');
      expect(html).toContain('href="https://hub.pistacks.com/mcp">');
      expect(html).toContain("https://clearinvoice.pistacks.com/stripe-to-xrechnung");
      expect(html).toContain("https://cleardpp.pistacks.com/eu-battery-passport-qr-checker");
      expect(html).toContain("https://clearcbam.pistacks.com/cn-7318-fasteners-cbam-calculator");
      expect(html).toContain("https://agentready.pistacks.com/leaderboard");
      expect(html).toContain("https://clearrecon.pistacks.com/tally-vendor-reconciliation");
      expect(html).toContain("https://cleardora.pistacks.com/dora-xbrl-csv-validator");
      expect(html.match(/class="validator-card"/g)).toHaveLength(7);
      expect(html).toContain('data-ops-stage="real_run"');

      for (const sub of ["/docs", "/privacy", "/eula", "/support", "/security", "/sitemap.xml"]) {
        const r = await SELF.fetch(`https://${host}${sub}`, { redirect: "manual" });
        expect(r.status).toBe(200);
        if (sub === "/privacy" || sub === "/eula") {
          expect(await r.text()).not.toContain("More tools by PiStack");
        }
      }
    }
  });

  it("dedupes outbound upgrade_click and validator real_run beacons and stops duplicate beacon.js propagation", async () => {
    const res = await SELF.fetch("https://clearbudget.pistacks.com/");
    const html = await res.text();
    const match = /<script id="pistack-outbound-telemetry">([\s\S]*?)<\/script>/.exec(html);
    expect(match).not.toBeNull();
    const scriptBody = match![1];

    const listeners: Record<string, Array<(e: any) => void>> = {};
    const sentBeacons: Array<{ url: string; payload: any }> = [];
    const mockDocument = {
      createElement: () => ({ dataset: {} }),
      head: { append() {} },
      visibilityState: "visible",
      referrer: "https://marketplace.atlassian.com/",
      addEventListener(type: string, fn: (e: any) => void) {
        (listeners[type] ??= []).push(fn);
      },
      removeEventListener() {},
    };
    const mockFetchLater = vi.fn((url: string, init: { body: string }) => {
      sentBeacons.push({ url, payload: JSON.parse(init.body) });
      return { activated: true };
    });

    const runner = new Function(
      "globalThis",
      "document",
      "location",
      scriptBody
    );
    runner(
      { fetchLater: mockFetchLater },
      mockDocument,
      { hostname: "clearbudget.pistacks.com", pathname: "/" }
    );

    const makeAnchor = (attrs: Record<string, string | null>) => ({
      getAttribute: (name: string) => attrs[name] ?? null,
      hasAttribute: (name: string) => Object.prototype.hasOwnProperty.call(attrs, name) && attrs[name] !== null,
      closest: () => null as any,
    });

    // Only beacon.js should see lead and proof clicks, even with a pricing hint.
    for (const stage of ["lead_intent", "proof_click"]) {
      const anchor = makeAnchor({ href: "/pricing", "data-ops-stage": stage });
      anchor.closest = () => anchor;
      const event = { target: anchor, button: 0, stopImmediatePropagation: vi.fn() };
      listeners.click.forEach((fn) => fn(event));
      listeners.auxclick.forEach((fn) => fn({ ...event, button: 1 }));
      expect(event.stopImmediatePropagation).not.toHaveBeenCalled();
      expect(sentBeacons).toHaveLength(0);
    }

    const validatorAnchor = makeAnchor({
      href: "https://cleardpp.pistacks.com/eu-battery-passport-qr-checker",
      "data-ops-stage": "real_run",
      "data-ops-context": "atlassian-docs:validator:cleardpp",
    });
    validatorAnchor.closest = () => validatorAnchor;
    const valEvent = {
      target: validatorAnchor,
      button: 0,
      stopImmediatePropagation: vi.fn(),
    };
    listeners.click.forEach((fn) => fn(valEvent));
    listeners.click.forEach((fn) => fn(valEvent));
    listeners.auxclick.forEach((fn) => fn({ ...valEvent, button: 1 }));
    expect(sentBeacons).toHaveLength(1);
    expect(sentBeacons[0]).toEqual({
      url: "https://ops.pistacks.com/v1/beacon",
      payload: {
        app: "pistack-site",
        kind: "funnel",
        stage: "real_run",
        route: "/",
        context: "clearbudget.pistacks.com:atlassian-docs:validator:cleardpp",
        referrer: "https://marketplace.atlassian.com/",
      },
    });
    expect(valEvent.stopImmediatePropagation).not.toHaveBeenCalled();

    const upgradeAnchor = makeAnchor({
      href: "https://cleardpp.pistacks.com/pricing",
      "data-ops-stage": "upgrade_click",
      "data-ops-context": "pro:cleardpp",
    });
    upgradeAnchor.closest = () => upgradeAnchor;
    const upgEvent = {
      target: upgradeAnchor,
      button: 0,
      stopImmediatePropagation: vi.fn(),
    };
    listeners.click.forEach((fn) => fn(upgEvent));
    listeners.click.forEach((fn) => fn(upgEvent));
    expect(sentBeacons).toHaveLength(2);
    expect(sentBeacons[1].payload).toMatchObject({
      stage: "upgrade_click",
      context: "clearbudget.pistacks.com:pro:cleardpp",
    });
    expect(upgEvent.stopImmediatePropagation).toHaveBeenCalledTimes(2);

    const feedbackBtn = makeAnchor({
      "data-ops-report": "",
      "data-ops-rule": "PISTACK_CATALOG_FEEDBACK",
    });
    feedbackBtn.closest = () => feedbackBtn;
    const reportEvent = {
      target: feedbackBtn,
      button: 0,
      stopImmediatePropagation: vi.fn(),
    };
    listeners.click.forEach((fn) => fn(reportEvent));
    expect(sentBeacons).toHaveLength(2);
    expect(reportEvent.stopImmediatePropagation).not.toHaveBeenCalled();

    // Verify fetchLater polyfill fallback fires fetch(..., { keepalive: true }) once via activateAfter/visibilitychange
    const polyfillGlobal: Record<string, unknown> = {};
    const polyListeners: Record<string, Array<(e: any) => void>> = {};
    const polyFetch = vi.fn(async () => new Response(null, { status: 202 }));
    const polyRunner = new Function(
      "globalThis",
      "document",
      "location",
      "fetch",
      "Request",
      scriptBody
    );
    polyRunner(
      polyfillGlobal,
      {
        ...mockDocument,
        visibilityState: "hidden",
        referrer: "",
        addEventListener(type: string, fn: (e: any) => void) {
          (polyListeners[type] ??= []).push(fn);
        },
        removeEventListener() {},
      },
      { hostname: "pistacks.com", pathname: "/" },
      polyFetch,
      class MockRequest {
        get keepalive() {
          return true;
        }
      }
    );
    const hubAnchor = makeAnchor({
      href: "https://clearinvoice.pistacks.com/stripe-to-xrechnung",
      "data-ops-stage": "real_run",
      "data-ops-context": "hub:validator:clearinvoice-eu",
    });
    hubAnchor.closest = () => hubAnchor;
    polyListeners.click.forEach((fn) =>
      fn({ target: hubAnchor, button: 0, stopImmediatePropagation: vi.fn() })
    );
    await Promise.resolve();
    expect(polyFetch).toHaveBeenCalledTimes(1);
    expect(polyFetch).toHaveBeenCalledWith(
      "https://ops.pistacks.com/v1/beacon",
      expect.objectContaining({ method: "POST", keepalive: true })
    );
  });

  it("returns 404 HTML page for unknown routes", async () => {
    const res = await SELF.fetch("https://hub.pistacks.com/non-existent-route");
    expect(res.status).toBe(404);
    expect(await res.text()).toContain("Page not found");
  });

  it("catches unhandled worker exceptions, reports error telemetry to ops.pistacks.com, and returns clean 500", async () => {
    const captured: any[] = [];
    const sentryEnvelopes: string[] = [];
    const origFetch = globalThis.fetch;
    const spy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const urlStr = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      if (urlStr === "https://ops.pistacks.com/v1/ingest") {
        captured.push(JSON.parse(String(init?.body ?? "{}")));
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }
      if (urlStr.includes("o4511750465650688.ingest.de.sentry.io/api/")) {
        sentryEnvelopes.push(String(init?.body ?? ""));
        return new Response(JSON.stringify({ id: "00000000000000000000000000000000" }), { status: 200 });
      }
      return origFetch(input as any, init);
    });

    try {
      const ctx = createExecutionContext();
      const brokenEnv = {
        ASSETS: {
          fetch: async () => {
            throw new Error("Simulated ASSETS binding failure");
          },
        },
      } as unknown as Env;
      const res = await worker.fetch(
        new Request("https://hub.pistacks.com/broken-asset.png", {
          headers: { "x-ops-telemetry-test": "1", accept: "application/json" },
        }),
        brokenEnv,
        ctx
      );
      expect(res.status).toBe(500);
      await waitOnExecutionContext(ctx);
      expect(captured).toContainEqual(
        expect.objectContaining({
          app: "pistack-site",
          kind: "error",
          route: "/broken-asset.png",
        })
      );
      expect(sentryEnvelopes).toHaveLength(1);
      const sentryPayload = JSON.parse(sentryEnvelopes[0].split("\n")[2]);
      expect(sentryPayload.level).toBe("error");
      expect(sentryPayload.tags.app).toBe("pistack-site");
      expect(sentryPayload.exception.values[0].value).toContain("Simulated ASSETS binding failure");
    } finally {
      spy.mockRestore();
    }
  });
});
