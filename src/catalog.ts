export interface ProductEntry {
  readonly slug: string;
  readonly name: string;
  readonly rail: "workbenches" | "finance" | "agents" | "monday" | "atlassian" | "apify";
  readonly railLabel: string;
  readonly status: string;
  readonly primaryUrl: string;
  readonly actionLabel: string;
  readonly privatePreview?: boolean;
  readonly checkoutUrl?: string;
  readonly checkoutLabel?: string;
  readonly clawHubUrl?: string;
  readonly mcpUrl?: string;
  readonly pricingSummary: string;
  readonly summary: string;
  readonly verifierDetail: string;
}

export interface LiveValidatorEntry {
  readonly slug: string;
  readonly product: string;
  readonly badge: string;
  readonly title: string;
  readonly description: string;
  readonly url: string;
  readonly ctaLabel: string;
}

export const LIVE_VALIDATORS: readonly LiveValidatorEntry[] = [
  {
    slug: "clearsheet-mcp",
    product: "ClearSheet MCP",
    badge: "100 free credits",
    title: "JSON to Excel",
    description: "Verify formulas for free and compile workbook JSON into an .xlsx file. Failed checks cost 0 credits.",
    url: "https://clearsheet.pistacks.com",
    ctaLabel: "Open Workbook Compiler →",
  },
  {
    slug: "clearinvoice-eu",
    product: "ClearInvoice EU",
    badge: "Jan 1, 2027 · German E-Rechnung",
    title: "Stripe / JSON to XRechnung 3.0",
    description:
      "Validate 41 EN 16931 rules (Mod-97 IBAN, BR-CO-*, Leitweg-ID) and emit compliant XRechnung / Peppol XML.",
    url: "https://clearinvoice.pistacks.com/stripe-to-xrechnung",
    ctaLabel: "Launch E-Invoice Validator →",
  },
  {
    slug: "cleardpp",
    product: "ClearDPP",
    badge: "Feb 18, 2027 · EU Battery Passport",
    title: "Battery Passport & GS1 QR Checker",
    description:
      "Verify 26 EU 2023/1542 rules, GS1 Digital Link Mod-10 GTIN URIs, and tiered JSON-LD battery passports.",
    url: "https://cleardpp.pistacks.com/eu-battery-passport-qr-checker",
    ctaLabel: "Check Battery QR & Passport →",
  },
  {
    slug: "clearcbam",
    product: "ClearCBAM",
    badge: "EU CBAM Emissions XML",
    title: "CN 7318 Fasteners CBAM Calculator",
    description:
      "Check EU EORI, 8-digit CN commodity codes, and embedded tCO2e/t emissions across 22 rules before XML export.",
    url: "https://clearcbam.pistacks.com/cn-7318-fasteners-cbam-calculator",
    ctaLabel: "Launch CBAM Calculator →",
  },
  {
    slug: "agentready",
    product: "AgentReady",
    badge: "28+ B2B SaaS Benchmark",
    title: "B2B Agent-Readiness Leaderboard",
    description:
      "Compare 28+ B2B SaaS domains across llms.txt, /.well-known/mcp.json, JSON-LD, and AI crawler directives.",
    url: "https://agentready.pistacks.com/leaderboard",
    ctaLabel: "Open Live Benchmark →",
  },
  {
    slug: "clearrecon",
    product: "ClearRecon",
    badge: "5-Pass AP Reconciliation",
    title: "Tally & Vendor Statement Reconciler",
    description:
      "Reconcile supplier statements penny-for-penny against Tally Cr/Dr, Xero, and QuickBooks ledgers.",
    url: "https://clearrecon.pistacks.com/tally-vendor-reconciliation",
    ctaLabel: "Launch AP Reconciler →",
  },
  {
    slug: "cleardora",
    product: "ClearDORA",
    badge: "EU DORA · EBA Framework 4.0",
    title: "Register of Information Validator",
    description:
      "Check your xBRL-CSV ZIP against 30 rules for the 15 DORA reporting templates.",
    url: "https://cleardora.pistacks.com/dora-xbrl-csv-validator",
    ctaLabel: "Validate DORA Register →",
  },
];

function privateApifyActor(
  actor: Pick<ProductEntry, "slug" | "name" | "summary" | "verifierDetail">
): ProductEntry {
  return {
    ...actor,
    rail: "apify",
    railLabel: "Apify 256 MB Data Pipelines",
    status: "Private · Cloud run verified",
    privatePreview: true,
    primaryUrl: `https://hub.pistacks.com/products/${actor.slug}`,
    actionLabel: "View pipeline details",
    pricingSummary: "Pay-Per-Event · 256 MB",
  };
}

function workbench(
  name: string,
  summary: string,
  verifierDetail: string,
  pricingSummary: string,
  extra?: Partial<Pick<ProductEntry, "slug" | "primaryUrl" | "checkoutUrl" | "checkoutLabel">>
): ProductEntry {
  const slug = extra?.slug ?? name.toLowerCase();
  return {
    slug,
    name,
    summary,
    verifierDetail,
    pricingSummary,
    rail: "workbenches",
    railLabel: "Conversational Verified Workbenches",
    status: "Live · Web",
    primaryUrl: extra?.primaryUrl ?? `https://${slug}.pistacks.com`,
    actionLabel: `Open ${name}`,
    ...(extra?.checkoutUrl ? { checkoutUrl: extra.checkoutUrl } : {}),
    ...(extra?.checkoutLabel ? { checkoutLabel: extra.checkoutLabel } : {}),
  };
}

export const PRODUCTS: readonly ProductEntry[] = [
  workbench("ClearDeduct",
    "Compare UNFI Natural and KeHE wholesale payments with your CPG invoices.",
    "Review deductions and short payments to decide which differences to dispute.",
    "$12/batch · $29/mo",
    {
      checkoutUrl: "https://buy.polar.sh/polar_cl_ITL1AF07zEtGfyzGfBmYHC19pYk0b07hqV0WS0MdoJM",
      checkoutLabel: "Buy one batch ($12)",
    }),
  workbench("ClearDeal",
    "Model debt service coverage (DSCR) for an SBA 7(a) loan on a small business acquisition.",
    "Upload PDF, CSV or XLSX records to test financing assumptions and reconcile proof of cash.",
    "$19/deal"),
  workbench("ClearFiduciary",
    "Reconcile California decedent's estate bank statements and draft cash ledgers under Probate Code §§1061–1062. Redact sensitive identifiers in your browser before extraction.",
    "Checks per-account opening-to-closing continuity and Charges = Credits balances line by line without plugging residuals, with optional zero-upload local CSV mode.",
    "$29/file (capped 150 pages) · Direct B2B invoice"),
  workbench("ClearCosIng",
    "Check a supplier ingredient revision across multiple cosmetic recipes against EU CosIng Annexes II–VI.",
    "Review which formulas cross an ingredient threshold before accepting the revision.",
    "$99/revision · Direct B2B invoice"),
  workbench("ClearPO",
    "Compare a supplier’s PDF invoice with your Shopify purchase order and receiving records.",
    "Review differences between quantities ordered, received and billed before approving payment.",
    "$19 5-Shipment Pack · $29/mo Ops · $79/mo Agency · Direct B2B invoice"),
  workbench("ClearLevel",
    "Compare subcontractor bids for construction site work side by side.",
    "Identify gaps in scope and prepare requests for information (RFIs) before awarding the work.",
    "$29 Single · $79 3-Pack · $49/mo Solo · $149/mo Team · Direct B2B invoice"),
  workbench("ClearLease",
    "Reconcile a commercial lease with your rent roll. Mask personal information in your browser.",
    "Review differences between lease terms and recorded rent before updating the roll.",
    "$299/building · Direct B2B invoice"),
  workbench("ClearCatalog",
    "Compare Shopify catalog versions during a store handover.",
    "Review changed entries and prepare an import-ready repair CSV for the store owner.",
    "Lifetime license · $149 Solo / $249 Agency",
    {
      checkoutUrl: "https://buy.polar.sh/polar_cl_Gz7KtX0d4SmhRht7dndfGVIDMQwPQlkYD3ppU4YFR2G",
      checkoutLabel: "Buy Solo ($149)",
    }),
  workbench("ClearBid",
    "Check distributor invoices against quoted prices across multiple US restaurant locations.",
    "Compare pack sizes and flag overcharges or missing credits before paying.",
    "$29 Single-Kitchen Audit Pack · $49/mo Starter · $119/mo Firm"),
  workbench("ClearRoof",
    "Compare a roofing contract with change orders and the payment trail.",
    "Check prepaid decking allowances against extra charges before settling the balance.",
    "$19 homeowner · $49/mo PM · Direct B2B invoice"),
  workbench("ClearDraw",
    "Check your AIA G702/G703 payment application and schedule of values before submitting a draw on a US commercial construction project.",
    "Match change orders and stored material lots to the draw, then check prior payments and lien waivers for gaps.",
    "$149/month for up to 12 draws · Wise B2B invoice"),
  workbench("ClearEPR",
    "Compare revisions to your UK pEPR packaging recyclability assessment (RAM) and see how red, amber or green ratings affect fees.",
    "Trace each rating to supplier evidence, flag missing or expired certificates and export an Excel audit pack for RPD reporting.",
    "$149/file · Wise B2B invoice"),
  workbench("ClearSPA",
    "Check whether suppliers credited your electrical distribution business for each ship and debit claim under a special pricing agreement (SPA).",
    "Match claims to EDI 849 responses and credit memos to spot approved amounts you’re still owed.",
    "$149/month Solo · $299/month Team · Wise B2B invoice"),
  workbench("Prop 65 Watch",
    "Audit Shopify product pages for California Prop 65 2028 short-form warning syntax and browse recent OAG 60-day notices.",
    "Captures deterministic DOM observations, flags missing or legacy short-form warnings, and exports CSV/JSON audit trails.",
    "$79/mo Brand · $790/yr Annual · $249/mo Agency · Wise B2B invoice",
    {
      slug: "prop65watch",
      primaryUrl: "https://prop65watch.pistacks.com",
    }),
  {
    slug: "clearsheet-mcp",
    name: "ClearSheet MCP",
    rail: "agents",
    railLabel: "AI Agent & MCP Readiness",
    status: "Live · Web + MCP API + ClawHub",
    primaryUrl: "https://clearsheet.pistacks.com",
    actionLabel: "Open ClearSheet Workbook Compiler",
    checkoutUrl: "https://buy.polar.sh/polar_cl_nQPtlPd2Yfnh5jXgud3w40IdkbroAqFWbrcL22pDYzD",
    checkoutLabel: "Buy 500 credits for $10",
    clawHubUrl: "https://clawhub.ai/nsangwan/skills/clearsheet-mcp",
    mcpUrl: "https://clearsheet.pistacks.com/mcp",
    pricingSummary: "100 free credits · $10 / 500 or $29 / 2,000 credits",
    summary:
      "ClearSheet compiles structured workbook JSON into formula-verified .xlsx files, SVG charts, and HTML reports over Streamable HTTP MCP or REST. If any formula or assertion fails, ClearSheet charges 0 credits.",
    verifierDetail:
      "A deterministic formula evaluator verifies cached values and catches #REF!, #DIV/0!, #VALUE!, and circular references. ClearSheet checksums the generated OOXML .xlsx file before debiting a credit.",
  },
  {
    slug: "clearinvoice-eu",
    name: "ClearInvoice EU",
    rail: "finance",
    railLabel: "EU Compliance & Finance",
    status: "Live · QA passed · Web + MCP API",
    primaryUrl: "https://clearinvoice.pistacks.com/setup",
    actionLabel: "View ClearInvoice setup options",
    checkoutUrl: "https://buy.polar.sh/polar_cl_niR49dFI5doEPhvP5dOo5JbJXBKqedBNQUBjt2HMhqL",
    mcpUrl: "https://clearinvoice.pistacks.com/mcp",
    pricingSummary: "Free 25/mo · Pro $49/mo",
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
    primaryUrl: "https://clearrecon.pistacks.com",
    actionLabel: "Open 5-Pass AP Reconciler",
    checkoutUrl: "https://buy.polar.sh/polar_cl_0eh5MwZZx9fTGsSoGMgkKQVzDTNADz4HV7czv0lcTgz",
    mcpUrl: "https://clearrecon.pistacks.com/mcp",
    pricingSummary: "Free 3/mo · Pro $49/mo",
    summary:
      "Extracts unstructured supplier statements and reconciles them penny-for-penny against Tally Prime (Cr/Dr), Xero, QuickBooks Online, Zoho Books, and Google Sheets ledgers.",
    verifierDetail:
      "5-pass integer-cent matching engine catches exact matches, normalized references, FX/date-window tolerances, split-payment subsets, and missing invoices with shareable vendor dispute packets.",
  },
  {
    slug: "clearcbam",
    name: "ClearCBAM",
    rail: "finance",
    railLabel: "EU Compliance & Finance",
    status: "Live · Web + Supplier Portals + MCP",
    primaryUrl: "https://clearcbam.pistacks.com",
    actionLabel: "Open EU CBAM Verifier & XML Compiler",
    checkoutUrl: "https://buy.polar.sh/polar_cl_0TLl45nKCyjbel3JcqTSnQq6nGcKSaMSOORO73leWmU",
    mcpUrl: "https://clearcbam.pistacks.com/mcp",
    pricingSummary: "Free 2/mo · ClearCBAM Pro $149/mo",
    summary:
      "Extracts non-EU factory mill certificates and customs CSVs (steel, aluminum, CN 7318 fasteners, cement, hydrogen) into verified EU CBAM Registry XML declarations and zero-login supplier portals (/supplier/:token).",
    verifierDetail:
      "22-rule deterministic CBAM verifier validates EU EORI syntax, Annex I 8-digit CN codes, tCO2e/t specific embedded emissions balance, and precursor estimation thresholds before XML emission.",
  },
  {
    slug: "cleardpp",
    name: "ClearDPP",
    rail: "finance",
    railLabel: "EU Compliance & Finance",
    status: "Live · Web + GS1 QR + MCP",
    primaryUrl: "https://cleardpp.pistacks.com",
    actionLabel: "Open EU Battery Passport Compiler",
    checkoutUrl: "https://cleardpp.pistacks.com/pricing",
    mcpUrl: "https://cleardpp.pistacks.com/mcp",
    pricingSummary: "Free 2/mo · ClearDPP Pro $99/mo",
    summary:
      "Compiles EV, LMT/e-bike, and >2 kWh industrial battery specifications (Regulation (EU) 2023/1542 Article 77) into GS1 Digital Link QR codes, 3-tier W3C JSON-LD passports, EU DPP Registry drafts, and zero-login supplier portals (/supplier/:token).",
    verifierDetail:
      "26-rule deterministic verifier checks GS1 Mod-10 GTIN check digits, ISO/IEC 18975 Digital Link syntax, EU EORI, 8-digit CN chemistry codes, Ah×V energy balance (±5%), lifecycle carbon shares, and Annex XIII recycled-content minimums.",
  },
  {
    slug: "agentready",
    name: "AgentReady",
    rail: "agents",
    railLabel: "AI Agent & MCP Readiness",
    status: "Live · Web + MCP API",
    primaryUrl: "https://agentready.pistacks.com",
    actionLabel: "Run Live Domain Agent-Readiness Audit",
    checkoutUrl: "https://buy.polar.sh/polar_cl_1fmaBRsouwWWV63Cnj7PH6WjH7gncyPkGtsPM1SE7ps",
    mcpUrl: "https://agentready.pistacks.com/mcp",
    pricingSummary: "Free Scan · AgentReady Pro $99/mo",
    summary:
      "Audits B2B websites, documentation portals, and APIs for AI-agent discoverability and compiles ready-to-deploy llms.txt, /.well-known/mcp.json, JSON-LD, and AI robots.txt bundles.",
    verifierDetail:
      "Deterministic protocol & schema verifier validates robots.txt AI-crawler directives, llms.txt link structure, JSON-LD graph integrity, OpenAPI/MCP tool schemas, and Streamable HTTP JSON-RPC 2.0 discovery.",
  },
  {
    slug: "clearapprove-monday",
    name: "ClearApprove for monday.com",
    rail: "monday",
    railLabel: "monday.com & Shopify",
    status: "Live · Submitted to monday.com Marketplace",
    primaryUrl: "https://clearapprove.pistacks.com",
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
    status: "Live · Web + monday.com + MCP",
    primaryUrl: "https://clearintake.pistacks.com",
    actionLabel: "Open Client Document Verification Studio",
    checkoutUrl: "https://buy.polar.sh/polar_cl_mJ5YtqOeCwqaTJnhyWhUU8ytjw4eSZmUc1Yil2IARYc",
    mcpUrl: "https://clearintake.pistacks.com/mcp",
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
    primaryUrl: "https://clearcast.pistacks.com",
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
    status: "Live · Web + Shopify + monday + MCP",
    primaryUrl: "https://clearsync.pistacks.com",
    actionLabel: "Open 5,000-Row Catalog & Board Normalizer",
    checkoutUrl: "https://buy.polar.sh/polar_cl_2PccnLS0X1AW8d6YNxXfngaRg2EQoUz1FCln132JtFh",
    mcpUrl: "https://clearsync.pistacks.com/mcp",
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
    primaryUrl: "https://clearexport.pistacks.com",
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
    primaryUrl: "https://clearsearch.pistacks.com",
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
    primaryUrl: "https://clearscript.pistacks.com",
    actionLabel: "Read Jira Expression Compiler Docs",
    pricingSummary: "Free <=10u · $0.50-$0.02/u",
    summary:
      "Compiles plain-English Jira workflow validators, conditions, and calculated fields into native Jira Expressions without maintaining Groovy scripts.",
    verifierDetail:
      "Dry-runs @forge/llm compiled expressions against Jira's /rest/api/3/expression/eval endpoint on real issue keys and self-repairs syntax or field errors before activation.",
  },
  {
    slug: "clearmark-confluence",
    name: "ClearMark for Confluence",
    rail: "atlassian",
    railLabel: "Atlassian Forge (Runs on Atlassian)",
    status: "Built & Tested · Zero-Egress",
    primaryUrl: "https://clearmark.pistacks.com",
    actionLabel: "Read Confluence Markdown Docs",
    pricingSummary: "Free <=10u · $0.50-$0.02/u",
    summary:
      "Bulk Markdown & ZIP page-tree importer, bidirectional split-pane GFM <-> Confluence ADF editor, and native Markdown block macros for Confluence Cloud.",
    verifierDetail:
      "Validates GFM tables, code fences, and relative links against Confluence ADF schemas in a dry-run tree preview with zero external egress.",
  },
  {
    slug: "cleartest-jira",
    name: "ClearTest for Jira",
    rail: "atlassian",
    railLabel: "Atlassian Forge (Runs on Atlassian)",
    status: "Built & Tested · Zero-Egress",
    primaryUrl: "https://cleartest.pistacks.com",
    actionLabel: "Read Jira QA & CI Report Docs",
    pricingSummary: "Free <=10u · $0.50-$0.02/u",
    summary:
      "Lightweight test cases, execution runs, JUnit/Playwright/Vitest CI XML/JSON report imports, and 1-click defect traceability inside Jira Cloud.",
    verifierDetail:
      "Deterministically parses CI failure assertions and deduplicates stack traces inside Forge before creating linked Jira bugs.",
  },
  {
    slug: "clearbudget-jira",
    name: "ClearBudget for Jira",
    rail: "atlassian",
    railLabel: "Atlassian Forge (Runs on Atlassian)",
    status: "Built & Tested · Zero-Egress",
    primaryUrl: "https://clearbudget.pistacks.com",
    actionLabel: "Read Jira Budget & Burn Docs",
    pricingSummary: "Free <=10u · $0.50-$0.02/u",
    summary:
      "Real-time project cost rollups, hourly role rate cards, fixed vendor expenses, and burn-rate forecasts computed directly off native Jira worklogs.",
    verifierDetail:
      "Executes integer-cent worklog × effective-rate rollups strictly inside Atlassian Forge so payroll rates never leave your Atlassian tenant.",
  },
  {
    slug: "clearlabels-confluence",
    name: "ClearLabels for Confluence",
    rail: "atlassian",
    railLabel: "Atlassian Forge (Runs on Atlassian)",
    status: "Built & Tested · Zero-Egress",
    primaryUrl: "https://clearlabels.pistacks.com",
    actionLabel: "Read Confluence Label Hygiene Docs",
    pricingSummary: "Free <=10u · $0.50-$0.02/u",
    summary:
      "Bulk label rename, merge, typo/duplicate detection, CQL dry-run previews, and reversible 1-click Undo history across Confluence spaces.",
    verifierDetail:
      "Shows every affected Confluence page in a CQL dry-run diff and snapshots pre-change label state in Forge storage for instant rollback.",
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
      "Pure-HTTP 256 MB container verified in production cloud runs.",
  },
  privateApifyActor({
    slug: "apify-google-play-intel-scraper",
    name: "Google Play Store Metadata & Reviews Scraper",
    summary: "Extract Google Play app metadata, search results, developer catalogs, and reviews by country and language.",
    verifierDetail: "Separates app metadata and reviews by country and language.",
  }),
  privateApifyActor({
    slug: "apify-google-news-scraper",
    name: "Google News RSS & Article Intelligence Scraper",
    summary: "Scrape Google News RSS by keyword, topic, or location, and optionally resolve publisher links and extract article text and Markdown.",
    verifierDetail: "Preserves RSS entries and optionally resolves links to the original publisher.",
  }),
  privateApifyActor({
    slug: "apify-remote-jobs-aggregator",
    name: "Remote Tech & Startup Jobs Aggregator API",
    summary: "Combine public remote job feeds into a deduplicated dataset with annual USD salary estimates.",
    verifierDetail: "Deduplicates listings across feeds and converts salary estimates to annual USD.",
  }),
  privateApifyActor({
    slug: "apify-bluesky-social-scraper",
    name: "Bluesky Profiles, Feeds & Threads Scraper",
    summary: "Extract public Bluesky profiles, posts, replies, custom and list feeds through the official API.",
    verifierDetail: "Uses the public Bluesky API to collect profiles, posts, replies and feeds.",
  }),
  privateApifyActor({
    slug: "apify-podcast-rss-feed-extractor",
    name: "Podcast, RSS & YouTube Channel Feed Extractor",
    summary: "Extract podcast shows and episodes, RSS and Atom posts, and recent YouTube uploads from public feeds.",
    verifierDetail: "Reads public RSS and Atom feeds for episodes, posts and recent uploads.",
  }),
  {
    // Bet #27 · Track 1 Owned-Rail 2027 SaaS
    slug: "cleardora",
    name: "ClearDORA",
    rail: "finance",
    railLabel: "EU Compliance & Finance",
    status: "Live · Web + MCP",
    primaryUrl: "https://cleardora.pistacks.com",
    actionLabel: "Open DORA Register Compiler",
    checkoutUrl: "https://buy.polar.sh/polar_cl_NnpQJi8twMGRFuVQgc00G8zj0XcMu16e5Aiys11Saxo",
    mcpUrl: "https://cleardora.pistacks.com/mcp",
    pricingSummary: "ClearDORA Pro $149/mo",
    summary:
      "Compile the EU DORA Register of Information into a 15-template xBRL-CSV ZIP. Collect ICT vendor data through the /supplier/:token portal and find national reporting guidance in the NCA hubs.",
    verifierDetail:
      "The 30-rule verifier checks the register against ITS (EU) 2024/2956 and EBA Framework 4.0 before export.",
  },
];

export const MCP_SERVERS = [
  {
    id: "clearsheet-mcp",
    registryName: "io.github.nsangwan/clearsheet-mcp",
    name: "ClearSheet MCP",
    transport: "streamable-http",
    endpoint: "https://clearsheet.pistacks.com/mcp",
    discovery: "https://clearsheet.pistacks.com/.well-known/mcp.json",
    purpose:
      "Verify workbook formulas and assertions, compile JSON into .xlsx files and HTML reports, render SVG charts, and check your credit balance.",
    tools: [
      "compile_verified_xlsx",
      "verify_spreadsheet_formulas",
      "verify_workbook_spec",
      "render_verified_svg_chart",
      "check_credit_balance",
    ],
  },
  {
    id: "clearinvoice-eu-mcp",
    registryName: "io.github.nsangwan/clearinvoice-eu",
    name: "ClearInvoice EU MCP Server",
    transport: "streamable-http",
    endpoint: "https://clearinvoice.pistacks.com/mcp",
    discovery: "https://clearinvoice.pistacks.com/.well-known/mcp.json",
    purpose:
      "Validate EN 16931 invoices (41 deterministic rules including Mod-97 IBAN and German Leitweg-ID) and compile Stripe/Shopify/JSON payloads into Peppol UBL 2.1, XRechnung 3.0 CII, or Factur-X Hybrid PDF/A-3.",
  },
  {
    id: "clearrecon-mcp",
    registryName: "io.github.nsangwan/clearrecon",
    name: "ClearRecon AP Reconciliation MCP Server",
    transport: "streamable-http",
    endpoint: "https://clearrecon.pistacks.com/mcp",
    discovery: "https://clearrecon.pistacks.com/.well-known/mcp.json",
    purpose:
      "Run 5-pass integer-cent supplier statement vs. AP ledger reconciliation (Tally, Xero, QuickBooks, CSV) and generate structured discrepancy summaries directly from Claude, Cursor, or financial agents.",
  },
  {
    id: "agentready-mcp",
    registryName: "io.github.nsangwan/agentready",
    name: "AgentReady Domain & MCP Readiness Server",
    transport: "streamable-http",
    endpoint: "https://agentready.pistacks.com/mcp",
    discovery: "https://agentready.pistacks.com/.well-known/mcp.json",
    purpose:
      "Audit any B2B domain for AI-agent discoverability (llms.txt, /.well-known/mcp.json, JSON-LD, robots.txt AI crawler rules) and compile verified agent-readiness artifacts.",
  },
  {
    id: "clearintake-mcp",
    registryName: "io.github.nsangwan/clearintake",
    name: "ClearIntake Document Checksum Verifier MCP Server",
    transport: "streamable-http",
    endpoint: "https://clearintake.pistacks.com/mcp",
    discovery: "https://clearintake.pistacks.com/.well-known/mcp.json",
    purpose:
      "Deterministically validate Indian Mod-36 GSTIN, PAN structure, US EIN, EU VAT prefixes, ISO 13616 Mod-97 IBANs, and contiguous multi-month bank statement date ranges.",
  },
  {
    id: "clearsync-mcp",
    registryName: "io.github.nsangwan/clearsync",
    name: "ClearSync Catalog & Board Normalizer MCP Server",
    transport: "streamable-http",
    endpoint: "https://clearsync.pistacks.com/mcp",
    discovery: "https://clearsync.pistacks.com/.well-known/mcp.json",
    purpose:
      "Compile drifted supplier CSV/spreadsheet headers into deterministic 5,000-row SKU-deduplicated upsert pipelines for Shopify productSet JSONL/CSV and monday.com boards.",
  },
  {
    id: "clearcbam-mcp",
    registryName: "io.github.nsangwan/clearcbam",
    name: "ClearCBAM EU Carbon Border & CN-Code MCP Server",
    transport: "streamable-http",
    endpoint: "https://clearcbam.pistacks.com/mcp",
    discovery: "https://clearcbam.pistacks.com/.well-known/mcp.json",
    purpose:
      "Validate EU EORI & Annex I 8-digit CN commodity rules, verify specific embedded direct/indirect tCO2e emissions, and compile EU CBAM Registry XML drafts.",
  },
  {
    id: "cleardpp-mcp",
    registryName: "io.github.nsangwan/cleardpp",
    name: "ClearDPP EU Battery Passport MCP Server",
    transport: "streamable-http",
    endpoint: "https://cleardpp.pistacks.com/mcp",
    discovery: "https://cleardpp.pistacks.com/.well-known/mcp.json",
    purpose:
      "Run 26 deterministic Regulation (EU) 2023/1542 battery passport checks, validate GS1 Digital Link QR URIs & Mod-10 GTINs, check Article 77 scope/CN codes, and compile tiered JSON-LD passports.",
  },
  {
    id: "cleardora-mcp",
    registryName: "io.github.nsangwan/cleardora",
    name: "ClearDORA EU Register of Information MCP Server",
    transport: "streamable-http",
    endpoint: "https://cleardora.pistacks.com/mcp",
    discovery: "https://cleardora.pistacks.com/.well-known/mcp.json",
    purpose:
      "Run 30 checks on the EU DORA Register of Information and compile all 15 EBA Framework 4.0 templates into an xBRL-CSV ZIP.",
  },
] as const;

export interface McpDiscoveryServer {
  readonly id: string;
  readonly registryName?: string;
  readonly name: string;
  readonly transport: "streamable-http";
  readonly endpoint: string;
  readonly discovery: string;
  readonly serverCard: string;
  readonly llmsTxt?: string;
  readonly websiteUrl?: string;
  readonly purpose: string;
  readonly tools?: readonly string[];
}

const LEGACY_MCP_DISCOVERY_SERVERS: readonly McpDiscoveryServer[] = MCP_SERVERS.map((server) => {
  const origin = new URL(server.endpoint).origin;
  return {
    ...server,
    serverCard: `${origin}/.well-known/mcp/server-card.json`,
    llmsTxt: `${origin}/llms.txt`,
    websiteUrl: origin,
  };
});

export const DISCOVERY_MCP_SERVERS: readonly McpDiscoveryServer[] = [
  ...LEGACY_MCP_DISCOVERY_SERVERS,
  {
    id: "clearpo",
    registryName: "com.pistacks.clearpo/clearpo",
    name: "ClearPO — Shopify Supplier Invoice & Landed-Cost PO Reconciler",
    transport: "streamable-http",
    endpoint: "https://clearpo.pistacks.com/mcp",
    discovery: "https://clearpo.pistacks.com/.well-known/mcp/server-card.json",
    serverCard: "https://clearpo.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://clearpo.pistacks.com/llms.txt",
    websiteUrl: "https://clearpo.pistacks.com",
    purpose:
      "Deterministic 3-way reconciliation for Shopify purchase orders, supplier PDF/Excel/CSV invoices, and 3PL warehouse receipts across 8 currencies (USD, EUR, GBP, AUD, SGD, NZD, CAD, CHF). Flags price/quantity variances, allocates landed freight/duty costs per saleable unit, and drafts cited supplier credit claims.",
    tools: ["reconcile_shipment", "apply_po_override", "draft_supplier_credit_claim"],
  },
  {
    id: "cleardeduct",
    registryName: "com.pistacks.cleardeduct/cleardeduct",
    name: "ClearDeduct — UNFI & KeHE deduction review",
    transport: "streamable-http",
    endpoint: "https://cleardeduct.pistacks.com/mcp",
    discovery: "https://cleardeduct.pistacks.com/.well-known/mcp/server-card.json",
    serverCard: "https://cleardeduct.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://cleardeduct.pistacks.com/llms.txt",
    websiteUrl: "https://cleardeduct.pistacks.com",
    purpose: "Check UNFI and KeHE deductions, draft dispute packets and track credits. One free batch, then $12/batch or $29/mo.",
    tools: ["verify_batch", "workbench_tool", "draft_action_artifact", "export_csv"],
  },
  {
    id: "clearlevel",
    registryName: "com.pistacks.clearlevel/clearlevel",
    name: "ClearLevel — US GC Subcontractor Bid Leveling Sheet & Scope Auditor",
    transport: "streamable-http",
    endpoint: "https://clearlevel.pistacks.com/mcp",
    discovery: "https://clearlevel.pistacks.com/.well-known/mcp/server-card.json",
    serverCard: "https://clearlevel.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://clearlevel.pistacks.com/llms.txt",
    websiteUrl: "https://clearlevel.pistacks.com",
    purpose:
      "Deterministic US commercial GC subcontractor bid leveling sheet. Compares 2 to 5 subcontractor bids line by line, computes median or high plug numbers for missing scope, cites exclusion footnotes, drafts subcontractor RFIs, and exports formula-live Excel (.xlsx) matrices.",
    tools: ["level_subcontractor_bids", "apply_bid_scope_override", "draft_subcontractor_rfi"],
  },
  {
    id: "clearcatalog",
    name: "ClearCatalog — Deterministic Shopify & Ecommerce Catalog Handover Auditor",
    transport: "streamable-http",
    endpoint: "https://clearcatalog.pistacks.com/mcp",
    discovery: "https://clearcatalog.pistacks.com/.well-known/mcp/server-card.json",
    serverCard: "https://clearcatalog.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://clearcatalog.pistacks.com/llms.txt",
    websiteUrl: "https://clearcatalog.pistacks.com",
    purpose:
      "Deterministic catalog migration handover and SKU auditor for Shopify, WooCommerce, Magento, and BigCommerce CSV exports. Detects missing variants, duplicate SKUs, silent size merges, price/inventory drift, image swaps, and safe 301 handle redirects.",
    tools: ["compare_catalog_exports", "inspect_catalog_skus"],
  },
  {
    id: "clearlease",
    name: "ClearLease — Commercial Lease vs. Rent Roll Reconciliation Engine",
    transport: "streamable-http",
    endpoint: "https://clearlease.pistacks.com/mcp",
    discovery: "https://clearlease.pistacks.com/.well-known/mcp.json",
    serverCard: "https://clearlease.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://clearlease.pistacks.com/llms.txt",
    websiteUrl: "https://clearlease.pistacks.com",
    purpose:
      "Deterministic commercial lease-to-rent-roll audit engine. Compares lease base rent, step schedules, annual percentage escalations, free-rent concessions, amendment precedence, and CPI clauses against billed rent rolls to pinpoint the first divergence month and dollar variance.",
    tools: ["reconcile_lease_rent_roll", "apply_lease_audit_command"],
  },
  {
    id: "cleardeal",
    registryName: "com.pistacks.cleardeal/cleardeal",
    name: "ClearDeal — SBA 7(a) acquisition screening",
    transport: "streamable-http",
    endpoint: "https://cleardeal.pistacks.com/mcp",
    discovery: "https://cleardeal.pistacks.com/.well-known/mcp/server-card.json",
    serverCard: "https://cleardeal.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://cleardeal.pistacks.com/llms.txt",
    websiteUrl: "https://cleardeal.pistacks.com",
    purpose: "Calculate debt service coverage for ETA acquisitions. Full web review costs $19/deal.",
    tools: ["calculate_dscr"],
  },
  {
    id: "clearcosing",
    registryName: "com.pistacks.clearcosing/clearcosing",
    name: "ClearCosIng — EU CosIng Annex II–VI Supplier Revision Auditor",
    transport: "streamable-http",
    endpoint: "https://clearcosing.pistacks.com/mcp",
    discovery: "https://clearcosing.pistacks.com/.well-known/mcp/server-card.json",
    serverCard: "https://clearcosing.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://clearcosing.pistacks.com/llms.txt",
    websiteUrl: "https://clearcosing.pistacks.com",
    purpose:
      "Deterministic EU CosIng Annex II–VI substance lookup and supplier blend revision concentration auditor for cosmetic formulations (EU Regulation 1223/2009).",
    tools: ["lookup_cosing_substance", "audit_supplier_revision"],
  },
  {
    id: "clearfiduciary",
    name: "ClearFiduciary — California Estate Cash Reconciliation & Probate §§1061–1062 Workbench",
    transport: "streamable-http",
    endpoint: "https://clearfiduciary.pistacks.com/mcp",
    discovery: "https://clearfiduciary.pistacks.com/.well-known/mcp/server-card.json",
    serverCard: "https://clearfiduciary.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://clearfiduciary.pistacks.com/llms.txt",
    websiteUrl: "https://clearfiduciary.pistacks.com",
    purpose:
      "Deterministic California decedent estate cash reconciliation (Probate Code §§1061–1062), continuity verification, and redaction leak scanning. $29/file (up to 150 pages). Draft review only; excludes trusts, conservatorships, brokerage sales/reinvestments, in-kind distributions, legal or tax advice, and court certification.",
    tools: ["list_sample_estate", "check_redaction_leaks", "reconcile_estate_cash_ledger"],
  },
  {
    id: "cleardraw",
    name: "ClearDraw — Pre-Draw AIA G702/G703 Reconciliation Workbench",
    transport: "streamable-http",
    endpoint: "https://cleardraw.pistacks.com/mcp",
    discovery: "https://cleardraw.pistacks.com/.well-known/mcp/server-card.json",
    serverCard: "https://cleardraw.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://cleardraw.pistacks.com/llms.txt",
    websiteUrl: "https://cleardraw.pistacks.com",
    purpose:
      "Deterministic pre-draw reconciliation engine for subcontractor AIA G702/G703 pay applications: contract authority & change orders, math controls, stored-materials lot inventory, cash timing, lien waiver variance, and grounded clarification drafts.",
    tools: ["list_sample_draw", "reconcile_draw", "draft_clarification"],
  },
  {
    id: "prop65-catalog-watch",
    registryName: "com.pistacks.prop65watch/prop65-watch",
    name: "Prop 65 Catalog Watch — 2028 Short-Form Warning & OAG 60-Day Notice MCP Server",
    transport: "streamable-http",
    endpoint: "https://prop65watch.pistacks.com/mcp",
    discovery: "https://prop65watch.pistacks.com/.well-known/mcp/server-card.json",
    serverCard: "https://prop65watch.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://prop65watch.pistacks.com/llms.txt",
    websiteUrl: "https://prop65watch.pistacks.com",
    purpose:
      "Inspect Shopify and e-commerce product pages for pre-2025 generic Prop 65 short-form warnings ahead of the Jan 1, 2028 27 CCR § 25602(b) deadline, classify warning syntax, and search California OAG 60-Day Notices.",
    tools: ["classify_prop65_warning", "scan_storefront_prop65", "search_oag_prop65_notices"],
  },
  {
    id: "subguard-ca",
    registryName: "com.pistacks.subguard/subguard-ca",
    name: "SubGuard CA — California CSLB Subcontractor Compliance & SB 1455 Auditor",
    transport: "streamable-http",
    endpoint: "https://subguard.pistacks.com/mcp",
    discovery: "https://subguard.pistacks.com/.well-known/mcp.json",
    serverCard: "https://subguard.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://subguard.pistacks.com/llms.txt",
    websiteUrl: "https://subguard.pistacks.com",
    purpose:
      "Deterministic California CSLB subcontractor license, $25k bond, SB 1455 workers' comp exemption, SB 216 high-risk trade, and LLC $100k worker bond audit engine backed by the official 245,863-row CSLB Master License snapshot.",
    tools: ["audit_ca_subcontractor_roster", "check_ca_cslb_license"],
  },
  {
    id: "clearepr",
    registryName: "com.pistacks.clearepr/clearepr",
    name: "ClearEPR — UK Packaging EPR RAM v1.1 & Supplier Evidence Workbench",
    transport: "streamable-http",
    endpoint: "https://clearepr.pistacks.com/mcp",
    discovery: "https://clearepr.pistacks.com/.well-known/mcp/server-card.json",
    serverCard: "https://clearepr.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://clearepr.pistacks.com/llms.txt",
    websiteUrl: "https://clearepr.pistacks.com",
    purpose:
      "Deterministic UK packaging EPR (pEPR) RAM v1.1 reconciliation, supplier certificate evidence gap auditing, modulated fee savings estimates, RPD CSV export, and supplier follow-up drafts.",
    tools: ["sample", "reconcile", "action"],
  },
  {
    id: "clearspa",
    registryName: "com.pistacks.clearspa/clearspa",
    name: "ClearSPA — Distributor SPA Rebate & EDI 849 Variance Auditor",
    transport: "streamable-http",
    endpoint: "https://clearspa.pistacks.com/mcp",
    discovery: "https://clearspa.pistacks.com/.well-known/mcp/server-card.json",
    serverCard: "https://clearspa.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://clearspa.pistacks.com/llms.txt",
    websiteUrl: "https://clearspa.pistacks.com",
    purpose:
      "Deterministic Special Pricing Agreement (SPA) rebate reconciliation for electrical and industrial distributors. Matches submitted claims CSVs against manufacturer EDI 849 or CSV responses and credit memos in integer cents, flagging short pays, expired SPAs, duplicates, and unapplied credits.",
    tools: ["list_sample_spa", "reconcile_spa"],
  },
  {
    id: "clearcast-monday",
    registryName: "io.github.nsangwan/clearcast-monday",
    name: "ClearCast for monday.com — Cross-Board Formula Compiler & AST Verifier",
    transport: "streamable-http",
    endpoint: "https://clearcast.pistacks.com/mcp",
    discovery: "https://clearcast.pistacks.com/.well-known/mcp/server-card.json",
    serverCard: "https://clearcast.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://clearcast.pistacks.com/llms.txt",
    websiteUrl: "https://clearcast.pistacks.com",
    purpose:
      "Deterministic monday.com formula compiler, static AST verifier, and 10-item dry-run diff MCP server. Compiles plain-English subitem rollups, multi-currency FX rules, and business-day SLA calculations into zero-eval ASTs with monday.com GraphQL mutation previews.",
    tools: ["compile_monday_formula", "list_formula_templates"],
  },
  {
    id: "clearapprove-monday",
    registryName: "io.github.nsangwan/clearapprove-monday",
    name: "ClearApprove for monday.com — Approval Routing AST Compiler & Evaluator",
    transport: "streamable-http",
    endpoint: "https://clearapprove.pistacks.com/mcp",
    discovery: "https://clearapprove.pistacks.com/.well-known/mcp.json",
    serverCard: "https://clearapprove.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://clearapprove.pistacks.com/llms.txt",
    websiteUrl: "https://clearapprove.pistacks.com",
    purpose:
      "Deterministic multi-stage approval routing AST compiler and evaluator for monday.com workspaces with zero eval(), sequential/parallel gates, and SHA-256 audit trails.",
    tools: ["compile_approval_rule", "evaluate_approval_routing"],
  },
  {
    id: "wageproof",
    name: "WageProof",
    transport: "streamable-http",
    endpoint: "https://wageproof.pistacks.com/mcp",
    discovery: "https://wageproof.pistacks.com/.well-known/mcp/server-card.json",
    serverCard: "https://wageproof.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://wageproof.pistacks.com/llms.txt",
    websiteUrl: "https://wageproof.pistacks.com",
    purpose:
      "Free Davis-Bacon certified payroll pre-flight. Use worker aliases. Paid WH-347, DIR and CSV exports.",
    tools: ["preflight_check"],
  },
  {
    id: "recallshield",
    name: "RecallShield",
    transport: "streamable-http",
    endpoint: "https://recallshield.pistacks.com/mcp",
    discovery: "https://recallshield.pistacks.com/.well-known/mcp/server-card.json",
    serverCard: "https://recallshield.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://recallshield.pistacks.com/llms.txt",
    websiteUrl: "https://recallshield.pistacks.com",
    purpose:
      "CPSC and openFDA screening from 2026 onward. Verify notices manually. Paid audit exports.",
    tools: ["check_manifest_rows", "lookup_recall_feed", "normalize_recall_text"],
  },
  {
    id: "abatewatch",
    name: "AbateWatch",
    transport: "streamable-http",
    endpoint: "https://abatewatch.pistacks.com/mcp",
    discovery: "https://abatewatch.pistacks.com/.well-known/mcp/server-card.json",
    serverCard: "https://abatewatch.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://abatewatch.pistacks.com/llms.txt",
    websiteUrl: "https://abatewatch.pistacks.com",
    purpose:
      "OSHA public records. Five preview leads per state. National subscribers use a Bearer key. Verify receipt and jurisdiction.",
    tools: ["search_osha_inspections", "search_osha_citations", "get_contest_clock"],
  },
  {
    id: "demurrageguard",
    name: "DemurrageGuard",
    transport: "streamable-http",
    endpoint: "https://demurrageguard.pistacks.com/mcp",
    discovery: "https://demurrageguard.pistacks.com/.well-known/mcp/server-card.json",
    serverCard: "https://demurrageguard.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://demurrageguard.pistacks.com/llms.txt",
    websiteUrl: "https://demurrageguard.pistacks.com",
    purpose:
      "Check ocean demurrage and detention invoices for FMC scope, Part 541 contents and issuance, and validate outbound NVOCC invoices. Scope and samples are free. Dispute 5-Pack $29 once, Importer & Drayage Pro $49/mo, Brokerage & 3PL MCP $149/mo for full audits via bearer key.",
    tools: ["audit_dd_invoice", "check_fmc_scope", "validate_outbound_nvocc_invoice"],
  },
  {
    id: "tailradar",
    name: "tailradar",
    transport: "streamable-http",
    endpoint: "https://tailradar.pistacks.com/mcp",
    discovery: "https://tailradar.pistacks.com/.well-known/mcp/server-card.json",
    serverCard: "https://tailradar.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://tailradar.pistacks.com/llms.txt",
    websiteUrl: "https://tailradar.pistacks.com",
    purpose:
      "Search the FAA registry sample for local aircraft transfers, year-two renewal watches and registration expirations, or look up an N-number. Eight masked previews. Solo Broker/Shop $49/mo, MRO & Agency Team $149/mo, Nationwide & MCP API $299/mo with a bearer key.",
    tools: ["search_tail_transfers", "list_year_two_renewals", "list_47_40_expirations", "lookup_tail_record"],
  },
  {
    id: "practicepulse",
    name: "PracticePulse",
    transport: "streamable-http",
    endpoint: "https://practicepulse.pistacks.com/mcp",
    discovery: "https://practicepulse.pistacks.com/.well-known/mcp/server-card.json",
    serverCard: "https://practicepulse.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://practicepulse.pistacks.com/llms.txt",
    websiteUrl: "https://practicepulse.pistacks.com",
    purpose:
      "Search weekly CMS NPPES Type-2 registrations by state or specialty, generate paid outreach briefs, and list monthly NPI deactivations. NPI issuance does not confirm licensure. Five masked previews free. Solo Rep $79/mo, Regional Agency $199/mo, Nationwide & MCP API $399/mo with a bearer key.",
    tools: ["list_new_practices", "get_practice_brief", "list_deactivated_npis"],
  },
  {
    id: "certvault",
    name: "CertVault",
    transport: "streamable-http",
    endpoint: "https://certvault.pistacks.com/mcp",
    discovery: "https://certvault.pistacks.com/.well-known/mcp/server-card.json",
    serverCard: "https://certvault.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://certvault.pistacks.com/llms.txt",
    websiteUrl: "https://certvault.pistacks.com",
    purpose:
      "Check US resale certificate reciprocity and draft Shopify exemption changes for merchant review. Drafts do not contact Shopify. Free for 5 certificates, Starter $19/mo for 100, Growth $59/mo for 500, Wholesale Plus $149/mo.",
    tools: ["check_resale_reciprocity", "build_shopify_exemption_mutation", "list_certvault_plans"],
  },
  {
    id: "tikappeal",
    name: "TikAppeal",
    transport: "streamable-http",
    endpoint: "https://tikappeal.pistacks.com/mcp",
    discovery: "https://tikappeal.pistacks.com/.well-known/mcp/server-card.json",
    serverCard: "https://tikappeal.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://tikappeal.pistacks.com/llms.txt",
    websiteUrl: "https://tikappeal.pistacks.com",
    purpose:
      "Check appeal readiness and AHR, and audit documents for inconsistencies before submission. Single case $39 once, Seller Shield $79/mo for 6 cases, Agency Desk $199/mo for 25 cases.",
    tools: ["triage_ahr_violation", "audit_consistency_redflags", "get_tsp_plans"],
  },
] as const;
