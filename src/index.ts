import { configPath, getServiceCheckoutConfig, intakePath, renderIntake, serviceConfig, serviceIntake } from "./serviceIntake";
import { ATLASSIAN_HOST_SITES, ATLASSIAN_PARTNER_STATUS, type AtlassianSiteSpec } from "./atlassian-docs";
import { DISCOVERY_MCP_SERVERS, LIVE_VALIDATORS, MCP_SERVERS, PRODUCTS, PUBLIC_PRODUCTS, type ProductEntry } from "./catalog";
import { OPS_APP, emitOps, sanitizeOpsMessage } from "./opsTelemetry";

interface Env extends Omit<Cloudflare.Env, "CELLGRID_GATEWAY" | "HUB_ORIGIN"> {
  CELLGRID_GATEWAY?: Fetcher;
  HUB_ORIGIN?: string;
  POLAR_CHECKOUT_AUDIT_URL?: string;
  POLAR_CHECKOUT_DASHBOARD_URL?: string;
}

const HUB_ORIGIN = "https://hub.pistacks.com";
const APEX_ORIGIN = "https://pistacks.com";

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "SAMEORIGIN",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
  "Content-Security-Policy":
    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline' https://ops.pistacks.com https://static.cloudflareinsights.com; connect-src 'self' https://ops.pistacks.com https://cloudflareinsights.com; frame-ancestors 'self'; base-uri 'self'; form-action 'self'",
};

function htmlResponse(html: string, status = 200): Response {
  return new Response(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      ...SECURITY_HEADERS,
    },
  });
}

function jsonResponse(body: unknown, status = 200, headOnly = false): Response {
  return new Response(headOnly ? null : JSON.stringify(body, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
      "Cache-Control": "public, max-age=300",
      ...SECURITY_HEADERS,
    },
  });
}

function textResponse(
  body: string,
  contentType = "text/plain; charset=utf-8",
  status = 200,
  headOnly = false,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(headOnly ? null : body, {
    status,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=300",
      ...SECURITY_HEADERS,
      ...extraHeaders,
    },
  });
}

function methodNotAllowedResponse(): Response {
  return new Response("Method Not Allowed", {
    status: 405,
    headers: {
      Allow: "GET, HEAD, OPTIONS",
      "Cache-Control": "no-store",
      ...SECURITY_HEADERS,
    },
  });
}

function renderLayout(opts: {
  title: string;
  description: string;
  canonicalPath: string;
  currentNav: "home" | "mcp" | "security" | "support" | "legal";
  origin: string;
  jsonLd?: unknown;
  mainHtml: string;
}): string {
  const canonical = `${opts.origin}${opts.canonicalPath}`;
  const directory = opts.origin === APEX_ORIGIN ? HUB_ORIGIN : "";
  const navItems: Array<{ key: typeof opts.currentNav; href: string; label: string }> = [
    { key: "home", href: directory + "/", label: "All Tools" },
    { key: "mcp", href: directory + "/mcp", label: "Developers & API" },
    { key: "security", href: "/security", label: "Security" },
    { key: "support", href: "/support", label: "Support" },
  ];

  const navHtml = navItems
    .map((item) => {
      const current = item.key === opts.currentNav ? ' aria-current="page"' : "";
      return `<li><a href="${item.href}"${current}>${esc(item.label)}</a></li>`;
    })
    .join("");

  const jsonLdScript = opts.jsonLd
    ? `<script type="application/ld+json">${JSON.stringify(opts.jsonLd)}</script>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(opts.title)}</title>
  <meta name="description" content="${esc(opts.description)}">
  <link rel="canonical" href="${esc(canonical)}">
  <link rel="icon" type="image/png" href="/favicon.png">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="PiStack">
  <meta property="og:title" content="${esc(opts.title)}">
  <meta property="og:description" content="${esc(opts.description)}">
  <meta property="og:url" content="${esc(canonical)}">
  <meta property="og:image" content="${esc(opts.origin)}/logo.png">
  ${jsonLdScript}
  <style>
    :root {
      --paper: #F7F3EB;
      --surface: #FFFDF9;
      --surface-subtle: #EFE9DC;
      --ink: #14181F;
      --ink-secondary: #363E4C;
      --ink-muted: #5A6272;
      --line: #D8CFBE;
      --line-strong: #14181F;
      --signal: #F3C623;
      --signal-deep: #9E7408;
      --crimson: #A61B1B;
      --crimson-bg: #FDF2F2;
      --crimson-line: #E8B4B4;
      --brass: #7C5C24;
      --ok-bg: #E6F4EC;
      --ok-ink: #115429;
      --accent-ink: #0F2D59;
      --font-serif: "Iowan Old Style", "Palatino Linotype", "Book Antiqua", Baskerville, Charter, Georgia, serif;
      --font-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      --font-mono: "SFMono-Regular", "JetBrains Mono", ui-monospace, Menlo, Consolas, monospace;
      color-scheme: light;
      scrollbar-color: #8A8272 #EFE9DC;
    }
    *, *::before, *::after { box-sizing: border-box; }
    ::selection { background: var(--signal); color: var(--ink); }
    html {
      font-family: var(--font-sans);
      background: var(--paper);
      background-image: radial-gradient(rgba(20, 24, 31, 0.035) 1px, transparent 0);
      background-size: 24px 24px;
      color: var(--ink);
      line-height: 1.55;
      caret-color: var(--ink);
    }
    body { margin: 0; font-variant-numeric: tabular-nums; }
    a {
      color: var(--ink);
      text-underline-offset: 0.22em;
      text-decoration-thickness: 1.5px;
    }
    a:hover { color: var(--accent-ink); }
    :focus-visible {
      outline: 2.5px solid var(--ink);
      outline-offset: 3px;
    }
    code, pre {
      font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.9em;
    }
    .shell {
      max-inline-size: 74rem;
      margin-inline: auto;
      padding-inline: clamp(1rem, 3vw, 2.25rem);
    }
    .site-header {
      border-block-end: 2px solid var(--ink);
      background: var(--surface);
    }
    .header-inner {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      padding-block: 0.9rem;
    }
    .brand-link {
      display: inline-flex;
      align-items: center;
      gap: 0.7rem;
      text-decoration: none;
      font-family: var(--font-serif);
      font-weight: 700;
      font-size: 1.28rem;
      letter-spacing: -0.02em;
    }
    .brand-link img {
      inline-size: 2.05rem;
      block-size: 2.05rem;
      border-radius: 5px;
      border: 1.5px solid var(--ink);
    }
    .site-nav ul {
      list-style: none;
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem;
      margin: 0;
      padding: 0;
    }
    .site-nav a {
      position: relative;
      display: inline-block;
      padding: 0.45rem 0.75rem;
      text-decoration: none;
      font-weight: 600;
      font-size: 0.94rem;
      color: var(--ink-secondary);
    }
    .site-nav a:hover { color: var(--ink); }
    .site-nav a[aria-current="page"] {
      color: var(--ink);
    }
    .site-nav a[aria-current="page"]::after {
      content: "";
      position: absolute;
      inset: auto 0.5rem 0;
      border-block-end: 3px solid var(--crimson);
    }
    .hero {
      padding-block: clamp(2.35rem, 4.8vw, 3.85rem) clamp(2rem, 4vw, 2.85rem);
      border-block-end: 1px solid var(--line);
    }
    .hub-hero-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.16fr) minmax(0, 0.95fr);
      gap: clamp(1.5rem, 3.5vw, 2.75rem);
      align-items: start;
    }
    @media (max-width: 58rem) {
      .hub-hero-grid { grid-template-columns: 1fr; }
    }
    .eyebrow-kicker {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      font-family: var(--font-mono);
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--brass);
      margin: 0 0 0.7rem;
    }
    .eyebrow-kicker::before {
      content: "";
      inline-size: 1.4rem;
      block-size: 2px;
      background: var(--crimson);
    }
    h1 {
      font-family: var(--font-serif);
      font-size: clamp(2.1rem, 4.2vw, 3.3rem);
      line-height: 1.09;
      letter-spacing: -0.025em;
      margin: 0 0 1.05rem;
      text-wrap: balance;
      max-inline-size: 23ch;
    }
    .lead {
      font-size: clamp(1.04rem, 1.38vw, 1.18rem);
      color: var(--ink-secondary);
      max-inline-size: 62ch;
      margin: 0 0 1.6rem;
    }
    .atelier-specimen {
      background: var(--surface);
      border: 1.5px solid var(--ink);
      border-radius: 10px;
      box-shadow: 6px 6px 0 rgba(20, 24, 31, 0.09);
      overflow: hidden;
    }
    .specimen-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      padding: 0.65rem 1rem;
      background: var(--ink);
      color: var(--surface);
      font-family: var(--font-mono);
      font-size: 0.73rem;
      letter-spacing: 0.05em;
      text-transform: uppercase;
    }
    .specimen-stamp {
      display: inline-block;
      padding: 0.14rem 0.48rem;
      border-radius: 4px;
      background: var(--crimson-bg);
      color: var(--crimson);
      border: 1px solid var(--crimson-line);
      font-family: var(--font-mono);
      font-size: 0.71rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    .specimen-stamp.ok {
      background: var(--ok-bg);
      color: var(--ok-ink);
      border-color: #B6DFC4;
    }
    .specimen-rows {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .specimen-row {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 0.35rem 0.85rem;
      padding: 0.82rem 1rem;
      border-block-end: 1px dashed var(--line);
      align-items: baseline;
    }
    .specimen-row:last-child { border-block-end: 0; }
    .specimen-title {
      font-weight: 700;
      font-size: 0.91rem;
      color: var(--ink);
    }
    .specimen-cite {
      grid-column: 1 / -1;
      font-family: var(--font-mono);
      font-size: 0.76rem;
      color: var(--ink-secondary);
    }
    .specimen-strike {
      text-decoration: line-through;
      text-decoration-color: var(--crimson);
      text-decoration-thickness: 2px;
      color: var(--ink-muted);
      margin-inline-end: 0.35rem;
    }
    .services {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 21rem), 1fr));
      gap: 1.15rem;
    }
    .service {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      padding: clamp(1.2rem, 3vw, 1.7rem);
      border: 1px solid var(--line);
      border-block-start: 3px solid var(--ink);
      border-radius: 10px;
      background: var(--surface);
      box-shadow: 0 2px 6px rgba(20, 24, 31, 0.04);
    }
    .service h3, .audit-confirmation h2 {
      font-family: var(--font-serif);
      margin: 0;
      font-size: 1.24rem;
      line-height: 1.28;
    }
    .service p { color: var(--ink-secondary); }
    .service strong { margin-top: auto; font-family: var(--font-mono); font-size: 1.05rem; }
    .service a { margin-top: 1rem; }
    .excel-offer {
      display: grid;
      grid-template-columns: 1.32fr 1fr;
      align-items: start;
      gap: clamp(2rem, 4vw, 3.5rem);
      font-variant-numeric: tabular-nums;
    }
    .excel-offer > * { min-width: 0; }
    .excel-offer h1 { font-size: clamp(2.1rem, 3.6vw, 2.75rem); margin-bottom: .85rem; }
    .excel-offer .lead { font-size: 1.1rem; margin-bottom: 1.45rem; }
    .excel-offer + .block .arch-strip { gap: 1.5rem; }
    .excel-offer + .block .arch-step { background: var(--surface); border: 1px solid var(--line); border-inline-start: 3px solid var(--brass); padding: 1.15rem 1.25rem; }
    .excel-offer + .block h3 { font-family: var(--font-serif); margin: 0 0 .5rem; font-size: 1.12rem; }
    .excel-offer + .block p + p { margin-top: .75rem; }
    .excel-offer + .block > p { margin-top: 1.5rem; }
    .intake {
      background: var(--surface);
      border: 1.5px solid var(--ink);
      border-radius: 10px;
      padding: 1.3rem;
      font-size: .94rem;
      box-shadow: 5px 5px 0 rgba(20, 24, 31, 0.07);
    }
    #scope-intake:not([hidden]) {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr));
      gap: .85rem;
      scroll-margin-top: 5rem;
    }
    .intake .wide { grid-column: 1 / -1; }
    .intake label { font-weight: 600; }
    .intake :is(input,select,textarea) {
      display: block;
      width: 100%;
      margin-top: .25rem;
      padding: .55rem;
      font: 400 1rem/1.4 system-ui;
      color: var(--ink);
      background: var(--surface);
      border: 1px solid var(--ink-muted);
      border-radius: 6px;
    }
    #scope-intake button { justify-content: center; }
    .intake button { cursor: pointer; font-family: inherit; }
    .intake p { overflow-wrap: anywhere; margin: 0; color: var(--ink-secondary); }
    .intake h2 { margin-top: 0; font-size: 1.15rem; overflow-wrap: anywhere; }
    .intake [role=alert] { color: #942412; }
    .intake [role=alert]:empty { display: none; }
    .intake > a { display: inline-block; margin-top: .75rem; }
    .intake-actions button:last-child {
      font: inherit;
      border: 0;
      background: transparent;
      text-decoration: underline;
      padding: .5rem 0;
    }
    .intake-actions:not([hidden]) { display: flex; flex-wrap: wrap; align-items: center; gap: .75rem; margin-block: 1rem; }
    .intake input::placeholder { color: var(--ink-muted); opacity: 1; }
    .intake button:disabled { cursor: wait; background: var(--line); }
    .intake input:user-invalid { border-color: #942412; }
    .intake-modes {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.45rem;
    }
    .intake-modes button {
      min-height: 44px;
      padding: 0.45rem 0.65rem;
      font-size: 0.88rem;
      font-weight: 600;
      color: var(--ink-secondary);
      background: var(--surface-subtle);
      border: 1px solid var(--line);
      border-radius: 8px;
    }
    .intake-modes button[aria-pressed="true"] {
      color: var(--ink);
      background: var(--surface);
      border-color: var(--line-strong);
      font-weight: 700;
    }
    .currency-group {
      border: 0;
      padding: 0;
      margin: 0;
    }
    .currency-group legend {
      font-weight: 600;
      padding: 0;
      margin-block-end: 0.35rem;
    }
    .currency-options {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.45rem;
    }
    .currency-pill {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.35rem;
      min-height: 44px;
      padding: 0.35rem 0.5rem;
      border: 1px solid var(--line);
      border-radius: 8px;
      background: var(--surface);
      cursor: pointer;
      font-weight: 600;
      font-size: 0.88rem;
    }
    .currency-pill input {
      width: auto;
      margin: 0;
      accent-color: var(--ink);
    }
    .currency-pill:has(:checked) {
      border-color: var(--line-strong);
      background: var(--surface-subtle);
    }
    .card-checkout-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.65rem;
      margin-top: 0.9rem;
      padding-top: 0.9rem;
      border-top: 1px solid var(--line);
      font-size: 0.9rem;
      color: var(--ink-secondary);
    }
    .renewal-actions { display: flex; flex-wrap: wrap; column-gap: 1.25rem; }
    .renewal-actions a {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      font-size: .94rem;
      font-weight: 600;
      text-underline-offset: .2em;
    }
    .renewal-actions a:hover { text-decoration-thickness: 2px; }
    .sample-proof {
      background: var(--surface);
      border: 1.5px solid var(--ink);
      border-block-start: 5px solid var(--crimson);
      border-radius: 10px;
      padding: 1.3rem 1.35rem;
      box-shadow: 6px 6px 0 rgba(20, 24, 31, 0.08);
    }
    .sample-proof.ok-ledger {
      border-block-start-color: var(--ok-ink);
    }
    .sample-proof-kicker {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      font-family: var(--font-mono);
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--brass);
      padding-block-end: 0.6rem;
      margin-block-end: 0.7rem;
      border-block-end: 1px dashed var(--line);
    }
    .sample-proof h2 { font-family: var(--font-serif); font-size: 1.28rem; margin: 0; }
    .sample-proof p { color: var(--ink-secondary); margin: .7rem 0; font-size: 0.93rem; }
    .sample-proof dl {
      display: grid;
      grid-template-columns: 1fr auto;
      column-gap: .75rem;
      margin-block: 0.95rem;
      padding: 0.75rem 0.9rem;
      background: var(--paper);
      border: 1px solid var(--line);
      border-radius: 7px;
      font-family: var(--font-mono);
      font-size: 0.87rem;
    }
    .sample-proof dt, .sample-proof dd { margin: 0; padding-block: .38rem; }
    .sample-proof dd { text-align: right; font-weight: 600; }
    .sample-proof dl > :nth-last-child(-n+2) {
      border-top: 1.5px solid var(--ink);
      font-weight: 700;
      color: var(--crimson);
    }
    .sample-proof.ok-ledger dl > :nth-last-child(-n+2) {
      color: var(--ok-ink);
    }
    .voucher-redline-note {
      padding: 0.6rem 0.8rem;
      background: var(--crimson-bg);
      border-inline-start: 3px solid var(--crimson);
      border-radius: 4px;
      font-size: 0.85rem;
      color: var(--ink);
      margin-block: 0.75rem;
    }
    .voucher-ok-note {
      padding: 0.6rem 0.8rem;
      background: var(--ok-bg);
      border-inline-start: 3px solid var(--ok-ink);
      border-radius: 4px;
      font-size: 0.85rem;
      color: var(--ink);
      margin-block: 0.75rem;
    }
    @media (max-width: 54rem) {
      .excel-offer { grid-template-columns: 1fr; gap: 2rem; padding-block: 1.75rem; }
      .excel-offer h1 { font-size: 1.875rem; }
      .excel-offer .lead { font-size: 1rem; margin-bottom: 1rem; }
      .excel-offer .intake { padding: 1rem; }
    }
    .audit-confirmation {
      margin-top: 1.5rem;
      padding: 1.25rem;
      background: var(--ok-bg);
      color: var(--ok-ink);
      border-inline-start: 4px solid currentColor;
      border-radius: 8px;
    }
    .audit-confirmation p { margin: .5rem 0 0; }
    .arch-strip {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
      gap: 1rem;
      margin-block-start: 1.75rem;
    }
    .arch-step {
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: 10px;
      padding: 1.15rem 1.25rem;
    }
    .arch-step h2 {
      font-family: var(--font-serif);
      font-size: 1.06rem;
      margin: 0 0 0.4rem;
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .arch-step p {
      margin: 0;
      font-size: 0.93rem;
      color: var(--ink-secondary);
      max-inline-size: 62ch;
    }
    section.block {
      padding-block: 2.75rem 2.25rem;
      border-block-end: 1px solid var(--line);
    }
    section.block > h2 {
      font-family: var(--font-serif);
      font-size: clamp(1.5rem, 2.5vw, 2.05rem);
      letter-spacing: -0.02em;
      margin: 0 0 0.55rem;
      text-wrap: balance;
    }
    .section-intro {
      color: var(--ink-secondary);
      max-inline-size: 70ch;
      margin: 0 0 1.5rem;
    }
    .hero-links {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.75rem 1.25rem;
      font-weight: 600;
      font-size: 0.95rem;
    }
    .catalog-controls {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.85rem 1.25rem;
      margin-block-end: 1rem;
    }
    .catalog-search {
      flex: 1 1 20rem;
      max-inline-size: 28rem;
      padding: 0.62rem 0.9rem;
      font: inherit;
      font-size: 0.95rem;
      border: 1px solid var(--ink-muted);
      border-radius: 8px;
      background: var(--surface);
      color: var(--ink);
    }
    .catalog-count {
      font-size: 0.88rem;
      font-weight: 600;
      color: var(--ink-muted);
      margin: 0;
    }
    .product-item[hidden] { display: none !important; }
    details.matrix-details summary {
      cursor: pointer;
      font-weight: 700;
      font-size: 1rem;
      padding: 0.75rem 1rem;
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: 10px;
      display: inline-block;
    }
    details.matrix-details[open] summary { margin-block-end: 1rem; }
    .tablist-scroller {
      display: flex;
      overflow-x: auto;
      gap: 0.25rem;
      border-block-end: 1px solid var(--line);
      margin-block-end: 1.5rem;
    }
    [role="tab"] {
      position: relative;
      flex: none;
      appearance: none;
      background: transparent;
      border: 0;
      padding: 0.7rem 1rem;
      font: inherit;
      font-weight: 600;
      font-size: 0.94rem;
      color: var(--ink-secondary);
      cursor: pointer;
    }
    [role="tab"]:hover { color: var(--ink); }
    [role="tab"][aria-selected="true"] {
      color: var(--ink);
    }
    [role="tab"][aria-selected="true"]::after {
      content: "";
      position: absolute;
      inset: auto 0 0;
      border-block-end: 3px solid var(--crimson);
    }
    .panel-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(21rem, 1fr));
      gap: 1.1rem;
    }
    .product-item {
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: 10px;
      padding: 1.25rem;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 1rem;
      transition: border-color 140ms ease, box-shadow 140ms ease;
    }
    .product-item:hover {
      border-color: var(--ink);
      box-shadow: 3px 3px 0 rgba(20, 24, 31, 0.06);
    }
    .product-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 0.75rem;
      flex-wrap: wrap;
    }
    .product-item h3 {
      font-family: var(--font-serif);
      margin: 0;
      font-size: 1.18rem;
      letter-spacing: -0.01em;
    }
    .status-pill {
      display: inline-block;
      font-family: var(--font-mono);
      font-size: 0.73rem;
      font-weight: 700;
      padding: 0.18rem 0.52rem;
      border-radius: 5px;
      background: var(--ok-bg);
      color: var(--ok-ink);
    }
    .product-summary {
      margin: 0.55rem 0;
      font-size: 0.94rem;
      color: var(--ink-secondary);
    }
    .verifier-box {
      background: var(--surface-subtle);
      border-radius: 8px;
      padding: 0.7rem 0.85rem;
      font-size: 0.86rem;
      color: var(--ink);
    }
    .product-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.65rem;
      padding-block-start: 0.5rem;
      border-block-start: 1px solid var(--line);
    }
    .btn-primary {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      background: var(--ink);
      color: var(--surface);
      text-decoration: none;
      font-weight: 600;
      font-size: 0.88rem;
      padding: 0.52rem 0.9rem;
      border-radius: 8px;
    }
    .btn-primary:hover {
      background: #272C38;
      color: var(--surface);
    }
    .btn-signal, .btn-secondary, #scope-intake button[type="submit"] {
      min-height: 44px;
    }
    .btn-signal, .btn-secondary {
      display: inline-flex;
      align-items: center;
      background: var(--signal);
      color: var(--ink);
      border: 1px solid var(--ink);
      text-decoration: none;
      font-weight: 700;
      font-size: 0.85rem;
      padding: 0.46rem 0.8rem;
      border-radius: 8px;
    }
    .btn-secondary { background: var(--surface); }
    .btn-secondary:hover { background: var(--line); color: var(--ink); }
    .btn-signal:hover {
      background: #F2C700;
      color: var(--ink);
    }
    .price-note {
      font-size: 0.83rem;
      font-weight: 600;
      color: var(--ink-muted);
    }
    .table-wrapper {
      overflow: auto;
      max-inline-size: 100%;
      container-type: inline-size;
      border: 1px solid var(--line);
      border-radius: 12px;
      background: var(--surface);
    }
    table.matrix {
      inline-size: 100%;
      border-collapse: separate;
      border-spacing: 0;
      font-size: 0.9rem;
    }
    table.matrix caption {
      text-align: start;
      padding: 0.9rem 1.1rem;
      font-weight: 700;
      border-block-end: 1px solid var(--line);
      background: var(--surface-subtle);
    }
    table.matrix thead {
      position: sticky;
      inset-block-start: 0;
      z-index: 1;
      background: var(--surface-subtle);
    }
    table.matrix th, table.matrix td {
      text-align: start;
      padding: 0.75rem 1rem;
      border-block-end: 1px solid var(--line);
      vertical-align: top;
    }
    table.matrix tbody th {
      position: sticky;
      inset-inline-start: 0;
      background: var(--surface);
      font-weight: 700;
    }
    @container (width < 640px) {
      table.matrix, table.matrix thead, table.matrix tbody, table.matrix tr, table.matrix th, table.matrix td {
        display: block;
      }
      table.matrix thead { display: none; }
      table.matrix tr { border-block-end: 2px solid var(--line); }
      table.matrix tbody th {
        position: static;
        background: var(--surface-subtle);
      }
      table.matrix {
        --label-2: "Platform Rail";
        --label-3: "Deterministic Verifier";
        --label-4: "Pricing";
      }
      table.matrix td:nth-child(2)::before { content: var(--label-2) ": "; font-weight: 700; }
      table.matrix td:nth-child(3)::before { content: var(--label-3) ": "; font-weight: 700; }
      table.matrix td:nth-child(4)::before { content: var(--label-4) ": "; font-weight: 700; }
    }
    .product-head h3 a {
      text-decoration: none;
    }
    .product-head h3 a:hover {
      text-decoration: underline;
    }
    .validator-strip {
      margin-block-start: 1.65rem;
      padding: 1.15rem 1.25rem;
      background: var(--surface);
      border: 1.5px solid var(--ink);
      border-radius: 14px;
    }
    .validator-strip-head {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      justify-content: space-between;
      gap: 0.4rem 1rem;
      margin-block-end: 0.9rem;
    }
    .validator-strip-head h2 {
      margin: 0;
      font-size: clamp(1.15rem, 1.9vw, 1.4rem);
      letter-spacing: -0.02em;
    }
    .validator-strip-sub {
      margin: 0;
      font-size: 0.9rem;
      color: var(--ink-secondary);
    }
    .validator-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(12.25rem, 1fr));
      gap: 0.8rem;
    }
    .validator-card {
      position: relative;
      background: var(--paper);
      border: 1px solid var(--line);
      border-radius: 10px;
      padding: 0.95rem 1rem;
      display: grid;
      grid-template-rows: auto auto 1fr auto;
      gap: 0.45rem;
      transition: border-color 140ms ease, transform 140ms ease, background-color 140ms ease;
    }
    .validator-card:has(a.card-link:hover) {
      border-color: var(--ink);
      background: var(--surface);
      transform: translateY(-1px);
    }
    .validator-card:has(a.card-link:focus-visible) {
      outline: 2.5px solid var(--ink);
      outline-offset: 2px;
    }
    .validator-badge {
      justify-self: start;
      display: inline-block;
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.01em;
      padding: 0.16rem 0.48rem;
      border-radius: 5px;
      background: var(--signal);
      color: var(--ink);
    }
    .validator-card h3 {
      margin: 0;
      font-size: 0.97rem;
      line-height: 1.3;
    }
    .validator-card a.card-link {
      text-decoration: none;
    }
    .validator-card a.card-link:focus-visible {
      outline: none;
    }
    .validator-card a.card-link::after {
      content: "";
      position: absolute;
      inset: 0;
      z-index: 1;
    }
    .validator-desc {
      margin: 0;
      font-size: 0.84rem;
      line-height: 1.45;
      color: var(--ink-secondary);
    }
    .validator-cta {
      margin-block-start: 0.2rem;
      font-size: 0.84rem;
      font-weight: 700;
      color: var(--accent-ink);
    }
    @media (prefers-reduced-motion: reduce) {
      .validator-card { transition: none; }
      .validator-card:has(a.card-link:hover) { transform: none; }
    }
    .breadcrumb {
      font-size: 0.9rem;
      margin: 0 0 1rem;
      color: var(--ink-muted);
    }
    .product-detail-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.75rem;
      margin-block: 1.25rem 1.75rem;
    }
    .prose {
      max-inline-size: 70ch;
      padding-block: 2.5rem;
    }
    .prose h1 { max-inline-size: 28ch; }
    .prose h2 { margin-block: 2rem 0.6rem; font-size: 1.35rem; }
    .prose p, .prose li { color: var(--ink-secondary); }
    pre.code-block {
      background: #14171F;
      color: #F8FAFC;
      padding: 1.1rem 1.25rem;
      border-radius: 10px;
      overflow-x: auto;
      line-height: 1.5;
    }
    footer.site-footer {
      padding-block: 2.25rem 3rem;
      color: var(--ink-muted);
      font-size: 0.9rem;
    }
    .footer-inner {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 1rem;
    }
    .footer-links {
      display: flex;
      flex-wrap: wrap;
      gap: 1.1rem;
    }
  </style>
</head>
<body>
  <header class="site-header">
    <div class="shell header-inner">
      <a class="brand-link" href="${directory}/">
        <img src="/logo.png" alt="PiStack logo" width="34" height="34">
        <span>PiStack</span>
      </a>
      <nav class="site-nav" aria-label="Primary">
        <ul>${navHtml}</ul>
      </nav>
    </div>
  </header>
  <main class="shell">
    ${opts.mainHtml}
  </main>
  <footer class="site-footer">
    <div class="shell footer-inner">
      <div>PiStack Software · Contact <a href="mailto:hello@pistacks.com">hello@pistacks.com</a></div>
      <div class="footer-links">
        <a href="${directory}/mcp">Developers &amp; API</a>
        <a href="/security">Security</a>
        <a href="/privacy">Privacy Policy</a>
        <a href="/terms">Terms of Service</a>
        <a href="${directory}/sitemap.xml">Sitemap</a>
        <button type="button" style="background:transparent;border:1px solid var(--line);border-radius:6px;padding:0.15rem 0.55rem;font:inherit;font-size:0.82rem;color:var(--ink-secondary);cursor:pointer;" data-ops-report data-ops-rule="PISTACK_CATALOG_FEEDBACK" data-ops-detail="Visitor flagged catalog link or documentation issue on pistacks.com">Report broken link</button>
      </div>
    </div>
  </footer>
  <script id="pistack-outbound-telemetry">
    (() => {
      if (['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return;
      globalThis.fetchLater ??= function fetchLater(url, init = {}) {
        let timeoutHandle;
        let activated = false;
        function sendNow() {
          if (!(init.signal && init.signal.aborted)) {
            if ((typeof Request !== 'undefined' && 'keepalive' in Request.prototype) || init.method !== 'POST' || init.headers) {
              fetch(url, Object.assign({}, init, { keepalive: true })).catch(() => {});
              activated = true;
            } else {
              activated = navigator.sendBeacon(url, init.body);
            }
          }
          destroy();
        }
        function destroy() {
          document.removeEventListener('visibilitychange', sendNow);
          clearTimeout(timeoutHandle);
        }
        if (document.visibilityState === 'hidden') {
          queueMicrotask(sendNow);
        } else {
          document.addEventListener('visibilitychange', sendNow);
          if (typeof init.activateAfter === 'number' && init.activateAfter >= 0) {
            timeoutHandle = setTimeout(sendNow, init.activateAfter);
          }
        }
        if (init.signal) {
          init.signal.addEventListener('abort', destroy);
        }
        return { get activated() { return activated; } };
      };

      const beacon = document.createElement('script');
      beacon.src = 'https://ops.pistacks.com/beacon.js';
      beacon.dataset.app = 'pistack-site';
      document.head.append(beacon);

      const BEACON_URL = 'https://ops.pistacks.com/v1/beacon';
      const sent = new Set();
      function emitBeacon(stage, context) {
        const host = location.hostname || 'pistacks.com';
        const fullContext = (host + ':' + context).slice(0, 240);
        const key = stage + '::' + fullContext;
        if (sent.has(key)) return;
        sent.add(key);
        const body = JSON.stringify({
          app: 'pistack-site',
          kind: 'funnel',
          stage,
          route: location.pathname || '/',
          context: fullContext,
          referrer: document.referrer || '',
        });
        try {
          globalThis.fetchLater(BEACON_URL, {
            method: 'POST',
            headers: { 'content-type': 'text/plain;charset=UTF-8' },
            body,
            activateAfter: 0,
          });
        } catch (_) {}
      }

      function handleInteraction(e) {
        const target = e.target;
        if (!target || typeof target.closest !== 'function') return;
        const el = target.closest('a,button');
        if (!el || el.hasAttribute('data-draft')) return;
        const href = el.getAttribute('href') || '';
        const explicitStage = el.getAttribute('data-ops-stage');
        // beacon.js owns these stages, even if a URL contains a pricing hint.
        if (explicitStage === 'lead_intent' || explicitStage === 'proof_click') return;
        const isUpgrade =
          explicitStage === 'upgrade_click' ||
          href.includes('/pricing') ||
          el.hasAttribute('data-ops-upgrade');
        if (isUpgrade) {
          e.stopImmediatePropagation();
          emitBeacon('upgrade_click', el.getAttribute('data-ops-context') || href.slice(0, 120));
          return;
        }
        if (explicitStage === 'real_run') {
          emitBeacon('real_run', el.getAttribute('data-ops-context') || href.slice(0, 120));
        }
      }

      document.addEventListener('click', handleInteraction);
      document.addEventListener('auxclick', (e) => {
        if (e.button === 1) handleInteraction(e);
      });
    })();
  </script>
</body>
</html>`;
}

function homeAttribution(slug: string): string {
  return slug === "clearsheet-mcp" ? ' data-ops-stage="upgrade_click" data-ops-context="home:clearsheet-mcp"' : "";
}

function renderClawHubLink(p: ProductEntry): string {
  return p.clawHubUrl
    ? `<a href="${esc(p.clawHubUrl)}" data-ops-stage="upgrade_click" data-ops-context="pro:${esc(p.slug)}">View on ClawHub</a>`
    : "";
}

function renderLiveValidatorGrid(contextScope: string): string {
  const cards = LIVE_VALIDATORS.map(
    (v) => {
      const attribution = (contextScope === "hub" && homeAttribution(v.slug)) ||
        ` data-ops-stage="real_run" data-ops-context="${esc(contextScope)}:validator:${esc(v.slug)}"`;
      return `<article class="validator-card">
      <span class="validator-badge">${esc(v.badge)}</span>
      <h3><a class="card-link" href="${esc(v.url)}"${attribution}>${esc(v.product)} — ${esc(v.title)}</a></h3>
      <p class="validator-desc">${esc(v.description)}</p>
      <span class="validator-cta">${esc(v.ctaLabel)}</span>
    </article>`;
    }
  ).join("");
  return `<div class="validator-grid">${cards}</div>`;
}

function renderUpgradeLink(p: ProductEntry): string {
  if (!p.checkoutUrl) return "";
  const tierPart = p.pricingSummary.split("·").pop()?.trim() || "Pro";
  const ctaVerb = p.checkoutUrl.includes("/pricing") ? "Activate" : "Subscribe";
  const ctaText = p.checkoutLabel ?? (tierPart.toLowerCase().includes("pro")
    ? `${ctaVerb} (${tierPart})`
    : `${ctaVerb} Pro (${tierPart})`);
  return `<a class="btn-signal" href="${esc(p.checkoutUrl)}" data-ops-stage="upgrade_click" data-ops-context="pro:${esc(p.slug)}">${esc(ctaText)}</a>`;
}

function renderProductCard(p: ProductEntry): string {
  const upgradeBtn = renderUpgradeLink(p) || `<span class="price-note">${esc(p.pricingSummary)}</span>`;
  const searchTerms = `${p.name} ${p.railLabel} ${p.summary} ${p.pricingSummary}`.toLowerCase();

  return `<article class="product-item" id="product-${esc(p.slug)}" data-rail="${esc(p.rail)}" data-search="${esc(searchTerms)}">
    <div>
      <div class="product-head">
        <h3><a href="/products/${esc(p.slug)}">${esc(p.name)}</a></h3>
        <span class="status-pill">${esc(p.status)}</span>
      </div>
      <p class="product-summary">${esc(p.summary)}</p>
    </div>
    <div class="product-actions">
      <a class="btn-primary" href="${p.privatePreview ? `/products/${esc(p.slug)}` : esc(p.primaryUrl)}"${homeAttribution(p.slug)}>${esc(p.actionLabel)}</a>
      ${upgradeBtn}
      ${renderClawHubLink(p)}
    </div>
  </article>`;
}

const INVOICE_SETUP = "https://clearinvoice.pistacks.com/setup";

function renderInvoiceRequest(price: number, service: "billing-leakage-audit" | "excel-sales-dashboard"): string {
  return `<p>Already scoped? <a href="#scope-intake" data-select-request="invoice" data-ops-stage="upgrade_click" data-ops-context="${service}:invoice_cta">Request a fixed $${price} Wise B2B invoice</a></p>`;
}

const EXCEL_PATH = "/services/excel-sales-dashboard";

function renderExcelService(origin: string, checkoutReturn: boolean, polarCheckoutUrl: string | null = null): string {
  return renderLayout({
    title: "Interactive Excel Sales Dashboard — $299 | PiStack",
    description: "Get an Excel sales dashboard you can refresh. We check the totals against your export and send the workbook within 24 hours of receiving your file and agreed reporting rules.",
    canonicalPath: EXCEL_PATH,
    currentNav: "home",
    origin,
    mainHtml: `
    ${checkoutReturn ? `<aside class="audit-confirmation" role="status">
      <h2>Next step after checkout</h2>
      <p>Email your redacted export and invoice or reference number to <a href="mailto:nitin@pistacks.com">nitin@pistacks.com</a>. Include your returns rule and desired breakdowns. The 24-hour clock starts once intake is complete.</p>
    </aside>` : ""}
    <section class="hero excel-offer">
      <div>
        <p class="eyebrow-kicker">24-Hour Workbook Atelier · $299 Fixed Fee</p>
        <h1>Excel sales dashboard</h1>
        <p class="lead">Stop spending Monday morning fixing broken pivots after a refund or late CSV row shifts last month’s numbers. Send one raw sales export—we deliver a refreshable Excel workbook reconciled to your export to the cent.</p>
        ${renderIntake("excel-sales-dashboard", polarCheckoutUrl)}
      </div>
      <aside class="sample-proof ok-ledger">
        <div class="sample-proof-kicker"><span>Specimen · Reconciled Sales Tie-Out</span><span class="specimen-stamp ok">0.00 Variance</span></div>
        <h2>Sample dashboard</h2>
        <p>An October order (<code>$789.45</code>) and a November return (<code>RET-2026-041 · -$189.45</code>) net cleanly by month without double-counting.</p>
        <dl>
          <dt>October 2026 (Gross Cleared)</dt><dd>$2,039.45</dd>
          <dt>November 2026 (Net of RET-041)</dt><dd>$2,606.05</dd>
          <dt>Reconciled Net Sales (USD)</dt><dd>$4,645.50</dd>
        </dl>
        <div class="voucher-ok-note"><strong>Exceptions tab included:</strong> 1 malformed test row isolated with reason code so pivots stay exact when you paste next month’s export.</div>
        <div class="renewal-actions">
          <a href="#scope-intake">Request free scope check</a>
          <a download href="/samples/excel-sales-dashboard-sample.xlsx" data-ops-stage="proof_click" data-ops-context="excel-dashboard:sample_workbook">Download sample workbook (.xlsx)</a>
        </div>
      </aside>
    </section>
    <section class="block">
      <h2>What the $299 build covers</h2>
      <div class="arch-strip">
        <article class="arch-step">
          <h3>What to send after approval</h3>
          <p>Send one redacted XLSX or CSV export with up to 10,000 rows in a single currency. Include a date and revenue (or quantity × unit price).</p>
          <p>Choose up to two ways to group sales, such as region or product. We agree on how to count refunds and returns.</p>
        </article>
        <article class="arch-step">
          <h3>What you get</h3>
          <p>We deliver an editable workbook with filters and refresh instructions within 24 hours of receiving your file and agreed reporting rules.</p>
          <p>Separate sheets show how totals compare with your export and why any rows were excluded.</p>
        </article>
        <article class="arch-step">
          <h3>How we verify it</h3>
          <p>We check every row and independently verify monthly and group totals to the cent.</p>
          <p>Drop next month's rows into the table and refresh—totals update automatically without duplicate counting.</p>
        </article>
      </div>
      <p>We work from one export without accessing your production database. The price excludes live ERP connections, combining files and tax or accounting advice.</p>
      ${renderInvoiceRequest(299, "excel-sales-dashboard")}
    </section>`,
  });
}

const RENEWAL_PATH = "/services/billing-leakage-audit";
const RENEWAL_INTAKE = `<aside class="audit-confirmation" role="status" aria-labelledby="audit-next">
  <h2 id="audit-next">Next step after checkout</h2>
  <p>Email 1–5 redacted signed agreement PDFs, a matching Stripe or Chargebee subscription or invoice CSV and your invoice or reference number to <a href="mailto:nitin@pistacks.com">nitin@pistacks.com</a>. Remove customer names, emails and bank details first. The 48-hour clock starts once intake is complete.</p>
</aside>`;

function renderRenewalService(origin: string, checkoutReturn: boolean, polarCheckoutUrl: string | null = null): string {
  return renderLayout({
    title: "ClearRenewal Revenue-Leakage Audit — $399 | PiStack",
    description: "Compare 1–5 signed B2B contracts with Stripe or Chargebee billing. Get an invoice-level workbook and correction checklist within 48 hours of complete intake.",
    canonicalPath: RENEWAL_PATH,
    currentNav: "home",
    origin,
    mainHtml: `
    ${checkoutReturn ? RENEWAL_INTAKE : ""}
    <section class="hero excel-offer">
      <div>
        <p class="eyebrow-kicker">48-Hour Redacted Contract Audit · $399 Fixed Fee</p>
        <h1>Billing leakage audit</h1>
        <p class="lead">Signed B2B renewals quietly leak revenue when a 5% CPI escalator, extra seat tier, or expired 6-month promo never makes it into Stripe or Chargebee. Send 1–5 redacted PDFs and your invoice CSV for a line-by-line discrepancy ledger.</p>
        ${renderIntake("billing-leakage-audit", polarCheckoutUrl)}
      </div>
      <aside class="sample-proof">
        <div class="sample-proof-kicker"><span>Audit Tear-Sheet · 5-MSA Specimen</span><span class="specimen-stamp">$1,725/mo Unbilled</span></div>
        <h2>Sample audit</h2>
        <p>Four of five signed order forms billed below contracted terms across Stripe subscriptions.</p>
        <dl>
          <dt>Signed Annual Contract Value</dt><dd>$119,700</dd>
          <dt>Actual Annualized Stripe Billing</dt><dd>$99,000</dd>
          <dt>Annualized Leakage Gap</dt><dd>$20,700</dd>
        </dl>
        <div class="voucher-redline-note"><strong>Caught on MSA-03:</strong> Expired launch promo kept deducting <code>$600/mo</code> across 4 closed invoices (<code>$2,400</code> realized shortfall documented separately).</div>
        <div class="renewal-actions">
          <a href="#scope-intake">Request free scope check</a>
          <a download href="/samples/clearrenewal-leakage-audit-sample.xlsx" data-ops-stage="proof_click" data-ops-context="clearrenewal:sample_workbook">Download sample workbook (.xlsx)</a>
        </div>
      </aside>
    </section>
    <section class="block">
      <h2>What the $399 audit covers</h2>
      <div class="arch-strip">
        <article class="arch-step">
          <h3>What to send after approval</h3>
          <p>Send 1–5 signed order forms or master agreements as redacted PDFs and a Stripe or Chargebee subscription or invoice CSV. Use the same anonymous ID in both files.</p>
          <p>Include renewal dates, active seat counts and invoice history for the months you want checked.</p>
        </article>
        <article class="arch-step">
          <h3>What we check</h3>
          <p>We compare the charges in your contract with each invoice to the cent. We check CPI increases, extra seats, expired discounts and missing add-ons.</p>
          <p>We separate documented past shortfalls from the annual estimate at current usage.</p>
        </article>
        <article class="arch-step">
          <h3>What you get</h3>
          <p>We deliver the workbook within 48 hours of receiving the contracts and matching billing records. Each finding links to the contract and billing record. A checklist covers subscription changes, invoice previews and customer notice.</p>
          <p>You decide what to change. We don’t edit subscriptions or guarantee recovery.</p>
        </article>
      </div>
      ${renderInvoiceRequest(399, "billing-leakage-audit")}
    </section>
    <section class="block">
      <h2>How to protect customer data</h2>
      <p>Remove customer names, emails and bank details before emailing any files. Keep pricing, dates and anonymous IDs visible. We work from exported files.</p>
      <p>We delete your files after delivery upon request. The audit excludes legal and accounting advice.</p>
    </section>`,
  });
}

function renderHomePage(origin: string, showAuditInstructions: boolean): string {
  const tabs: Array<{ id: string; label: string; filter: ProductEntry["rail"] | "all" }> = [
    { id: "all", label: `All Live Tools (${PUBLIC_PRODUCTS.length})`, filter: "all" },
    { id: "workbenches", label: "Finance, Deal & AP", filter: "workbenches" },
    { id: "finance", label: "EU & UK Compliance", filter: "finance" },
    { id: "construction", label: "Construction, CRE & Payroll", filter: "construction" },
    { id: "radar", label: "Sales, Territory & Commerce", filter: "radar" },
    { id: "monday", label: "monday.com & Shopify", filter: "monday" },
    { id: "agents", label: "Spreadsheet & AI Readiness", filter: "agents" },
    { id: "atlassian", label: "Atlassian Cloud", filter: "atlassian" },
    { id: "apify", label: "Data Extractors", filter: "apify" },
  ];

  const tabButtons = tabs
    .map(
      (t, idx) =>
        `<button type="button" role="tab" id="tab-${t.id}" data-tab="${t.id}" aria-selected="${idx === 0 ? "true" : "false"}" tabindex="${idx === 0 ? "0" : "-1"}">${esc(t.label)}</button>`
    )
    .join("");

  const singleGridHtml = `<div role="tabpanel" id="panel-catalog" aria-labelledby="tab-all">
    <div class="panel-grid" id="catalog-grid">
      ${PUBLIC_PRODUCTS.map((p) => renderProductCard(p)).join("")}
    </div>
    <p id="catalog-empty" role="status" hidden style="margin-top:1rem;color:var(--ink-secondary);">No tools matched your search. <button type="button" id="catalog-reset" class="btn-secondary">Show all ${PUBLIC_PRODUCTS.length} tools</button></p>
  </div>`;

  const tableRows = PUBLIC_PRODUCTS.map(
    (p) => `<tr>
      <th scope="row"><a href="${esc(p.primaryUrl)}"${homeAttribution(p.slug)}>${esc(p.name)}</a></th>
      <td>${esc(p.railLabel)}</td>
      <td>${esc(p.verifierDetail)}</td>
      <td>${esc(p.pricingSummary)}</td>
    </tr>`
  ).join("");

  const mainHtml = `
    ${showAuditInstructions ? RENEWAL_INTAKE : ""}
    <section class="hero">
      <div class="hub-hero-grid">
        <div>
          <p class="eyebrow-kicker">PiStack Verification Atelier · ${PUBLIC_PRODUCTS.length} Self-Serve Tools</p>
          <h1>Business tools that check messy files before you pay, file, or ship.</h1>
          <p class="lead">Expensive mistakes hide on page 4 of a freight bill, pay application, or customs XML. Drop your real file—or run a 1-click sample—to catch statutory violations and math discrepancies before money leaves your account.</p>
          <div class="hero-links">
            <a class="btn-primary" href="#catalog">Browse all ${PUBLIC_PRODUCTS.length} tools ↓</a>
            <a href="#services">Done-for-you audits &amp; setups</a>
            ${origin === HUB_ORIGIN ? '<a href="https://pistacks.com">B2B Sourcing Network</a>' : ""}
          </div>
        </div>
        <aside class="atelier-specimen" aria-label="Recent discrepancies caught by PiStack tools">
          <div class="specimen-bar"><span>Specimen Catch Ledger</span><span>Pre-Paywall Proof</span></div>
          <ul class="specimen-rows">
            <li class="specimen-row">
              <span class="specimen-title">Ocean Demurrage Voucher #BW-24819</span>
              <span class="specimen-stamp"><span class="specimen-strike">$1,250</span>Void</span>
              <span class="specimen-cite">Issued Day 35 post-discharge · Barred by 46 CFR § 541.7(b)</span>
            </li>
            <li class="specimen-row">
              <span class="specimen-title">AIA G702 Pay App Draw #04</span>
              <span class="specimen-stamp">-$14,800 Hold</span>
              <span class="specimen-cite">Stored HVAC materials double-billed on Line 5 &amp; G703 Col F</span>
            </li>
            <li class="specimen-row">
              <span class="specimen-title">German B2B XRechnung 3.0 XML</span>
              <span class="specimen-stamp ok">EN 16931 Pass</span>
              <span class="specimen-cite">KoSIT 1.6.3 &amp; BT-31 seller VAT checksum cleared</span>
            </li>
          </ul>
        </aside>
      </div>
      <div class="validator-strip" aria-labelledby="validator-strip-heading">
        <div class="validator-strip-head">
          <h2 id="validator-strip-heading">Try a Popular Free Checker in 1 Click</h2>
          <p class="validator-strip-sub">${LIVE_VALIDATORS.length} popular checkers · No signup required</p>
        </div>
        ${renderLiveValidatorGrid("hub")}
      </div>
    </section>

    <section class="block" id="catalog">
      <h2>Find the Right Tool</h2>
      <p class="section-intro">Filter ${PUBLIC_PRODUCTS.length} self-serve tools by job, or search by keyword below.</p>
      <div class="catalog-controls">
        <input type="search" id="catalog-search" class="catalog-search" aria-label="Search PiStack tools" placeholder="Search by job (e.g. roof quote, OSHA, Shopify PO, payroll, e-invoice)…">
        <p class="catalog-count" id="catalog-count" aria-live="polite">Showing ${PUBLIC_PRODUCTS.length} tools</p>
      </div>
      <div class="tablist-scroller" role="tablist" aria-label="Filter PiStack tools by category">
        ${tabButtons}
      </div>
      ${singleGridHtml}
    </section>

    <section class="block" id="services" aria-labelledby="services-heading">
      <h2 id="services-heading">Done-For-You Audits &amp; Setups</h2>
      <p class="section-intro">Prefer us to run the audit or build the workbook for you? Request a free redacted scope by email—you pay only after approving the scope.</p>
      <div class="services">
        <article class="service">
          <h3>Interactive Excel Sales Dashboard</h3>
          <p>Turn one sales export into a refreshable dashboard with monthly totals checked to the cent. Delivered within 24 hours of complete intake.</p>
          <strong>$299 one-time</strong>
          <a class="btn-primary" href="${EXCEL_PATH}">View dashboard and sample</a>
        </article>
        <article class="service">
          <h3>ClearInvoice EU Setup</h3>
          <p>We map your invoice fields, validate the XML with KoSIT 1.6.3 and verify PDF/A-3b compliance with veraPDF.</p>
          <strong>$329 / $649 / $1,089</strong>
          <span>Approximately €299 / €599 / €999</span>
          <a class="btn-primary" href="${INVOICE_SETUP}" data-ops-stage="upgrade_click" data-ops-context="services:clearinvoice">Compare setup options</a>
        </article>
        <article class="service">
          <h3>ClearRenewal Revenue-Leakage Audit</h3>
          <p>We compare 1–5 redacted, signed B2B order forms or MSAs with your Stripe or Chargebee billing CSVs. We document any missed CPI escalators, unbilled seat overages and expired promos still applied.</p>
          <strong>$399 one-time</strong>
          <a class="btn-primary" href="${RENEWAL_PATH}">View audit scope and sample</a>
        </article>
      </div>
    </section>

    <section class="block" id="comparison">
      <details class="matrix-details">
        <summary>Compare all ${PUBLIC_PRODUCTS.length} tools &amp; pricing in one table</summary>
        <div tabindex="0" role="region" aria-labelledby="matrix-caption" class="table-wrapper">
          <table class="matrix">
            <caption id="matrix-caption">PiStack Business Tools — What Each Checks &amp; Pricing</caption>
            <thead>
              <tr>
                <th scope="col">Product</th>
                <th scope="col">Category</th>
                <th scope="col">What It Checks</th>
                <th scope="col">Pricing</th>
              </tr>
            </thead>
            <tbody>
              ${tableRows}
            </tbody>
          </table>
        </div>
      </details>
    </section>

    <script>
      (() => {
        const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
        const cards = Array.from(document.querySelectorAll('#catalog-grid .product-item'));
        const panel = document.getElementById('panel-catalog');
        const searchInput = document.getElementById('catalog-search');
        const countEl = document.getElementById('catalog-count');
        const emptyEl = document.getElementById('catalog-empty');
        const resetBtn = document.getElementById('catalog-reset');
        let activeFilter = 'all';

        function applyFilters() {
          const q = (searchInput?.value || '').trim().toLowerCase();
          let shown = 0;
          for (const card of cards) {
            const railOk = activeFilter === 'all' || card.dataset.rail === activeFilter;
            const queryOk = !q || (card.dataset.search || '').includes(q);
            const visible = railOk && queryOk;
            card.hidden = !visible;
            if (visible) shown++;
          }
          if (countEl) countEl.textContent = 'Showing ' + shown + (shown === 1 ? ' tool' : ' tools');
          if (emptyEl) emptyEl.hidden = shown > 0;
        }

        function selectTab(nextTab, moveFocus) {
          activeFilter = nextTab.dataset.tab || 'all';
          for (const t of tabs) {
            const active = t === nextTab;
            t.setAttribute('aria-selected', active ? 'true' : 'false');
            t.tabIndex = active ? 0 : -1;
          }
          if (panel) panel.setAttribute('aria-labelledby', nextTab.id);
          applyFilters();
          if (moveFocus) {
            nextTab.focus();
            nextTab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          }
        }

        tabs.forEach((tab, idx) => {
          tab.addEventListener('click', () => selectTab(tab, false));
          tab.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
              e.preventDefault();
              const dir = e.key === 'ArrowRight' ? 1 : -1;
              const next = tabs[(idx + dir + tabs.length) % tabs.length];
              selectTab(next, true);
            } else if (e.key === 'Home') {
              e.preventDefault();
              selectTab(tabs[0], true);
            } else if (e.key === 'End') {
              e.preventDefault();
              selectTab(tabs[tabs.length - 1], true);
            }
          });
        });

        searchInput?.addEventListener('input', applyFilters);
        resetBtn?.addEventListener('click', () => {
          if (searchInput) searchInput.value = '';
          selectTab(tabs[0], false);
        });
      })();
    </script>
  `;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: "PiStack",
        url: origin,
        logo: `${origin}/logo.png`,
        email: "hello@pistacks.com",
        description:
          "Self-serve business verification and compliance tools across finance, AP reconciliation, EU compliance, construction, commercial real estate, payroll, monday.com, Shopify, and Atlassian Cloud.",
      },
      {
        "@type": "ItemList",
        name: "PiStack Business Software Directory",
        itemListElement: PUBLIC_PRODUCTS.map((p, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: p.name,
          url: p.primaryUrl,
          description: p.summary,
        })),
      },
    ],
  };

  return renderLayout({
    title: "PiStack — Focused Business Tools for Invoices, Contracts & Compliance",
    description:
      "Try self-serve business tools for invoice matching, EU e-invoicing & battery passports, construction bids & payroll, territory lead radars, monday.com, Shopify, and Atlassian Cloud.",
    canonicalPath: "/",
    currentNav: "home",
    origin,
    jsonLd,
    mainHtml,
  });
}

function renderProductPage(product: ProductEntry, origin: string): string {
  const validator = LIVE_VALIDATORS.find((v) => v.slug === product.slug);
  const validatorBtn = validator && validator.url !== product.primaryUrl
    ? `<a class="btn-primary" href="${esc(validator.url)}" data-ops-stage="real_run" data-ops-context="product-page:validator:${esc(validator.slug)}">${esc(validator.ctaLabel)}</a>`
    : "";
  const upgradeBtn = renderUpgradeLink(product);
  const mcpSection = product.mcpUrl
    ? `<h2>Developer &amp; MCP API Endpoint</h2>
       <p>Connect automated workflows or MCP clients directly to ${esc(product.name)} via <code>${esc(product.mcpUrl)}</code> (see <a href="/mcp">Developers &amp; API</a>).</p>`
    : "";

  const mainHtml = `<div class="prose">
    <p class="breadcrumb"><a href="/">← Back to All PiStack Tools</a> · ${esc(product.railLabel)}</p>
    <div class="product-head">
      <h1>${esc(product.name)}</h1>
      <span class="status-pill">${esc(product.status)}</span>
    </div>
    <p class="lead" style="margin-block: 0.75rem 1rem;">${esc(product.summary)}</p>
    <div class="verifier-box"><strong>What it checks:</strong> ${esc(product.verifierDetail)}</div>
    <div class="product-detail-actions">
      ${product.privatePreview
        ? '<a class="btn-primary" href="/support">Ask about availability</a>'
        : `<a class="btn-primary" href="${esc(product.primaryUrl)}">${esc(product.actionLabel)}</a>`}
      ${validatorBtn}
      ${renderClawHubLink(product)}
      ${upgradeBtn}
    </div>
    <h2>Pricing</h2>
    <p><strong>${esc(product.pricingSummary)}</strong></p>
    ${mcpSection}
  </div>`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: product.name,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    url: product.primaryUrl,
    description: product.summary,
    provider: {
      "@type": "Organization",
      name: "PiStack",
      url: origin,
    },
  };

  return renderLayout({
    title: `${product.name} — Features & Pricing | PiStack`,
    description: `${product.summary} ${product.verifierDetail}`,
    canonicalPath: `/products/${product.slug}`,
    currentNav: "home",
    origin,
    jsonLd,
    mainHtml,
  });
}

function renderMcpPage(origin: string): string {
  const cards = MCP_SERVERS.map(
    (s) => `<article class="product-item">
      <div>
        <div class="product-head">
          <h3>${esc(s.name)}</h3>
          <span class="status-pill">Streamable HTTP · JSON-RPC 2.0</span>
        </div>
        <p class="product-summary">${esc(s.purpose)}</p>
        <div class="verifier-box">Official MCP Registry: <code>${esc(s.registryName)}</code><br>Endpoint: <code>${esc(s.endpoint)}</code><br>Discovery: <a href="${esc(s.discovery)}"><code>${esc(s.discovery)}</code></a></div>
      </div>
    </article>`
  ).join("");

  const mcpConfigJson = JSON.stringify(
    {
      mcpServers: Object.fromEntries(
        MCP_SERVERS.map((s) => [s.id.replace(/-mcp$/, ""), { type: "http", url: s.endpoint }])
      ),
    },
    null,
    2
  );

  const mainHtml = `<div class="prose">
    <h1>Model Context Protocol (MCP) Servers</h1>
    <p>Connect Claude Desktop, Claude Code, Cursor, Windsurf, or custom financial and compliance agents directly to PiStack's ${MCP_SERVERS.length} deterministic verification and compilation engines over stateless Streamable HTTP. Use ClearSheet MCP to compile formula-verified .xlsx workbooks, ClearInvoice to validate e-invoices, or ClearDORA to check DORA registers.</p>
    <div class="panel-grid" style="margin-block: 1.5rem;">${cards}</div>
    <h2>Quick Client Configuration</h2>
    <p>Add any of PiStack's ${MCP_SERVERS.length} Streamable HTTP endpoints to your MCP client configuration to generate verified workbooks, compile DORA registers, validate EN 16931 e-invoices, verify EU Battery Passports (ClearDPP), compile EU CBAM emissions XML, reconcile AP supplier statements, audit domain agent-readiness, verify client tax checksums, or normalize 5,000-row catalogs:</p>
    <pre class="code-block">${esc(mcpConfigJson)}</pre>
    <p>Machine-readable catalog metadata is published at <a href="/.well-known/mcp.json"><code>/.well-known/mcp.json</code></a>.</p>
  </div>`;

  return renderLayout({
    title: "MCP Servers for EU Compliance, Battery Passports & AP Recon — PiStack",
    description:
      `${MCP_SERVERS.length} live Streamable HTTP servers in the Official MCP Registry for Excel workbooks, EU DORA (ClearDORA), e-invoicing, battery passports, CBAM, AP reconciliation, agent readiness, document checks and catalog imports.`,
    canonicalPath: "/mcp",
    currentNav: "mcp",
    origin,
    mainHtml,
  });
}

function renderSecurityPage(origin: string): string {
  const mainHtml = `<div class="prose">
    <h1>Security, Zero-Eval Execution &amp; Data Residency</h1>
    <p>PiStack utilities are engineered for regulated finance, operations, and software delivery workflows where probabilistic LLM hallucinations or arbitrary code execution are unacceptable.</p>
    <h2>1. Zero-Eval Deterministic Execution</h2>
    <p>Plain-English rules in ClearApprove, ClearCast, ClearSync, and ClearScript never compile to JavaScript <code>eval()</code> or <code>new Function()</code>. LLMs emit restricted, schema-validated JSON Abstract Syntax Trees (ASTs) or platform-native expressions that are dry-run verified before saving and interpreted by bounded deterministic evaluators.</p>
    <h2>2. Runs on Atlassian Zero-Egress Architecture</h2>
    <p>All 7 PiStack Atlassian Forge apps declare zero external egress domains, zero remote backends, and zero outbound webhooks. AI query and expression compilers use Atlassian-hosted <code>@forge/llm</code> inside Atlassian's trust boundary, preserving <em>Runs on Atlassian</em> residency eligibility.</p>
    <h2>3. Edge Isolation &amp; Tamper-Evident Ledgers</h2>
    <p>PiStack web and monday.com services execute on Cloudflare Workers with tenant-isolated SQLite Durable Objects, HMAC-SHA256 webhook verification, and chained SHA-256 audit records. Card processing and global VAT/GST collection are handled exclusively by PCI-DSS Level 1 Merchants of Record (Polar.sh / Stripe, Atlassian Marketplace, and monday.com Marketplace).</p>
    <h2>4. Vulnerability Disclosure</h2>
    <p>Report security questions or vulnerability disclosures directly to <a href="mailto:hello@pistacks.com">hello@pistacks.com</a>. We acknowledge security reports within 24 hours.</p>
  </div>`;

  return renderLayout({
    title: "Security, Zero-Eval Architecture & Data Residency — PiStack",
    description:
      "How PiStack enforces zero-eval AST execution, deterministic verification, Runs on Atlassian zero-egress compliance, and Merchant-of-Record PCI isolation.",
    canonicalPath: "/security",
    currentNav: "security",
    origin,
    mainHtml,
  });
}

function renderSupportPage(origin: string): string {
  const mainHtml = `<div class="prose">
    <h1>Support, Billing &amp; Response SLA</h1>
    <p>PiStack provides direct engineering support for all web, MCP, monday.com, Shopify, Atlassian Forge, and Apify utilities — with no tier-1 ticket scripts.</p>
    <h2>Contact Channels</h2>
    <ul>
      <li><strong>Email Support:</strong> <a href="mailto:hello@pistacks.com">hello@pistacks.com</a> (monitored daily; target response within 1 business day for Pro &amp; Marketplace subscribers).</li>
      <li><strong>Include for fastest resolution:</strong> Product name, workspace URL or App ID, and any deterministic verifier error code or dry-run diff output.</li>
    </ul>
    <h2>Self-Serve Subscription Management</h2>
    <ul>
      <li><strong>ClearInvoice EU, ClearRecon, ClearCBAM, ClearDPP, AgentReady, ClearIntake &amp; ClearSync Pro:</strong> Managed via Polar.sh Merchant-of-Record Customer Portal or direct license activation (instant self-serve invoice download, tax ID updates, and 1-click cancellation).</li>
      <li><strong>Atlassian &amp; monday.com Apps:</strong> Managed directly inside your Atlassian Administration or monday.com Workspace Billing settings.</li>
    </ul>
  </div>`;

  return renderLayout({
    title: "Support & Billing SLA — PiStack",
    description: "Direct engineering support, response targets, and self-serve Merchant-of-Record billing management for PiStack products.",
    canonicalPath: "/support",
    currentNav: "support",
    origin,
    mainHtml,
  });
}

function renderPrivacyPage(origin: string): string {
  const mainHtml = `<div class="prose">
    <h1>Privacy Policy</h1>
    <p><strong>Effective Date:</strong> December 16, 2026 · <strong>Publisher:</strong> PiStack, operated by Nitin Sangwan (<a href="mailto:hello@pistacks.com">hello@pistacks.com</a>)</p>
    <h2>Data We Process</h2>
    <p>PiStack processes the business workflow inputs you explicitly submit for compilation, validation, or reconciliation (such as invoice JSON/XML payloads, accounting statement rows, document verification uploads, or plain-English board rules) plus minimal account/entitlement identifiers (workspace ID, billing email, and monthly quota counters).</p>
    <p>When you submit a service request, we email your company, email address, request details, notes and reference ID to Nitin Sangwan so he can respond. Redact sensitive details before sending notes or attachments.</p>
    <h2>What stays in your browser</h2>
    <p>ClearDeal sends original PDFs to OpenAI for extraction with storage disabled. For spreadsheets, ClearLease and ClearDeal mask personal identifiers (PII) in your browser before submission. Check for identifiers that automatic masking may miss.</p>
    <p>For ClearFiduciary, export PDF pages as PNG or JPEG images. Redact sensitive identifiers on each page in your browser and review the images before sending them for extraction. The original PDF stays on your device.</p>
    <p>ClearFiduciary also offers a zero-upload local CSV mode. You can reconcile statements and ledgers in your browser without sending the data to PiStack or an AI provider.</p>
    <h2>Optional AI extraction and co-pilot features</h2>
    <p>When you use these features, the workbench sends relevant document pages, text or questions to the provider that handles the task. For scanned documents, we use the paid OpenAI Vision API (<code>gpt-5.4-mini</code>) with response storage turned off. OpenAI may still retain limited logs for abuse monitoring. Some workbenches use Cloudflare Workers AI for extraction or co-pilot assistance.</p>
    <p>Neither OpenAI nor Cloudflare uses these inputs or outputs to train models.</p>
    <h2>No Training on Customer Data</h2>
    <p>Customer documents, invoices, financial ledgers, and board items are never sold, shared with advertisers, or used to train foundation models. Atlassian Forge apps execute strictly inside Atlassian's cloud infrastructure with zero external egress.</p>
    <h2>Data Retention &amp; Deletion</h2>
    <p>Stateless validation and compilation endpoints process payloads in memory without storing raw financial documents. Workspace configuration, learned vendor tolerances, and audit ledgers can be exported or permanently deleted on request via <a href="mailto:hello@pistacks.com">hello@pistacks.com</a>.</p>
  </div>`;

  return renderLayout({
    title: "Privacy Policy — PiStack",
    description: "Privacy Policy, data minimization, and zero-training commitments across all PiStack B2B workflow applications.",
    canonicalPath: "/privacy",
    currentNav: "legal",
    origin,
    mainHtml,
  });
}

function renderTermsPage(origin: string): string {
  const mainHtml = `<div class="prose">
    <h1>Terms of Service</h1>
    <p><strong>Effective Date:</strong> December 16, 2026 · <strong>Publisher:</strong> PiStack, operated by Nitin Sangwan (<a href="mailto:hello@pistacks.com">hello@pistacks.com</a>)</p>
    <h2>1. License &amp; Permitted Use</h2>
    <p>PiStack grants subscribing organizations and free-tier evaluators a non-exclusive, revocable license to access our web applications, MCP endpoints, and marketplace integrations for lawful B2B operational workflows.</p>
    <h2>2. Deterministic Previews &amp; Customer Responsibility</h2>
    <p>While PiStack utilities run deterministic syntax, checksum, and mathematical verifiers before emitting outputs, customers remain responsible for reviewing Before/After dry-run previews and ensuring tax, regulatory, and accounting filings match their jurisdiction's legal requirements.</p>
    <h2>3. Subscriptions, Renewals &amp; Refunds</h2>
    <p>Paid subscriptions and one-time B2B setup or audit invoices are processed through our authorized payment partners (Polar.sh, Wise Business, Razorpay, Atlassian Marketplace, or monday.com Marketplace) and subscriptions may be canceled at any time prior to the next renewal cycle. Contact <a href="mailto:hello@pistacks.com">hello@pistacks.com</a> within 14 days of an initial charge if a utility or deliverable fails to perform as documented; approved refunds are processed back to the original payment method within 5–7 business days.</p>
    <h2>4. Lifetime Licenses (100% Deterministic Products Only)</h2>
    <p>Where PiStack offers a one-time "Lifetime" or perpetual license ("LTD"), that license applies strictly to 100% deterministic software products with no bundled cloud AI inference or paid third-party data feeds:</p>
    <ul>
      <li><strong>Product lifetime, not company lifetime:</strong> "Lifetime" means the active commercial operating lifetime of the licensed product version, with a minimum hosted-availability commitment of 12 months from the purchase date. It is not a personal or perpetual corporate guarantee if the product or business winds down.</li>
      <li><strong>Version &amp; update scope:</strong> A one-time LTD covers perpetual use of the purchased major version (<code>v1.x</code>) and 12 months of bug fixes and compatibility updates. Future major rewrites, new paid modules, or optional hosted AI add-ons are excluded unless separately purchased.</li>
      <li><strong>Sunset &amp; offline fallback:</strong> If PiStack discontinues or sunsets an LTD product, we will provide at least 30 days' advance notice to registered buyers and deliver a license-free offline or self-hostable final build of the purchased deterministic version (or, if discontinued within 12 months of purchase, a pro-rated refund for the unused portion of that 12-month period). Delivery of that final build or pro-rated refund satisfies PiStack's full lifetime obligation.</li>
      <li><strong>No bundled variable costs:</strong> LTD licenses exclude hosted LLM/vision tokens, metered third-party APIs, and abusive automated scraping; fair-use rate limits apply to hosted endpoints.</li>
    </ul>
    <h2>5. AI-Metered &amp; Public-Data Usage Caps</h2>
    <p>Products incorporating built-in LLM/vision processing or recurring public-registry data synchronization are offered only on per-job, prepaid credit-pack, or capped recurring plans (never as unlimited lifetime deals). Each plan specifies explicit job counts, document/page limits, or per-job token caps; usage beyond plan caps pauses cleanly until renewal or purchase of a top-up credit pack.</p>
  </div>`;

  return renderLayout({
    title: "Terms of Service — PiStack",
    description: "Terms of Service governing PiStack B2B web utilities, MCP APIs, and marketplace applications.",
    canonicalPath: "/terms",
    currentNav: "legal",
    origin,
    mainHtml,
  });
}



function renderHubServerCard(origin: string, supportEmail: string) {
  return {
    serverInfo: {
      name: "pistack-hub",
      title: "PiStack — Official MCP Server Directory & Deterministic B2B Workflow Hub",
      version: "1.0.0",
      description: `Canonical directory of ${DISCOVERY_MCP_SERVERS.length} live PiStack Streamable HTTP MCP servers for deterministic finance, tax, e-invoicing, construction, real estate, ecommerce, and EU/US regulatory verification.`,
      websiteUrl: origin,
    },
    directory: true,
    publisher: {
      name: "PiStack",
      url: origin,
      support_email: supportEmail,
      logo: `${origin}/logo.png`,
    },
    discovery: {
      serverCard: `${origin}/.well-known/mcp/server-card.json`,
      mcpManifest: `${origin}/.well-known/mcp.json`,
      llmsTxt: `${origin}/llms.txt`,
    },
    authentication: {
      type: "none",
      documentation: `${origin}/llms.txt`,
    },
    serverCount: DISCOVERY_MCP_SERVERS.length,
    servers: DISCOVERY_MCP_SERVERS,
  };
}

function renderLlmsTxt(origin: string): string {
  const activeProducts = PRODUCTS;
  const lines = [
    "# PiStack — B2B AI-Compiled, Deterministically Verified Workflow Suite",
    "",
    "> PiStack publishes self-serve B2B workflow utilities where LLMs compile messy documents, spreadsheets, or plain-English rules into typed schemas and zero-eval ASTs, and deterministic verifiers prove correctness before execution.",
    "",
    `Canonical Hub: ${origin}/`,
    `MCP Registry JSON: ${origin}/.well-known/mcp.json`,
    `MCP Server Card: ${origin}/.well-known/mcp/server-card.json`,
    "Support: mailto:hello@pistacks.com",
    "",
    "## Done-For-You Implementations & Audits",
    "One-time fees. Setup and audits within 48 hours of receiving files. No calls required.",
    `- [Interactive Excel Sales Dashboard](${origin}${EXCEL_PATH}) — $299. One export, verified totals and an editable workbook within 24 hours of complete intake.`,
    `- [ClearInvoice EU Setup](${INVOICE_SETUP}) — $329 / $649 / $1,089 (approx. €299 / €599 / €999). Invoice mapping, KoSIT 1.6.3 validation and veraPDF PDF/A-3b verification.`,
    `- [ClearRenewal Revenue-Leakage Audit](${origin}${RENEWAL_PATH}) — $399. Compare 1–5 redacted signed B2B order forms or MSAs with Stripe or Chargebee billing CSVs for missed CPI escalators, seat overages and expired promos.`,
    "",
    `## Live Streamable HTTP MCP Servers (${DISCOVERY_MCP_SERVERS.length})`,
    ...DISCOVERY_MCP_SERVERS.map((s) => {
      const meta = [
        ...(s.registryName ? [`Official MCP Registry: ${s.registryName}`] : []),
        `Server Card: ${s.serverCard}`,
        ...(s.tools && s.tools.length > 0 ? [`Tools: ${s.tools.join(", ")}`] : []),
      ].join(" · ");
      return `- [${s.name}](${s.endpoint}) (${meta}): ${s.purpose}`;
    }),
    "",
    `## Free 1-Click Live Validators (${LIVE_VALIDATORS.length})`,
    ...LIVE_VALIDATORS.map((v) => `- [${v.product} — ${v.title}](${v.url}) (${v.badge}): ${v.description}`),
    "",
    `## Product Directory (${activeProducts.length})`,
    ...activeProducts.map(
      (p) => `- [${p.name}](${p.primaryUrl}) (${p.railLabel} · ${p.status} · ${p.pricingSummary} · Profile: ${origin}/products/${p.slug}): ${p.summary} Verifier: ${p.verifierDetail}`
    ),
    "",
  ];
  return lines.join("\n");
}

function renderSitemapXml(origin: string): string {
  const paths = [
    "/",
    "/mcp",
    "/security",
    "/support",
    "/privacy",
    "/terms",
    "/llms.txt",
    EXCEL_PATH,
    RENEWAL_PATH,
    ...PRODUCTS.map((p) => `/products/${p.slug}`),
  ];
  const urls = paths
    .map(
      (path) => `  <url>
    <loc>${esc(origin + path)}</loc>
    <lastmod>2026-12-15</lastmod>
    <changefreq>weekly</changefreq>
  </url>`
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`;
}

function renderAtlassianHostPage(spec: AtlassianSiteSpec, pathname: string): Response | null {
  const hostOrigin = `https://${spec.host}`;
  if (pathname === "/robots.txt") {
    return textResponse(`User-agent: *\nAllow: /\nSitemap: ${hostOrigin}/sitemap.xml\n`);
  }
  if (pathname === "/sitemap.xml") {
    const paths = ["/", "/security", "/support", "/privacy", "/terms", "/eula"];
    const urls = paths
      .map((p) => `  <url><loc>${esc(hostOrigin + p)}</loc><lastmod>2026-12-13</lastmod></url>`)
      .join("\n");
    return textResponse(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`,
      "application/xml; charset=utf-8"
    );
  }
  if (pathname === "/privacy") {
    return htmlResponse(renderPrivacyPage(hostOrigin));
  }
  if (pathname === "/terms" || pathname === "/eula") {
    return htmlResponse(renderTermsPage(hostOrigin));
  }
  if (pathname === "/security") {
    return htmlResponse(renderSecurityPage(hostOrigin));
  }
  if (pathname === "/support") {
    return htmlResponse(renderSupportPage(hostOrigin));
  }
  if (pathname !== "/" && pathname !== "/docs" && pathname !== "/pricing") {
    return null;
  }

  const wfHtml = spec.workflows
    .map(
      (w) => `<div class="arch-step">
      <h2>${esc(w.title)}</h2>
      <p>${esc(w.detail)}</p>
    </div>`
    )
    .join("");

  const modulesHtml = spec.modules.map((m) => `<li>${esc(m)}</li>`).join("");
  const scopesHtml = spec.scopes.map((s) => `<li><code>${esc(s)}</code></li>`).join("");

  const mainHtml = `
    <section class="hero">
      <h1>${esc(spec.name)}</h1>
      <p>${esc(ATLASSIAN_PARTNER_STATUS)}</p>
      <p class="lead">${esc(spec.headline)} ${esc(spec.summary)}</p>
      <div class="arch-strip">${wfHtml}</div>
    </section>
    <section class="block">
      <h2>Included ${esc(spec.product)} Modules</h2>
      <div class="prose" style="padding-block: 0.5rem 0;">
        <ul>${modulesHtml}</ul>
        <h2>Runs on Atlassian Zero-Egress Guarantee &amp; Forge Scopes</h2>
        <p>${esc(spec.name)} executes 100% inside Atlassian Forge with zero external egress domains, zero third-party servers, and zero customer data leaving your Atlassian Cloud site. Declared Forge scopes:</p>
        <ul>${scopesHtml}</ul>
        <h2>Atlassian Marketplace Progressive Pricing</h2>
        <p>Billed natively through Atlassian Marketplace (monthly or annual):</p>
        <ul>
          <li><strong>1 – 10 users:</strong> $0 / month (Free forever for small teams)</li>
          <li><strong>11 – 100 users:</strong> $0.50 / user / month</li>
          <li><strong>101 – 250 users:</strong> $0.35 / user / month</li>
          <li><strong>251 – 1,000 users:</strong> $0.20 / user / month</li>
          <li><strong>1,001 – 2,500 users:</strong> $0.08 / user / month</li>
          <li><strong>2,501+ users:</strong> $0.02 / user / month</li>
        </ul>
        <p>Need assistance or an enterprise security questionnaire? Contact <a href="mailto:hello@pistacks.com">hello@pistacks.com</a>.</p>
      </div>
    </section>
    <section class="block" id="more-pistack-tools" aria-labelledby="more-pistack-tools-heading">
      <h2 id="more-pistack-tools-heading">More tools by PiStack</h2>
      <p class="section-intro">Try one of ${LIVE_VALIDATORS.length} free live validators, or browse all <a href="${HUB_ORIGIN}/">${PRODUCTS.length} PiStack utilities</a> and <a href="${HUB_ORIGIN}/mcp">${MCP_SERVERS.length} servers in the Official MCP Registry</a>.</p>
      ${renderLiveValidatorGrid("atlassian-docs")}
    </section>
  `;

  return htmlResponse(
    renderLayout({
      title: `${spec.name} — Runs on Atlassian Documentation & Pricing | PiStack`,
      description: spec.summary,
      canonicalPath: pathname === "/" ? "/" : pathname,
      currentNav: "home",
      origin: hostOrigin,
      mainHtml,
    })
  );
}

const REDIRECT_HOSTS = new Map([
  ["www.pistacks.com", "pistacks.com"],
  ["pistack.preps.in", "hub.pistacks.com"],
  ["www.hub.pistacks.com", "hub.pistacks.com"],
  ["clearmark.preps.in", "clearmark.pistacks.com"],
  ["cleartest.preps.in", "cleartest.pistacks.com"],
  ["clearbudget.preps.in", "clearbudget.pistacks.com"],
  ["clearlabels.preps.in", "clearlabels.pistacks.com"],
]);

const APEX_HOSTS = new Set(["pistacks.com", "localhost", "127.0.0.1"]);
const SHARED_PATHS = new Set([
  intakePath, configPath, "/favicon.png", "/logo.png", "/security", "/support", "/privacy", "/terms",
]);
const MOVED_PATHS = new Set([
  "/.well-known/mcp.json", "/mcp.json", "/api/catalog", "/catalog.json", "/llms.txt",
]);

const GATEWAY_HEADERS = [
  "Accept", "Accept-Encoding", "Accept-Language", "Authorization", "Origin",
  "Content-Type", "Content-Length", "Content-Encoding", "User-Agent", "Referer",
  "If-None-Match", "If-Modified-Since", "If-Match", "If-Range", "Range", "Cache-Control",
  "Access-Control-Request-Headers", "Access-Control-Request-Method", "Sec-Fetch-Site",
  "MCP-Protocol-Version", "Mcp-Session-Id", "Last-Event-ID", "Idempotency-Key",
];

async function forwardToGateway(request: Request, url: URL, gateway?: Fetcher): Promise<Response> {
  if (!gateway) {
    return new Response("Service Unavailable", { status: 503, headers: { "Cache-Control": "no-store" } });
  }

  const headers = new Headers({ Host: "pistacks.com" });
  for (const name of GATEWAY_HEADERS) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  const forwarded = new Request(APEX_ORIGIN + url.pathname + url.search, {
    method: request.method, headers, body: request.body, redirect: "manual",
  });
  const response = await gateway.fetch(forwarded);
  if (!response.headers.has("Set-Cookie")) return response;

  // Keep host-only sessions and handle each cookie separately (Expires can contain commas).
  const filtered = new Response(response.body, response);
  filtered.headers.delete("Set-Cookie");
  for (const cookie of response.headers.getSetCookie()) {
    if (!/;\s*domain\s*=/i.test(cookie)) filtered.headers.append("Set-Cookie", cookie);
  }
  return filtered;
}

export default {
  async fetch(request: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    try {
      const hostname = url.hostname.replace(/\.+$/, "");
      const targetHost = REDIRECT_HOSTS.get(hostname);
      if (targetHost) {
        return Response.redirect(`https://${targetHost}${url.pathname}${url.search}`, 301);
      }

      const isHub = hostname === "hub.pistacks.com";
      const isApex = APEX_HOSTS.has(hostname);
      if (!isHub && !isApex) {
        if (!Object.hasOwn(ATLASSIAN_HOST_SITES, hostname)) {
          return new Response("Misdirected Request", { status: 421 });
        }
        const hostRes = renderAtlassianHostPage(ATLASSIAN_HOST_SITES[hostname], url.pathname);
        if (hostRes) {
          return hostRes;
        }
      }
      const hubOrigin = env.HUB_ORIGIN || HUB_ORIGIN;
      const origin = isHub ? hubOrigin : env.SITE_ORIGIN || APEX_ORIGIN;
      const indexNowKey = env.INDEXNOW_KEY || "7f4e9a2c1b8d4e6f9a0c3b5d7e1f2a4c";

      const shared = SHARED_PATHS.has(url.pathname) || url.pathname.startsWith("/services/") ||
        url.pathname.startsWith("/samples/") || url.pathname === `/${indexNowKey}.txt`;
      if (isApex && !shared) {
        if (url.pathname === "/" && (url.searchParams.has("audit_paid") || url.searchParams.get("source") === "polar")) {
          return new Response(null, {
            status: 302,
            headers: { Location: hubOrigin + "/" + url.search, "Cache-Control": "no-store" },
          });
        }
        if (url.pathname.startsWith("/products/") || MOVED_PATHS.has(url.pathname)) {
          return Response.redirect(hubOrigin + url.pathname + url.search, 301);
        }
        return await forwardToGateway(request, url, env.CELLGRID_GATEWAY);
      }

      if (url.pathname === intakePath) {
        const response = await serviceIntake(request, env, ctx);
        response.headers.set("Cache-Control", "no-store");
        for (const [name, value] of Object.entries(SECURITY_HEADERS)) response.headers.set(name, value);
        return response;
      }

      if (url.pathname === configPath) {
        const response = serviceConfig(request, env);
        for (const [name, value] of Object.entries(SECURITY_HEADERS)) response.headers.set(name, value);
        return response;
      }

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

      if (url.pathname === "/" || url.pathname === "/index.html") {
        const auditReturn = url.searchParams.get("audit_paid") === "clearrenewal";
        const response = htmlResponse(renderHomePage(origin, auditReturn));
        if (auditReturn) response.headers.set("Cache-Control", "no-store");
        return response;
      }
      const auditAlias = url.pathname === "/services/clearrenewal-audit";
      if (auditAlias && !isHub && !isApex) {
        return Response.redirect(new URL(RENEWAL_PATH + url.search, url).href, 301);
      }
      if (url.pathname === EXCEL_PATH || url.pathname === RENEWAL_PATH || auditAlias) {
        const isExcel = url.pathname === EXCEL_PATH;
        const checkoutConfig = getServiceCheckoutConfig(env);
        const polarUrl = isExcel ? checkoutConfig.polarDashboardCheckoutUrl : checkoutConfig.polarAuditCheckoutUrl;
        const renderService = isExcel ? renderExcelService : renderRenewalService;
        const checkoutReturn = url.searchParams.get("checkout") === "success";
        const response = htmlResponse(renderService(origin, checkoutReturn, polarUrl));
        if (checkoutReturn) response.headers.set("Cache-Control", "no-store");
        return response;
      }
      if (url.pathname.startsWith("/products/")) {
        const slug = url.pathname.slice("/products/".length).replace(/\/+$/, "");
        const canonicalSlug = isHub && slug === "clearmark" ? "clearmark-confluence" : slug;
        const product = PRODUCTS.find((p) => p.slug === canonicalSlug);
        if (product) {
          return htmlResponse(renderProductPage(product, origin));
        }
      }
      if (url.pathname === "/mcp") {
        return htmlResponse(renderMcpPage(origin));
      }
      if (url.pathname === "/.well-known/mcp/server-card.json") {
        if (request.method !== "GET" && request.method !== "HEAD") {
          return methodNotAllowedResponse();
        }
        return jsonResponse(
          renderHubServerCard(origin, env.SUPPORT_EMAIL || "hello@pistacks.com"),
          200,
          request.method === "HEAD"
        );
      }
      if (url.pathname === "/.well-known/mcp.json" || url.pathname === "/mcp.json") {
        if (request.method !== "GET" && request.method !== "HEAD") {
          return methodNotAllowedResponse();
        }
        return jsonResponse(
          {
            publisher: {
              name: "PiStack",
              url: origin,
              support_email: env.SUPPORT_EMAIL || "hello@pistacks.com",
              logo: `${origin}/logo.png`,
            },
            serverCard: `${origin}/.well-known/mcp/server-card.json`,
            servers: DISCOVERY_MCP_SERVERS,
          },
          200,
          request.method === "HEAD"
        );
      }
      if (url.pathname === "/security") {
        return htmlResponse(renderSecurityPage(origin));
      }
      if (url.pathname === "/support") {
        return htmlResponse(renderSupportPage(origin));
      }
      if (url.pathname === "/privacy") {
        return htmlResponse(renderPrivacyPage(origin));
      }
      if (url.pathname === "/terms") {
        return htmlResponse(renderTermsPage(origin));
      }
      if (url.pathname === "/llms.txt") {
        if (request.method !== "GET" && request.method !== "HEAD") {
          return methodNotAllowedResponse();
        }
        return textResponse(renderLlmsTxt(origin), "text/plain; charset=utf-8", 200, request.method === "HEAD", {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
        });
      }
      if (url.pathname === "/robots.txt") {
        return textResponse(`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
      }
      if (url.pathname === "/sitemap.xml") {
        return textResponse(renderSitemapXml(origin), "application/xml; charset=utf-8");
      }
      if (url.pathname === `/${indexNowKey}.txt`) {
        return textResponse(indexNowKey);
      }
      if (url.pathname === "/api/catalog" || url.pathname === "/catalog.json") {
        return jsonResponse({ count: PRODUCTS.length, products: PRODUCTS, mcp_servers: MCP_SERVERS });
      }
      if (url.pathname === "/health") {
        return jsonResponse({ ok: true, service: "pistack-site", products: PRODUCTS.length });
      }

      // Delegate static assets (/logo.png, /favicon.png) if ASSETS binding is present
      if (env.ASSETS) {
        const assetRes = await env.ASSETS.fetch(request);
        if (assetRes.status !== 404) {
          return assetRes;
        }
      }

      return htmlResponse(
        renderLayout({
          title: "Page Not Found — PiStack",
          description: "The requested page does not exist on pistacks.com.",
          canonicalPath: url.pathname,
          currentNav: "home",
          origin,
          mainHtml: `<div class="prose"><h1>Page not found</h1><p>Return to the <a href="/">PiStack Workflow Suite catalog</a> or inspect our <a href="/mcp">MCP servers</a>.</p></div>`,
        }),
        404
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      emitOps(ctx, request, {
        app: OPS_APP,
        kind: "error",
        route: url.pathname,
        errorName: err instanceof Error ? err.name : "Error",
        message: sanitizeOpsMessage(msg || "Unexpected site error"),
        stack: err instanceof Error ? err.stack : undefined,
      });
      if ((request.headers.get("accept") || "").includes("application/json") || url.pathname.startsWith("/api/")) {
        return jsonResponse({ ok: false, error: "INTERNAL_SERVER_ERROR", message: "Unexpected error rendering request." }, 500);
      }
      return htmlResponse(
        `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Temporary Server Error — PiStack</title></head><body><main style="font-family:sans-serif;max-width:42rem;margin:3rem auto;padding:0 1rem;"><h1>Temporary server error</h1><p>PiStack operations telemetry recorded this fault automatically. Please retry or return to <a href="/">pistacks.com</a>.</p></main></body></html>`,
        500
      );
    }
  },
} satisfies ExportedHandler<Env>;
