import { emitOps, OPS_APP } from "./opsTelemetry";

export const intakePath = "/api/v1/service-intake";
export const configPath = "/api/v1/config";
export const ALLOWED_CURRENCIES = ["USD", "GBP", "EUR"] as const;
export type Currency = (typeof ALLOWED_CURRENCIES)[number];

const POLAR_CHECKOUT_HOSTS = new Set(["buy.polar.sh", "polar.sh"]);

export function validatePolarCheckoutUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || /[\x00-\x1f\x7f]/.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    if (parsed.username || parsed.password || parsed.port) return null;
    if (!POLAR_CHECKOUT_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    if (!parsed.pathname || parsed.pathname === "/") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export interface ServiceConfigEnv {
  POLAR_CHECKOUT_AUDIT_URL?: string;
  POLAR_CHECKOUT_DASHBOARD_URL?: string;
}

export function getServiceCheckoutConfig(env: ServiceConfigEnv) {
  return {
    polarAuditCheckoutUrl: validatePolarCheckoutUrl(env.POLAR_CHECKOUT_AUDIT_URL),
    polarDashboardCheckoutUrl: validatePolarCheckoutUrl(env.POLAR_CHECKOUT_DASHBOARD_URL),
    supportedCurrencies: [...ALLOWED_CURRENCIES],
  };
}

export function serviceConfig(request: Request, env: ServiceConfigEnv): Response {
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
      },
    });
  }
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD, OPTIONS" } });
  }
  const body = request.method === "HEAD" ? null : JSON.stringify(getServiceCheckoutConfig(env), null, 2);
  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
      "Cache-Control": "no-store",
    },
  });
}

const offers = {
  "billing-leakage-audit": {
    name: "ClearRenewal",
    price: 399,
    deliverable: "invoice-level workbook and remediation checklist",
    turnaround: "48 hours",
  },
  "excel-sales-dashboard": {
    name: "Excel Sales Dashboard",
    price: 299,
    deliverable: "verified Excel workbook",
    turnaround: "24 hours",
  },
};
export type Service = keyof typeof offers;

function escAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const byteLimit = 16 * 1024;
async function readPayload(request: Request) {
  if (Number(request.headers.get("content-length")) > byteLimit) return undefined;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: false });
  let bytes = 0;
  let body = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > byteLimit) {
        void reader.cancel().catch(() => {});
        return undefined;
      }
      body += decoder.decode(value, { stream: true });
    }
    return JSON.parse(body + decoder.decode());
  } catch {
    return null;
  }
}

function validText(value: unknown, max: number, multiline = false): value is string {
  return typeof value === "string" && value.length <= max &&
    !/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\ud800-\udfff]/u.test(value) &&
    (multiline || !/[\r\n\t]/.test(value));
}

function validate(data: unknown) {
  if (!data || typeof data !== "object") return;
  const { service, requestType = "free_scope_check", currency = "USD", email, company = "", billingSystemOrSource = "", notes = "" } =
    data as Record<string, unknown>;
  if (service !== "billing-leakage-audit" && service !== "excel-sales-dashboard") return;
  if (requestType !== "free_scope_check" && requestType !== "fixed_invoice") return;
  if (typeof currency !== "string" || !(ALLOWED_CURRENCIES as readonly string[]).includes(currency)) return;
  if (!validText(email, 254)) return;
  const [local, domain, extra] = email.trim().split("@");
  if (!local || !domain?.includes(".") || extra !== undefined || local.length > 64) return;
  if (!local.split(".").every(part => /^[a-z0-9!#$%&'*+/=?^_{|}~-]+$/i.test(part))) return;
  if (!domain.split(".").every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))) return;
  if (!validText(company, 160) || !validText(billingSystemOrSource, 160) ||
      !validText(notes, 3000, true)) return;
  return { service, requestType, currency: currency as Currency, email: email.trim(), company: company.trim(),
    billingSystemOrSource: billingSystemOrSource.trim(), notes: notes.trim() } as const;
}

// Match outbound listing offers, not buyers mentioning a directory or sharing a URL.
function isDirectoryPitch(data: NonNullable<ReturnType<typeof validate>>) {
  const text = [data.company, data.billingSystemOrSource, data.notes].join(" ");
  return data.email.toLowerCase() === "ryan@submiapp.com" ||
    /\b(?:submit|list|feature|add|promote)\s+(?:your\s+(?:site|website|app|product|startup|business|tool|saas)|pistacks?(?:\.com)?)\b.{0,100}\b(?:directories|directory)\b/is.test(text) ||
    /\b(?:we|i)\s+(?:can |will )?(?:offer|provide)\b.{0,60}\bdirectory submissions?\b/is.test(text);
}

// Best effort per Worker isolate. Cap the number of tracked clients.
const failures = new Map<string, { count: number; until: number }>();
function invalid(request: Request, status: number, error: string) {
  const ip = request.headers.get("CF-Connecting-IP");
  if (ip) {
    const now = Date.now();
    let bucket = failures.get(ip);
    if (!bucket || bucket.until <= now) {
      if (failures.size >= 2048) failures.delete(failures.keys().next().value!);
      bucket = { count: 0, until: now + 60000 };
      failures.set(ip, bucket);
    }
    bucket.count++;
  }
  return Response.json({ ok: false, error }, { status });
}

export async function serviceIntake(request: Request, env: Pick<Env, "INTAKE_EMAIL">, ctx?: ExecutionContext): Promise<Response> {
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST" } });
  const bucket = failures.get(request.headers.get("CF-Connecting-IP") ?? "");
  if (bucket && bucket.count >= 10 && bucket.until > Date.now()) {
    return Response.json({ ok: false, error: "Too many invalid requests. Try again in a minute." },
      { status: 429, headers: { "Retry-After": "60" } });
  }
  const raw = await readPayload(request);
  if (raw === undefined) return invalid(request, 413, "Request exceeds 16 KB. Shorten your notes.");
  const trap = raw?.company_website;
  if (typeof trap === "string" && trap.trim()) return Response.json({ ok: true });
  const data = validate(raw);
  if (!data) return invalid(request, 400, "Check your email and request details.");
  if (isDirectoryPitch(data)) return Response.json({ ok: true });
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const referenceId = "ref_" + Array.from(hash.slice(0, 8), b => b.toString(16).padStart(2, "0")).join("");
  const { service, requestType, currency, company, email, billingSystemOrSource, notes } = data;
  const offer = offers[service];
  const invoice = requestType === "fixed_invoice";
  const subject = `${offer.name} — ${invoice ? `Fixed $${offer.price} B2B invoice (${currency})` : "Free scope check"} — ${referenceId}`;
  const summary = [
    subject,
    company && `Company: ${company}`,
    `Email: ${email}`,
    `Invoice currency: ${currency}`,
    billingSystemOrSource && `Source: ${billingSystemOrSource}`,
    notes && `Notes: ${notes}`,
  ].filter(Boolean).join("\r\n");
  const mailtoHref = `mailto:nitin@pistacks.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(summary)}`;
  const internal = request.headers.get("X-PiStack-Internal") === "1";
  let delivered = false;
  if (env.INTAKE_EMAIL && !internal) {
    try {
      await env.INTAKE_EMAIL.send({
        from: "intake@pistacks.com",
        to: "nitin.sngwn@gmail.com",
        replyTo: email,
        subject,
        text: summary,
        html: `<pre>${summary.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")}</pre>`,
      });
      delivered = true;
    } catch {
      // Keep the draft usable without logging the buyer’s details or the provider error.
      console.warn("Service intake email failed", referenceId);
    }
  }
  const fallback = invoice
    ? "Send this summary to Nitin with your confirmed scope and billing address to request the invoice."
    : "Email this summary to Nitin for a free scope check. You can add a note, but no files are needed.";

  const nextSteps = delivered
    ? `Sent to Nitin Sangwan (nitin@pistacks.com) · Reference ${referenceId}. ` +
      (invoice ? "Expect a reply within 24 hours." : "We’ll email a redacted scope within 24 hours. You can send files after you approve it.")
    : "Your request hasn’t been sent. " + fallback;

  const hostname = new URL(request.url).hostname.replace(/\.+$/, "");
  if (["pistacks.com", "hub.pistacks.com"].includes(hostname) && !internal) {
    if (delivered) {
      emitOps(ctx, request, { app: OPS_APP, kind: "funnel", stage: "lead_intent",
        route: intakePath, context: service + ":" + requestType });
    } else {
      emitOps(ctx, request, { app: OPS_APP, kind: "error", route: intakePath,
        errorName: "IntakeEmailDeliveryError",
        message: `Intake email delivery failed for ${service} (${referenceId})` });
    }
  }
  return Response.json({ ok: true, referenceId, currency, delivered, nextSteps, mailtoHref });
}

export function renderIntake(service: Service, polarCheckoutUrl: string | null = null) {
  const { name, price, deliverable, turnaround } = offers[service];
  const safePolarUrl = validatePolarCheckoutUrl(polarCheckoutUrl);
  const directEmail = (subject: string, body: string) =>
    `mailto:nitin@pistacks.com?subject=${encodeURIComponent(name + " — " + subject)}&amp;body=${encodeURIComponent(body)}`;
  const scopeHref = directEmail("Free scope check", "Please email me a redacted scope for review.");
  const invoiceHref = directEmail(`$${price} Wise B2B invoice`, "Please send me the invoice for the approved scope.");
  const currencyOptions = ALLOWED_CURRENCIES.map(code => {
    const label = code === "USD" ? `USD ($${price})` : code === "GBP" ? "GBP (£)" : "EUR (€)";
    return `<label class="currency-pill"><input type="radio" name="currency" value="${code}"${code === "USD" ? " checked" : ""}><span>${label}</span></label>`;
  }).join("");
  const cardCheckoutHtml = safePolarUrl
    ? `<div class="card-checkout-row">
        <span>Prefer to pay by corporate card now?</span>
        <a class="btn-primary" href="${escAttr(safePolarUrl)}" data-ops-stage="upgrade_click" data-ops-context="${service}:polar_checkout" rel="noopener noreferrer">Pay $${price} by card (Polar)</a>
      </div>`
    : "";
  return `
    <div class="intake">
      <form id="scope-intake" action="${intakePath}" method="post" aria-label="Service request" tabindex="-1">
        <input type="hidden" name="service" value="${service}">
        <input type="hidden" name="requestType" value="free_scope_check">
        <label hidden>Leave blank<input name="company_website" tabindex="-1" autocomplete="off"></label>
        <div class="intake-modes wide" role="group" aria-label="Request type">
          <button type="button" data-mode="free_scope_check" aria-pressed="true">Free scope check</button>
          <button type="button" data-mode="fixed_invoice" aria-pressed="false" data-ops-stage="upgrade_click" data-ops-context="${service}:invoice_mode">Fixed $${price} Wise invoice</button>
        </div>
        <p class="wide">Start with your work email. No files, login credentials or upfront payment are required.</p>
        <p class="wide" data-scope-info>Within 24 hours, we’ll email a redacted scope for review. We’ll send the <strong>$${price} Wise B2B invoice</strong> only after you approve the scope. Delivery of the ${deliverable} is within ${turnaround} of complete intake.</p>
        <p class="wide" data-invoice-info hidden>Request the <strong>$${price} Wise B2B invoice</strong> (USD, GBP or EUR) if you’ve already approved the scope. Delivery is within ${turnaround} of complete intake.</p>
        <label>Work email<input type="email" name="email" autocomplete="email" autocorrect="off" autocapitalize="none" spellcheck="false" maxlength="254" required></label>
        <label>One-line note (optional)<input name="notes" maxlength="3000"
          placeholder="${service === "billing-leakage-audit" ? "We use Stripe" : "Sales by region in Excel"}"></label>
        <fieldset class="currency-group wide">
          <legend>Wise B2B invoice currency</legend>
          <div class="currency-options">${currencyOptions}</div>
        </fieldset>
        <button class="btn-signal wide" type="submit">Get my free scope</button>
        <span class="wide" role="alert"></span>
      </form>
      <div id="intake-result" tabindex="-1" hidden>
        <h2></h2>
        <p></p>
        <textarea aria-label="Scope summary" rows="5" readonly></textarea>
        <div class="intake-actions">
          <a data-draft href="mailto:nitin@pistacks.com" class="btn-signal" target="_blank" rel="noopener noreferrer">Open Gmail draft</a>
          <button class="btn-primary" type="button">Copy scope summary</button>
          <a data-draft href="mailto:nitin@pistacks.com">Email app</a>
          <button type="button">Edit details</button>
        </div>
        <span role="status"></span>
      </div>
      ${cardCheckoutHtml}
      <a href="${scopeHref}" data-invoice-href="${invoiceHref}">Or email nitin@pistacks.com directly</a>
    </div>
    <script>
    (() => {
      const form = document.getElementById('scope-intake');
      const result = document.getElementById('intake-result');
      const submit = form.querySelector('button[type="submit"]');
      const modeButtons = Array.from(form.querySelectorAll('[data-mode]'));
      const direct = form.parentElement.querySelector('[data-invoice-href]');
      const scopeHref = direct.href;
      const error = form.querySelector('[role=alert]');
      const summary = result.querySelector('textarea');
      const [gmail, mail] = result.querySelectorAll('a');
      const [copy, edit] = result.querySelectorAll('button');
      const status = result.querySelector('[role=status]');
      const selectedCurrency = () => form.querySelector('input[name="currency"]:checked')?.value || 'USD';
      const isInvoiceMode = () => form.elements.requestType.value === 'fixed_invoice';
      const buttonLabel = () => isInvoiceMode()
        ? 'Request my Wise invoice (' + selectedCurrency() + ')' : 'Get my free scope';
      const syncDirectHref = () => {
        if (!isInvoiceMode()) {
          direct.href = scopeHref;
          return;
        }
        const url = new URL(direct.dataset.invoiceHref);
        url.searchParams.set('body', 'Please send me the invoice for the approved scope. Preferred currency: ' + selectedCurrency() + '.');
        direct.href = url.href;
      };
      const setMode = (invoice) => {
        form.elements.requestType.value = invoice ? 'fixed_invoice' : 'free_scope_check';
        for (const btn of modeButtons) {
          btn.setAttribute('aria-pressed', String(btn.dataset.mode === form.elements.requestType.value));
        }
        form.querySelector('[data-scope-info]').hidden = invoice;
        form.querySelector('[data-invoice-info]').hidden = !invoice;
        syncDirectHref();
        if (!submit.disabled) submit.textContent = buttonLabel();
      };
      for (const btn of modeButtons) {
        btn.addEventListener('click', () => setMode(btn.dataset.mode === 'fixed_invoice'));
      }
      form.addEventListener('change', event => {
        if (event.target?.name === 'currency') {
          syncDirectHref();
          if (!submit.disabled) submit.textContent = buttonLabel();
        }
      });
      form.addEventListener('submit', async event => {
        event.preventDefault();
        if (submit.disabled) return;
        submit.disabled = true;
        submit.textContent = 'Sending…';
        error.textContent = '';
        try {
          const response = await fetch(form.action, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(Object.fromEntries(new FormData(form)))
          });
          const data = await response.json();
          if (!response.ok) {
            error.textContent = data.error || 'Please try again or email Nitin directly.';
            return;
          }
          summary.hidden = result.querySelector('.intake-actions').hidden = !data.mailtoHref;
          status.textContent = '';
          if (data.ok && !data.mailtoHref) {
            form.hidden = true;
            result.hidden = false;
            result.querySelector('h2').textContent = 'Request received';
            result.querySelector('p').textContent = '';
            result.focus();
            return;
          }
          const draft = new URL(data.mailtoHref);
          result.querySelector('h2').textContent = data.delivered
            ? 'Request sent' : 'Send your summary · ' + data.referenceId;
          gmail.textContent = data.delivered ? 'Follow up in Gmail' : 'Open Gmail draft';
          result.querySelector('p').textContent = data.nextSteps;
          summary.value = draft.searchParams.get('body');
          mail.href = draft.href;
          gmail.href = 'https://mail.google.com/mail/?' + new URLSearchParams({
            view: 'cm', fs: '1', to: draft.pathname, su: draft.searchParams.get('subject'), body: summary.value
          });
          form.hidden = true;
          result.hidden = false;
          result.focus();
        } catch {
          error.textContent = 'Could not confirm your request. Try again or email Nitin directly.';
        } finally {
          submit.disabled = false;
          submit.textContent = buttonLabel();
        }
      });
      // The invoice link is rendered below this script. Leave tracking to beacon.js.
      document.addEventListener('click', event => {
        const link = event.target.closest('a[href="#scope-intake"]');
        if (!link || event.defaultPrevented || event.button !== 0 ||
            event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        result.hidden = true;
        form.hidden = false;
        setMode(link.dataset.selectRequest === 'invoice');
        if (location.hash !== link.hash) history.pushState(null, '', link.hash);
        form.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
        form.elements.email.focus({ preventScroll: true });
      });
      copy.onclick = async () => {
        try {
          await navigator.clipboard.writeText(summary.value);
          status.textContent = 'Summary copied.';
        } catch {
          summary.select();
          status.textContent = 'Summary selected. Use your device’s copy command.';
        }
      };
      edit.onclick = () => {
        result.hidden = true;
        form.hidden = false;
        form.elements.email.focus();
      };
    })();
    </script>`;
}
