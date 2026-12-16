import { emitOps, OPS_APP } from "./opsTelemetry";

export const intakePath = "/api/v1/service-intake";
const offers = {
  "billing-leakage-audit": { name: "ClearRenewal", price: 399 },
  "excel-sales-dashboard": { name: "Excel Sales Dashboard", price: 299 },
};
export type Service = keyof typeof offers;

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
  const { service, requestType, email, company, billingSystemOrSource = "", notes = "" } =
    data as Record<string, unknown>;
  if (service !== "billing-leakage-audit" && service !== "excel-sales-dashboard") return;
  if (requestType !== "free_scope_check" && requestType !== "fixed_invoice") return;
  if (!validText(email, 254)) return;
  const [local, domain, extra] = email.trim().split("@");
  if (!local || !domain?.includes(".") || extra !== undefined || local.length > 64) return;
  if (!local.split(".").every(part => /^[a-z0-9!#$%&'*+/=?^_{|}~-]+$/i.test(part))) return;
  if (!domain.split(".").every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))) return;
  if (!validText(company, 160) || !company.trim() || !validText(billingSystemOrSource, 160) ||
      !validText(notes, 3000, true)) return;
  return { service, requestType, email: email.trim(), company: company.trim(),
    billingSystemOrSource: billingSystemOrSource.trim(), notes: notes.trim() } as const;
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

export async function serviceIntake(request: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST" } });
  const bucket = failures.get(request.headers.get("CF-Connecting-IP") ?? "");
  if (bucket && bucket.count >= 10 && bucket.until > Date.now()) {
    return Response.json({ ok: false, error: "Too many invalid requests. Try again in a minute." },
      { status: 429, headers: { "Retry-After": "60" } });
  }
  const raw = await readPayload(request);
  if (raw === undefined) return invalid(request, 413, "Request exceeds 16 KB. Shorten your notes.");
  const data = validate(raw);
  if (!data) return invalid(request, 400, "Check your email, company and request details.");
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const referenceId = "ref_" + Array.from(hash.slice(0, 8), b => b.toString(16).padStart(2, "0")).join("");
  const { service, requestType, company, email, billingSystemOrSource, notes } = data;
  const offer = offers[service];
  const invoice = requestType === "fixed_invoice";
  const subject = `${offer.name} — ${invoice ? "Fixed $" + offer.price + " B2B invoice" : "Free scope check"} — ${referenceId}`;
  const summary = [subject, `Company: ${company}`, `Email: ${email}`,
    billingSystemOrSource && `Source: ${billingSystemOrSource}`, notes && `Notes: ${notes}`].filter(Boolean).join("\r\n");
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
    : "Send this summary to Nitin for review. Include " + (service === "billing-leakage-audit"
      ? "one redacted contract and matching CSV headers." : "five masked rows, the expected total and two desired breakdowns.");

  const nextSteps = delivered
    ? `Sent to Nitin Sangwan (nitin@pistacks.com) · Reference ${referenceId}. Expect a reply within 1 business day — or attach redacted files now via Gmail/email below.`
    : "Your request hasn’t been sent. " + fallback;

  if (new URL(request.url).hostname === "pistacks.com" && !internal) {
    if (delivered) {
      emitOps(ctx, request, { app: OPS_APP, kind: "funnel", stage: "lead_intent",
        route: intakePath, context: service + ":" + requestType });
    } else {
      emitOps(ctx, request, { app: OPS_APP, kind: "error", route: intakePath,
        errorName: "IntakeEmailDeliveryError",
        message: `Intake email delivery failed for ${service} (${referenceId})` });
    }
  }
  return Response.json({ ok: true, referenceId, delivered, nextSteps, mailtoHref });
}

export function renderIntake(service: Service, fallbackHref: string) {
  return `
    <div class="intake">
      <form id="scope-intake" action="${intakePath}" method="post" aria-label="Service request" tabindex="-1">
        <input type="hidden" name="service" value="${service}">
        <label>Email<input type="email" name="email" autocomplete="email" maxlength="254" required></label>
        <label>Company<input name="company" autocomplete="organization" maxlength="160" required></label>
        <label>Request type<select name="requestType">
          <option value="free_scope_check">Free scope check</option>
          <option value="fixed_invoice">Fixed $${offers[service].price} B2B invoice</option>
        </select></label>
        <label>Source (optional)<input name="billingSystemOrSource" maxlength="160"
          placeholder="${service === "billing-leakage-audit" ? "Stripe or Chargebee" : "QuickBooks or CSV export"}"></label>
        <label class="wide">Notes (optional)<textarea name="notes" rows="3" maxlength="3000"
          placeholder="Redacted headers, ${service === "billing-leakage-audit" ? "contract count" : "desired breakdowns"} or preferred payment method (ACH, SEPA, wire)"></textarea></label>
        <p class="wide">Sends your request directly to Nitin Sangwan (nitin@pistacks.com) with a reference ID. You can attach redacted files on the next step.</p>
        <button class="btn-signal wide" type="submit">Send request</button>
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
      <a href="${fallbackHref}">Or email nitin@pistacks.com directly</a>
    </div>
    <script>
    (() => {
      const form = document.getElementById('scope-intake');
      const result = document.getElementById('intake-result');
      const submit = form.querySelector('button');
      const error = form.querySelector('[role=alert]');
      const summary = result.querySelector('textarea');
      const [gmail, mail] = result.querySelectorAll('a');
      const [copy, edit] = result.querySelectorAll('button');
      const status = result.querySelector('[role=status]');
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
          const draft = new URL(data.mailtoHref);
          result.querySelector('h2').textContent = data.delivered
            ? 'Request sent' : 'Send your summary · ' + data.referenceId;
          gmail.textContent = data.delivered ? 'Attach files in Gmail' : 'Open Gmail draft';
          result.querySelector('p').textContent = data.nextSteps;
          summary.value = draft.searchParams.get('body');
          mail.href = draft.href;
          gmail.href = 'https://mail.google.com/mail/?' + new URLSearchParams({
            view: 'cm', fs: '1', to: draft.pathname, su: draft.searchParams.get('subject'), body: summary.value
          });
          status.textContent = '';
          form.hidden = true;
          result.hidden = false;
          result.focus();
        } catch {
          error.textContent = 'Could not confirm your request. Try again or email Nitin directly.';
        } finally {
          submit.disabled = false;
          submit.textContent = 'Send request';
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
        form.elements.requestType.value = link.dataset.selectRequest === 'invoice'
          ? 'fixed_invoice' : 'free_scope_check';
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
