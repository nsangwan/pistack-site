export interface ProductEntry {
  readonly slug: string;
  readonly name: string;
  readonly rail: "finance" | "monday" | "atlassian" | "apify";
  readonly railLabel: string;
  readonly status: string;
  readonly primaryUrl: string;
  readonly actionLabel: string;
  readonly checkoutUrl?: string;
  readonly mcpUrl?: string;
  readonly pricingSummary: string;
  readonly summary: string;
  readonly verifierDetail: string;
}

export const PRODUCTS: readonly ProductEntry[] = [
  {
    slug: "clearinvoice-eu",
    name: "ClearInvoice EU",
    rail: "finance",
    railLabel: "EU Compliance & Finance",
    status: "Live · Web + MCP API",
    primaryUrl: "https://clearinvoice.preps.in",
    actionLabel: "Open E-Invoice Compiler & Validator",
    checkoutUrl: "https://buy.polar.sh/polar_cl_niR49dFI5doEPhvP5dOo5JbJXBKqedBNQUBjt2HMhqL",
    mcpUrl: "https://clearinvoice.preps.in/mcp",
    pricingSummary: "Free 5/mo · Pro $49/mo",
    summary:
      "Maps messy Stripe, Shopify, and custom JSON invoices into EN 16931 fields, then emits compliant Peppol BIS 3.0 UBL 2.1 XML, German XRechnung 3.0 CII XML, and French Factur-X Hybrid PDF/A-3.",
    verifierDetail:
      "41-rule deterministic verifier checks Mod-97 IBANs, VAT prefixes, penny-exact tax totals (BR-CO-*), and German Leitweg-ID buyer references (BR-DE-*) before generating files.",
  },
  {
    slug: "clearrecon",
    name: "ClearRecon",
    rail: "finance",
    railLabel: "EU Compliance & Finance",
    status: "Live · Web + Sheets + MCP",
    primaryUrl: "https://clearrecon.preps.in",
    actionLabel: "Open 5-Pass AP Reconciler",
    checkoutUrl: "https://buy.polar.sh/polar_cl_0eh5MwZZx9fTGsSoGMgkKQVzDTNADz4HV7czv0lcTgz",
    mcpUrl: "https://clearrecon.preps.in/mcp",
    pricingSummary: "Free 3/mo · Pro $49/mo",
    summary:
      "Extracts unstructured supplier statements and reconciles them penny-for-penny against Tally Prime (Cr/Dr), Xero, QuickBooks Online, Zoho Books, and Google Sheets ledgers.",
    verifierDetail:
      "5-pass integer-cent matching engine catches exact matches, normalized references, FX/date-window tolerances, split-payment subsets, and missing invoices with shareable vendor dispute packets.",
  },
  {
    slug: "clearapprove-monday",
    name: "ClearApprove for monday.com",
    rail: "monday",
    railLabel: "monday.com & Shopify",
    status: "Live · monday.com App",
    primaryUrl: "https://clearapprove.preps.in",
    actionLabel: "Inspect Approval Studio & Rule Compiler",
    pricingSummary: "Free <=3 seats · $19-$79/mo",
    summary:
      "Adds inline PDF/image inspection, multi-stage sequential or parallel sign-offs, and plain-English approval routing inside monday.com items and boards.",
    verifierDetail:
      "Compiles plain-English routing rules into zero-eval deterministic ASTs with a 5-item dry-run proof table, cross-checks invoice/SOW totals against Budget columns, and records a SHA-256 audit chain.",
  },
  {
    slug: "clearintake",
    name: "ClearIntake",
    rail: "monday",
    railLabel: "monday.com & Shopify",
    status: "Live · Web + monday.com",
    primaryUrl: "https://clearintake.preps.in",
    actionLabel: "Open Client Document Verification Studio",
    checkoutUrl: "https://buy.polar.sh/polar_cl_mJ5YtqOeCwqaTJnhyWhUU8ytjw4eSZmUc1Yil2IARYc",
    pricingSummary: "Free 5 portals · Pro $49/mo",
    summary:
      "Generates HMAC-signed, zero-login client upload portals (/p/:token) that validate tax, identity, and banking documents at the exact moment an external client drops a file.",
    verifierDetail:
      "Deterministic checksum verifiers validate Indian Mod-36 GSTIN, PAN structure, US EIN, EU VAT, Mod-97 IBAN, and contiguous multi-month bank statement date ranges before submission.",
  },
  {
    slug: "clearcast-monday",
    name: "ClearCast for monday.com",
    rail: "monday",
    railLabel: "monday.com & Shopify",
    status: "Live · monday.com App",
    primaryUrl: "https://clearcast.preps.in",
    actionLabel: "Inspect Cross-Board Formula Compiler",
    pricingSummary: "Free <=3 seats · $19-$79/mo",
    summary:
      "Translates plain-English cross-board and subitem rollup formulas into real monday.com columns that native Automations, Dashboards, and API integrations can read.",
    verifierDetail:
      "Dry-runs compiled zero-eval AST formulas against 10 live board items in a Before/After diff table, then executes recurring monday webhooks in <5ms at $0 recurring AI token cost.",
  },
  {
    slug: "clearsync",
    name: "ClearSync",
    rail: "monday",
    railLabel: "monday.com & Shopify",
    status: "Live · Web + Shopify + monday",
    primaryUrl: "https://clearsync.preps.in",
    actionLabel: "Open 5,000-Row Catalog & Board Normalizer",
    checkoutUrl: "https://buy.polar.sh/polar_cl_2PccnLS0X1AW8d6YNxXfngaRg2EQoUz1FCln132JtFh",
    pricingSummary: "Free 250 rows · Pro $39/mo",
    summary:
      "Compiles drifted supplier CSV/spreadsheet headers from 25 sample rows into reusable SKU-deduplicated upsert pipelines for Shopify productSet JSONL/CSV and monday.com boards.",
    verifierDetail:
      "Executes 5,000-row type validation, currency/unit normalization, tiered markup math, and protected-column overwrite guards deterministically in <50ms.",
  },
  {
    slug: "clearexport-jira",
    name: "ClearExport for Jira",
    rail: "atlassian",
    railLabel: "Atlassian Forge (Runs on Atlassian)",
    status: "Marketplace Review · ECOHELP-196377",
    primaryUrl: "https://clearexport.preps.in",
    actionLabel: "Read Jira Export Documentation",
    pricingSummary: "Free <=10u · $0.50-$0.02/u",
    summary:
      "Exports Jira Cloud issues, changelogs, sprint history, and SLA metrics into clean audit-ready CSV/XLSX reports with zero external data egress.",
    verifierDetail:
      "Runs 100% inside Atlassian Forge with strict JQL parse verification (/rest/api/3/jql/parse?validation=strict) and zero external network permissions.",
  },
  {
    slug: "clearsearch-confluence",
    name: "ClearSearch for Confluence",
    rail: "atlassian",
    railLabel: "Atlassian Forge (Runs on Atlassian)",
    status: "v3.0.0 Built · @forge/llm Verified",
    primaryUrl: "https://clearsearch.preps.in",
    actionLabel: "Read Confluence CQL Search Docs",
    pricingSummary: "Free <=10u · $0.50-$0.02/u",
    summary:
      "Translates plain-English Confluence questions into verified CQL filters across spaces, labels, contributors, and stale documentation trees.",
    verifierDetail:
      "Uses Atlassian-hosted @forge/llm (Runs on Atlassian zero-egress eligible) paired with live /wiki/rest/api/search dry-run validation and per-tenant KVS token caps.",
  },
  {
    slug: "clearscript-jira",
    name: "ClearScript for Jira",
    rail: "atlassian",
    railLabel: "Atlassian Forge (Runs on Atlassian)",
    status: "Built · @forge/llm Verified",
    primaryUrl: "https://clearscript.preps.in",
    actionLabel: "Read Jira Expression Compiler Docs",
    pricingSummary: "Free <=10u · $0.50-$0.02/u",
    summary:
      "Compiles plain-English Jira workflow validators, conditions, and calculated fields into native Jira Expressions without maintaining Groovy scripts.",
    verifierDetail:
      "Dry-runs @forge/llm compiled expressions against Jira's /rest/api/3/expression/eval endpoint on real issue keys and self-repairs syntax or field errors before activation.",
  },
  {
    slug: "clearmark-confluence",
    name: "ClearMark, ClearTest, ClearBudget & ClearLabels",
    rail: "atlassian",
    railLabel: "Atlassian Forge (Runs on Atlassian)",
    status: "4 Apps Built & Test-Verified",
    primaryUrl: "https://pistack.preps.in/security",
    actionLabel: "Inspect Zero-Egress Forge Architecture",
    pricingSummary: "Free <=10u · $0.50-$0.02/u",
    summary:
      "Four zero-egress Forge workflow utilities covering Confluence Markdown round-tripping (ClearMark), Jira lightweight test checklists (ClearTest), issue cost rollups (ClearBudget), and bulk governance labels (ClearLabels).",
    verifierDetail:
      "Every app ships with zero external fetch domains, zero remotes, deterministic unit test suites, and Runs on Atlassian data-residency compliance.",
  },
  {
    slug: "apify-ats-jobs",
    name: "ATS Jobs Extractor",
    rail: "apify",
    railLabel: "Apify 256 MB Data Pipelines",
    status: "Published · Apify Store",
    primaryUrl: "https://apify.com/pistack/ats-jobs-extractor",
    actionLabel: "Run ATS Jobs Extractor on Apify",
    pricingSummary: "Pay-Per-Event · 256 MB",
    summary:
      "Extracts structured job postings, compensation bands, locations, and department taxonomies directly from Greenhouse, Lever, Ashby, and Workable JSON endpoints.",
    verifierDetail:
      "Pure-HTTP 256 MB container (~42 MiB peak RAM) with deterministic schema normalization and strict eventChargeLimitReached budget enforcement.",
  },
  {
    slug: "apify-company-enricher",
    name: "Company Contact & Tech Stack Enricher",
    rail: "apify",
    railLabel: "Apify 256 MB Data Pipelines",
    status: "Published · Apify Store",
    primaryUrl: "https://apify.com/pistack/company-contact-tech-enricher",
    actionLabel: "Run Company Enricher on Apify",
    pricingSummary: "Pay-Per-Event · 256 MB",
    summary:
      "Extracts verified public business contact channels, social profiles, DNS/TLS fingerprints, and detected frontend/analytics tech stacks from company domains.",
    verifierDetail:
      "Runs at 256 MB default memory with 119 deterministic unit tests and zero headless browser overhead.",
  },
  {
    slug: "apify-shopify-catalog",
    name: "Shopify Store Catalog & Pricing Scraper",
    rail: "apify",
    railLabel: "Apify 256 MB Data Pipelines",
    status: "Published · Apify Store",
    primaryUrl: "https://apify.com/pistack/shopify-catalog-scraper",
    actionLabel: "Run Shopify Catalog Scraper on Apify",
    pricingSummary: "Pay-Per-Event · 256 MB",
    summary:
      "Streams normalized product variants, SKUs, compare-at pricing, availability, and image metadata from public Shopify storefronts into clean JSON/CSV datasets.",
    verifierDetail:
      "Verified 256 MB default container execution with deterministic variant price normalization and pagination deduplication.",
  },
  {
    slug: "apify-website-markdown",
    name: "Website to Clean LLM Markdown Crawler",
    rail: "apify",
    railLabel: "Apify 256 MB Data Pipelines",
    status: "Published · Apify Store",
    primaryUrl: "https://apify.com/pistack/website-markdown-crawler",
    actionLabel: "Run Website Markdown Crawler on Apify",
    pricingSummary: "Pay-Per-Event · 256 MB",
    summary:
      "Crawls documentation sites and knowledge bases into token-lean Markdown stripped of navbars, cookie banners, and boilerplate for RAG and MCP ingestion.",
    verifierDetail:
      "256 MB memory ceiling with robots.txt compliance, canonical URL deduplication, and deterministic heading-tree extraction.",
  },
  {
    slug: "apify-appstore-intel",
    name: "iOS App Store Intelligence & Reviews Scraper",
    rail: "apify",
    railLabel: "Apify 256 MB Data Pipelines",
    status: "Published · Apify Store",
    primaryUrl: "https://apify.com/pistack/appstore-intel-scraper",
    actionLabel: "Run App Store Scraper on Apify",
    pricingSummary: "Pay-Per-Event · 256 MB",
    summary:
      "Collects iOS App Store metadata, release notes, rating histograms, and multi-country user reviews for product intelligence and competitive tracking.",
    verifierDetail:
      "Pure-HTTP 256 MB container verified in production cloud runs, backed by 5 additional pre-hardened Wave-2 pipelines (Google Play, Google News, Remote Jobs, Bluesky, Podcast RSS).",
  },
];

export const MCP_SERVERS = [
  {
    id: "clearinvoice-eu-mcp",
    name: "ClearInvoice EU MCP Server",
    transport: "streamable-http",
    endpoint: "https://clearinvoice.preps.in/mcp",
    discovery: "https://clearinvoice.preps.in/.well-known/mcp.json",
    purpose:
      "Validate EN 16931 invoices (41 deterministic rules including Mod-97 IBAN and German Leitweg-ID) and compile Stripe/Shopify/JSON payloads into Peppol UBL 2.1, XRechnung 3.0 CII, or Factur-X Hybrid PDF/A-3.",
  },
  {
    id: "clearrecon-mcp",
    name: "ClearRecon AP Reconciliation MCP Server",
    transport: "streamable-http",
    endpoint: "https://clearrecon.preps.in/mcp",
    discovery: "https://clearrecon.preps.in/.well-known/mcp.json",
    purpose:
      "Run 5-pass integer-cent supplier statement vs. AP ledger reconciliation (Tally, Xero, QuickBooks, CSV) and generate structured discrepancy summaries directly from Claude, Cursor, or financial agents.",
  },
] as const;
