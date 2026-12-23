export interface ProductEntry {
  readonly slug: string;
  readonly name: string;
  readonly rail: "workbenches" | "finance" | "construction" | "radar" | "agents" | "monday" | "atlassian" | "apify";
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
    product: "ClearSheet",
    badge: "Free sample",
    title: "Spreadsheet Formula Checker",
    description: "Compile structured data into an Excel (.xlsx) workbook with every formula checked before download.",
    url: "https://clearsheet.pistacks.com",
    ctaLabel: "Try Spreadsheet Compiler →",
  },
  {
    slug: "clearinvoice-eu",
    product: "ClearInvoice EU",
    badge: "German E-Rechnung",
    title: "Stripe / PDF to XRechnung 3.0",
    description: "Check 41 EN 16931 rules (IBAN, tax totals, Leitweg-ID) and export compliant XRechnung or Peppol XML.",
    url: "https://clearinvoice.pistacks.com/stripe-to-xrechnung",
    ctaLabel: "Try E-Invoice Checker →",
  },
  {
    slug: "cleardpp",
    product: "ClearDPP",
    badge: "EU Battery Passport",
    title: "Battery Passport & GS1 QR",
    description: "Check EU 2023/1542 battery passport fields, GS1 QR links, and recycled-content thresholds.",
    url: "https://cleardpp.pistacks.com/eu-battery-passport-qr-checker",
    ctaLabel: "Try Battery Passport →",
  },
  {
    slug: "clearcbam",
    product: "ClearCBAM",
    badge: "EU Customs XML",
    title: "CBAM Emissions XML Builder",
    description: "Turn supplier mill certificates and customs CSVs into validated EU CBAM Registry XML declarations.",
    url: "https://clearcbam.pistacks.com/cn-7318-fasteners-cbam-calculator",
    ctaLabel: "Try CBAM Calculator →",
  },
  {
    slug: "agentready",
    product: "AgentReady",
    badge: "Free domain scan",
    title: "Website AI-Readiness Scan",
    description: "Check how AI search and software agents read your site across llms.txt, structured data, and crawler rules.",
    url: "https://agentready.pistacks.com/leaderboard",
    ctaLabel: "View Benchmark →",
  },
  {
    slug: "clearrecon",
    product: "ClearRecon",
    badge: "AP Tie-Out",
    title: "Vendor Statement Reconciler",
    description: "Match supplier statements cent-for-cent against QuickBooks, Xero, Tally, and CSV accounting ledgers.",
    url: "https://clearrecon.pistacks.com/tally-vendor-reconciliation",
    ctaLabel: "Try Statement Match →",
  },
  {
    slug: "cleardora",
    product: "ClearDORA",
    badge: "EU DORA Filing",
    title: "Register of Information Checker",
    description: "Validate your 15-template xBRL-CSV ZIP against EBA Framework 4.0 rules before national filing.",
    url: "https://cleardora.pistacks.com/dora-xbrl-csv-validator",
    ctaLabel: "Try DORA Validator →",
  },
];

function privateApifyActor(
  actor: Pick<ProductEntry, "slug" | "name" | "summary" | "verifierDetail">
): ProductEntry {
  return {
    ...actor,
    rail: "apify",
    railLabel: "Apify Data Extractors",
    status: "Private · Cloud run verified",
    privatePreview: true,
    primaryUrl: `https://hub.pistacks.com/products/${actor.slug}`,
    actionLabel: "View pipeline details",
    pricingSummary: "Pay-Per-Event · 256 MB",
  };
}

function appEntry(
  name: string,
  rail: ProductEntry["rail"],
  railLabel: string,
  summary: string,
  verifierDetail: string,
  pricingSummary: string,
  extra?: Partial<Pick<ProductEntry, "slug" | "primaryUrl" | "checkoutUrl" | "checkoutLabel" | "mcpUrl">>
): ProductEntry {
  const slug = extra?.slug ?? name.toLowerCase();
  return {
    slug,
    name,
    rail,
    railLabel,
    summary,
    verifierDetail,
    pricingSummary,
    status: "Live",
    primaryUrl: extra?.primaryUrl ?? `https://${slug}.pistacks.com`,
    actionLabel: `Open ${name}`,
    ...(extra?.checkoutUrl ? { checkoutUrl: extra.checkoutUrl } : {}),
    ...(extra?.checkoutLabel ? { checkoutLabel: extra.checkoutLabel } : {}),
    ...(extra?.mcpUrl ? { mcpUrl: extra.mcpUrl } : {}),
  };
}

export const PRODUCTS: readonly ProductEntry[] = [
  appEntry(
    "ClearPO",
    "workbenches",
    "Finance, Deal & AP Audits",
    "Match supplier PDF invoices against Shopify purchase orders and 3PL warehouse receipts before paying.",
    "Flags unit-price hikes, short-shipped quantities, and landed-cost variances with ready-to-send credit claims.",
    "$19 5-Shipment Pack · $29/mo Ops · $79/mo Agency · Direct B2B invoice"
  ),
  appEntry(
    "ClearDeduct",
    "workbenches",
    "Finance, Deal & AP Audits",
    "Audit UNFI and KeHE distributor remittance deductions against your wholesale CPG invoices.",
    "Flags invalid chargebacks and short-pays and prepares dispute packets with supporting line numbers.",
    "$12/batch · $29/mo",
    {
      checkoutUrl: "https://buy.polar.sh/polar_cl_ITL1AF07zEtGfyzGfBmYHC19pYk0b07hqV0WS0MdoJM",
      checkoutLabel: "Buy one batch ($12)",
    }
  ),
  appEntry(
    "ClearBid",
    "workbenches",
    "Finance, Deal & AP Audits",
    "Check foodservice distributor invoices against contracted prices and pack sizes across restaurant locations.",
    "Catches silent pack-size substitutions, unit overcharges, and missing rebates before you pay.",
    "$29 Single-Kitchen Audit Pack · $49/mo Starter · $119/mo Firm"
  ),
  appEntry(
    "ClearDeal",
    "workbenches",
    "Finance, Deal & AP Audits",
    "Screen small-business acquisitions for SBA 7(a) debt service coverage (DSCR) and proof-of-cash continuity.",
    "Checks tax returns, bank statements, and P&L add-backs to stress-test loan coverage before LOI.",
    "$19/deal"
  ),
  appEntry(
    "ClearFiduciary",
    "workbenches",
    "Finance, Deal & AP Audits",
    "Reconcile California estate bank statements into Probate Code §§1061–1062 cash schedules.",
    "Verifies opening-to-closing cash continuity and Charges = Credits balance with in-browser PII redaction.",
    "$29/file (capped 150 pages) · Direct B2B invoice"
  ),
  appEntry(
    "ClearSPA",
    "workbenches",
    "Finance, Deal & AP Audits",
    "Reconcile distributor ship-and-debit SPA rebate claims against manufacturer EDI 849 responses and credits.",
    "Pinpoints underpaid claim lines, expired agreement codes, and approved rebates never credited.",
    "$149/month Solo · $299/month Team · Wise B2B invoice"
  ),
  {
    slug: "clearrecon",
    name: "ClearRecon",
    rail: "workbenches",
    railLabel: "Finance, Deal & AP Audits",
    status: "Live",
    primaryUrl: "https://clearrecon.pistacks.com",
    actionLabel: "Open ClearRecon",
    checkoutUrl: "https://buy.polar.sh/polar_cl_0eh5MwZZx9fTGsSoGMgkKQVzDTNADz4HV7czv0lcTgz",
    mcpUrl: "https://clearrecon.pistacks.com/mcp",
    pricingSummary: "Free 3/mo · Pro $49/mo",
    summary: "Reconcile vendor statements cent-for-cent against QuickBooks, Xero, Tally Prime, and CSV AP ledgers.",
    verifierDetail: "Matches exact references, date/FX tolerances, and split payments, then exports a vendor dispute summary.",
  },
  appEntry(
    "ClearLevel",
    "construction",
    "Construction, CRE & Payroll",
    "Compare 2 to 5 commercial subcontractor bids side by side to catch missing scope before award.",
    "Highlights exclusions, levels missing line items, drafts subcontractor RFIs, and exports formula-live Excel.",
    "$29 Single · $79 3-Pack · $49/mo Solo · $149/mo Team · Direct B2B invoice"
  ),
  appEntry(
    "ClearLease",
    "construction",
    "Construction, CRE & Payroll",
    "Compare commercial lease rent steps, CPI escalations, and CAM rules against your billed rent roll.",
    "Pinpoints the exact month and dollar amount where billed rent diverges from signed lease amendments.",
    "$29/lease · $299/building · Direct B2B invoice"
  ),
  appEntry(
    "ClearDraw",
    "construction",
    "Construction, CRE & Payroll",
    "Verify subcontractor AIA G702/G703 pay applications, change orders, retainage, and lien waivers before draw approval.",
    "Cross-checks scheduled values, stored materials, and conditional/unconditional waiver totals.",
    "$149/month for up to 12 draws · Wise B2B invoice"
  ),
  appEntry(
    "ClearRoof",
    "construction",
    "Construction, CRE & Payroll",
    "Compare roofing contractor quotes, change orders, and decking allowances before approving final payment.",
    "Spots double-billed tear-off allowances, unapproved extras, and warranty gaps in plain English.",
    "$19 homeowner · $49/mo PM · Direct B2B invoice"
  ),
  appEntry(
    "SubGuard CA",
    "construction",
    "Construction, CRE & Payroll",
    "Verify California subcontractor CSLB licenses, bonds, and workers' compensation exemptions against official state records.",
    "Flags suspended licenses, expired bonds, and SB 1455 / SB 216 workers' comp risks across your roster.",
    "Free preview · $29 One-Time Audit · $49/mo GC",
    { slug: "subguard", primaryUrl: "https://subguard.pistacks.com", mcpUrl: "https://subguard.pistacks.com/mcp" }
  ),
  appEntry(
    "WageProof",
    "construction",
    "Construction, CRE & Payroll",
    "Convert QuickBooks, Gusto, or ADP payroll exports into certified WH-347 PDFs, California DIR XML, and LCPtracker CSVs.",
    "Checks prevailing wage base + fringe rates and overtime math before you submit certified payroll.",
    "Free pre-flight · $29 Single Filing · $79/mo Contractor",
    { slug: "wageproof", primaryUrl: "https://wageproof.pistacks.com", mcpUrl: "https://wageproof.pistacks.com/mcp" }
  ),
  {
    slug: "clearinvoice-eu",
    name: "ClearInvoice EU",
    rail: "finance",
    railLabel: "EU & UK Compliance",
    status: "Live",
    primaryUrl: "https://clearinvoice.pistacks.com/setup",
    actionLabel: "View ClearInvoice setup options",
    checkoutUrl: "https://buy.polar.sh/polar_cl_niR49dFI5doEPhvP5dOo5JbJXBKqedBNQUBjt2HMhqL",
    mcpUrl: "https://clearinvoice.pistacks.com/mcp",
    pricingSummary: "Free 3 exports · $19 Pack · Pro $49/mo",
    summary: "Convert Stripe, Shopify, or PDF invoices into validated Peppol UBL, German XRechnung 3.0, and Factur-X XML.",
    verifierDetail: "41-rule EN 16931 check validates Mod-97 IBANs, VAT IDs, tax totals, and German Leitweg-ID buyer codes.",
  },
  {
    slug: "cleardpp",
    name: "ClearDPP",
    rail: "finance",
    railLabel: "EU & UK Compliance",
    status: "Live",
    primaryUrl: "https://cleardpp.pistacks.com",
    actionLabel: "Open ClearDPP",
    checkoutUrl: "https://cleardpp.pistacks.com/pricing",
    mcpUrl: "https://cleardpp.pistacks.com/mcp",
    pricingSummary: "Free check · $49 Pack · ClearDPP Pro $99/mo",
    summary: "Generate EU 2023/1542 Battery Passports, GS1 Digital Link QR codes, and W3C JSON-LD compliance files.",
    verifierDetail: "26-rule Regulation (EU) 2023/1542 check validates GTIN check digits, CN codes, energy balance, and recycled content.",
  },
  {
    slug: "clearcbam",
    name: "ClearCBAM",
    rail: "finance",
    railLabel: "EU & UK Compliance",
    status: "Live",
    primaryUrl: "https://clearcbam.pistacks.com",
    actionLabel: "Open ClearCBAM",
    checkoutUrl: "https://buy.polar.sh/polar_cl_0TLl45nKCyjbel3JcqTSnQq6nGcKSaMSOORO73leWmU",
    mcpUrl: "https://clearcbam.pistacks.com/mcp",
    pricingSummary: "Free 2/mo · $29 Pack · ClearCBAM Pro $149/mo",
    summary: "Convert factory mill certificates and customs CSVs into validated EU CBAM Registry XML declarations.",
    verifierDetail: "22-rule CBAM check validates EU EORI numbers, 8-digit CN codes, and embedded tCO2e/t emissions.",
  },
  {
    slug: "cleardora",
    name: "ClearDORA",
    rail: "finance",
    railLabel: "EU & UK Compliance",
    status: "Live",
    primaryUrl: "https://cleardora.pistacks.com",
    actionLabel: "Open DORA Register Compiler",
    checkoutUrl: "https://buy.polar.sh/polar_cl_NnpQJi8twMGRFuVQgc00G8zj0XcMu16e5Aiys11Saxo",
    mcpUrl: "https://cleardora.pistacks.com/mcp",
    pricingSummary: "Free check · $199 Filing Pass · ClearDORA Pro $149/mo",
    summary: "Compile and validate the EU DORA Register of Information as a 15-template xBRL-CSV ZIP package.",
    verifierDetail: "The 30-rule check validates ICT vendor registers against ITS (EU) 2024/2956, EBA Framework 4.0, /supplier/:token portals, and NCA hubs.",
  },
  appEntry(
    "ClearCosIng",
    "finance",
    "EU & UK Compliance",
    "Screen cosmetic formulas and supplier ingredient updates against EU CosIng Annexes II–VI concentration limits.",
    "Flags banned or over-threshold ingredients across every affected SKU before you approve a supplier blend change.",
    "$99/revision · Direct B2B invoice"
  ),
  appEntry(
    "ClearEPR",
    "finance",
    "EU & UK Compliance",
    "Audit UK packaging EPR recyclability assessments (RAM v1.1), supplier certificates, and Red/Amber/Green fee impact.",
    "Traces packaging weights to supplier evidence and exports RPD-ready Excel audit workbooks.",
    "$149/file · Wise B2B invoice"
  ),
  appEntry(
    "AbateWatch",
    "radar",
    "Sales, Territory & Commerce",
    "Track newly opened OSHA inspections, citations, and 15-working-day contest deadlines in your sales territory.",
    "Surfaces cited employers, NAICS industries, penalty amounts, and abatement due dates from public OSHA records.",
    "5 free previews · $49/mo State · $149/mo Regional",
    { slug: "abatewatch", primaryUrl: "https://abatewatch.pistacks.com", mcpUrl: "https://abatewatch.pistacks.com/mcp" }
  ),
  appEntry(
    "PracticePulse",
    "radar",
    "Sales, Territory & Commerce",
    "Find newly registered medical, dental, and behavioral health practices (CMS NPPES Type-2) in your territory.",
    "Filters weekly new clinic formations by state, taxonomy specialty, and authorized official.",
    "5 free previews · $79/mo Solo · $199/mo Regional",
    { slug: "practicepulse", primaryUrl: "https://practicepulse.pistacks.com", mcpUrl: "https://practicepulse.pistacks.com/mcp" }
  ),
  appEntry(
    "TailRadar",
    "radar",
    "Sales, Territory & Commerce",
    "Spot recent FAA aircraft ownership transfers, registration renewals, and N-number expirations near your shop.",
    "Helps maintenance shops, avionics installers, and brokers reach new aircraft owners right after transfer.",
    "8 free previews · $49/mo Shop · $149/mo Team",
    { slug: "tailradar", primaryUrl: "https://tailradar.pistacks.com", mcpUrl: "https://tailradar.pistacks.com/mcp" }
  ),
  appEntry(
    "DemurrageGuard",
    "radar",
    "Sales, Territory & Commerce",
    "Audit ocean detention and demurrage invoices against FMC 46 CFR Part 541 billing-window and mandatory-element rules.",
    "Flags late-issued bills and missing Part 541 disclosures and drafts citation-backed carrier fee disputes.",
    "Free check · $29 5-Pack · $49/mo Pro",
    { slug: "demurrageguard", primaryUrl: "https://demurrageguard.pistacks.com", mcpUrl: "https://demurrageguard.pistacks.com/mcp" }
  ),
  appEntry(
    "Prop 65 Watch",
    "radar",
    "Sales, Territory & Commerce",
    "Audit e-commerce product pages for California Prop 65 2028 short-form warning compliance and OAG 60-day notices.",
    "Flags generic pre-2025 short-form warnings missing chemical names ahead of the Jan 1, 2028 deadline.",
    "$79/mo Brand · $249/mo Agency · $790/yr Annual · Wise B2B invoice",
    { slug: "prop65watch", primaryUrl: "https://prop65watch.pistacks.com" }
  ),
  appEntry(
    "RecallShield",
    "radar",
    "Sales, Territory & Commerce",
    "Screen reseller and retail inventory CSVs against active CPSC consumer product and FDA recall notices.",
    "Matches UPCs, model numbers, and product titles before recalled stock gets listed or shipped.",
    "Free batch preview · $19 Single Audit · $49/mo Pro",
    { slug: "recallshield", primaryUrl: "https://recallshield.pistacks.com", mcpUrl: "https://recallshield.pistacks.com/mcp" }
  ),
  appEntry(
    "CertVault",
    "radar",
    "Sales, Territory & Commerce",
    "Verify US state resale certificate reciprocity and drop-shipment rules before exempting wholesale Shopify buyers.",
    "Catches strict-state resale traps (CA, NY, FL, LA, HI) and prepares tax-exemption review notes.",
    "5 free checks · $19/mo Starter · $59/mo Growth",
    { slug: "certvault", primaryUrl: "https://certvault.pistacks.com", mcpUrl: "https://certvault.pistacks.com/mcp" }
  ),
  appEntry(
    "TikAppeal",
    "radar",
    "Sales, Territory & Commerce",
    "Check your supplier invoices, authorization letters, and tracking proof for mismatches before filing a TikTok Shop appeal.",
    "Catches date, entity-name, quantity, and AHR severity mismatches before you burn one of your two appeal attempts.",
    "Free triage · $39 Single Case · $79/mo Seller",
    { slug: "tikappeal", primaryUrl: "https://tikappeal.pistacks.com", mcpUrl: "https://tikappeal.pistacks.com/mcp" }
  ),
  appEntry(
    "ClearCatalog",
    "monday",
    "monday.com, Shopify & Dev",
    "Compare two Shopify or e-commerce catalog CSVs during a store migration or agency handover.",
    "Catches missing variants, duplicate SKUs, price drift, and broken URL handles with an import-ready repair CSV.",
    "Lifetime license · $19 Solo / $149 Agency",
    {
      checkoutUrl: "https://buy.polar.sh/polar_cl_Gz7KtX0d4SmhRht7dndfGVIDMQwPQlkYD3ppU4YFR2G",
      checkoutLabel: "Buy Solo ($149)",
    }
  ),
  {
    slug: "clearapprove-monday",
    name: "ClearApprove for monday.com",
    rail: "monday",
    railLabel: "monday.com, Shopify & Dev",
    status: "Live · Submitted to monday.com Marketplace",
    primaryUrl: "https://clearapprove.pistacks.com",
    actionLabel: "Open ClearApprove",
    pricingSummary: "Free <=3 seats · $19-$79/mo",
    summary: "Multi-step invoice and document approvals inside monday.com boards with budget checks and tamper-evident sign-off logs.",
    verifierDetail: "Previews routing rules on sample board items before saving and checks attached invoice totals against budget columns.",
  },
  {
    slug: "clearcast-monday",
    name: "ClearCast for monday.com",
    rail: "monday",
    railLabel: "monday.com, Shopify & Dev",
    status: "Live · monday.com App",
    primaryUrl: "https://clearcast.pistacks.com",
    actionLabel: "Open ClearCast",
    pricingSummary: "Free <=3 seats · $19-$79/mo",
    summary: "Write subitem rollups and cross-board calculations into real monday.com number columns that native Dashboards and Automations can use.",
    verifierDetail: "Shows a 10-item Before/After preview before applying updates and keeps board totals synced automatically.",
  },
  {
    slug: "clearintake",
    name: "ClearIntake",
    rail: "monday",
    railLabel: "monday.com, Shopify & Dev",
    status: "Live · monday.com",
    primaryUrl: "https://clearintake.pistacks.com",
    actionLabel: "Open ClearIntake",
    checkoutUrl: "https://buy.polar.sh/polar_cl_mJ5YtqOeCwqaTJnhyWhUU8ytjw4eSZmUc1Yil2IARYc",
    mcpUrl: "https://clearintake.pistacks.com/mcp",
    pricingSummary: "Free 5 portals · Pro $49/mo",
    summary: "Create no-login client upload links that check tax IDs, IBANs, and bank statement date ranges the moment a client uploads.",
    verifierDetail: "Checks US EIN, EU VAT, Mod-97 IBAN, Indian GSTIN/PAN, and missing statement months before notifying your team.",
  },
  {
    slug: "clearsync",
    name: "ClearSync",
    rail: "monday",
    railLabel: "monday.com, Shopify & Dev",
    status: "Live · Shopify & monday",
    primaryUrl: "https://clearsync.pistacks.com",
    actionLabel: "Open ClearSync",
    checkoutUrl: "https://buy.polar.sh/polar_cl_2PccnLS0X1AW8d6YNxXfngaRg2EQoUz1FCln132JtFh",
    mcpUrl: "https://clearsync.pistacks.com/mcp",
    pricingSummary: "Free 250 rows · $15 Clean-Pack · Pro $39/mo",
    summary: "Clean messy supplier spreadsheets into duplicate-free Shopify product imports and monday.com board updates.",
    verifierDetail: "Normalizes drifted column headers, currencies, and units across 5,000 rows without overwriting protected fields.",
  },
  {
    slug: "clearsheet-mcp",
    name: "ClearSheet MCP",
    rail: "agents",
    railLabel: "monday.com, Shopify & Dev",
    status: "Live",
    primaryUrl: "https://clearsheet.pistacks.com",
    actionLabel: "Open ClearSheet Workbook Compiler",
    checkoutUrl: "https://buy.polar.sh/polar_cl_nQPtlPd2Yfnh5jXgud3w40IdkbroAqFWbrcL22pDYzD",
    checkoutLabel: "Buy 500 credits for $10",
    clawHubUrl: "https://clawhub.ai/nsangwan/skills/clearsheet-mcp",
    mcpUrl: "https://clearsheet.pistacks.com/mcp",
    pricingSummary: "100 free credits · $10 / 500 or $29 / 2,000 credits",
    summary: "Compile structured tables and formulas into error-checked Excel (.xlsx) workbooks and SVG charts from the web or API.",
    verifierDetail: "Evaluates every formula and catches #REF!, #DIV/0!, #VALUE!, and circular references before generating the .xlsx file.",
  },
  {
    slug: "agentready",
    name: "AgentReady",
    rail: "agents",
    railLabel: "monday.com, Shopify & Dev",
    status: "Live",
    primaryUrl: "https://agentready.pistacks.com",
    actionLabel: "Open AgentReady",
    checkoutUrl: "https://buy.polar.sh/polar_cl_1fmaBRsouwWWV63Cnj7PH6WjH7gncyPkGtsPM1SE7ps",
    mcpUrl: "https://agentready.pistacks.com/mcp",
    pricingSummary: "Free Scan · $19 Fix-Pack · AgentReady Pro $99/mo",
    summary: "Scan any website for AI search and agent discoverability and generate ready-to-publish llms.txt, structured data, and robots.txt files.",
    verifierDetail: "Checks robots.txt crawler rules, llms.txt links, JSON-LD schema health, and API discovery endpoints.",
  },
  {
    slug: "clearexport-jira",
    name: "ClearExport for Jira",
    rail: "atlassian",
    railLabel: "Atlassian Cloud Apps",
    status: "Marketplace Review · Runs on Atlassian",
    primaryUrl: "https://clearexport.pistacks.com",
    actionLabel: "Read Jira Export Docs",
    pricingSummary: "Free <=10u · $0.50-$0.02/u",
    summary: "Export Jira Cloud issues, sprint changelogs, and SLA metrics to clean CSV/XLSX reports inside Atlassian Cloud.",
    verifierDetail: "Runs inside Atlassian Forge with strict JQL validation and zero data leaving your Atlassian site.",
  },
  {
    slug: "clearsearch-confluence",
    name: "ClearSearch for Confluence",
    rail: "atlassian",
    railLabel: "Atlassian Cloud Apps",
    status: "Runs on Atlassian",
    primaryUrl: "https://clearsearch.pistacks.com",
    actionLabel: "Read Confluence Search Docs",
    pricingSummary: "Free <=10u · $0.50-$0.02/u",
    summary: "Turn plain-English Confluence questions into tested CQL search filters across spaces, labels, and stale pages.",
    verifierDetail: "Runs inside Atlassian Forge with live search preview and zero external network calls.",
  },
  {
    slug: "clearscript-jira",
    name: "ClearScript for Jira",
    rail: "atlassian",
    railLabel: "Atlassian Cloud Apps",
    status: "Runs on Atlassian",
    primaryUrl: "https://clearscript.pistacks.com",
    actionLabel: "Read Jira Workflow Docs",
    pricingSummary: "Free <=10u · $0.50-$0.02/u",
    summary: "Build Jira workflow validators, conditions, and calculated fields from plain English without maintaining Groovy scripts.",
    verifierDetail: "Tests expressions against real Jira issue keys inside Atlassian Forge before activation.",
  },
  {
    slug: "clearmark-confluence",
    name: "ClearMark for Confluence",
    rail: "atlassian",
    railLabel: "Atlassian Cloud Apps",
    status: "Runs on Atlassian",
    primaryUrl: "https://clearmark.pistacks.com",
    actionLabel: "Read Confluence Markdown Docs",
    pricingSummary: "Free <=10u · $0.50-$0.02/u",
    summary: "Import Markdown folders and edit GitHub-Flavored Markdown side-by-side inside Confluence Cloud.",
    verifierDetail: "Previews page trees, tables, and code blocks inside Atlassian Forge with zero external egress.",
  },
  {
    slug: "cleartest-jira",
    name: "ClearTest for Jira",
    rail: "atlassian",
    railLabel: "Atlassian Cloud Apps",
    status: "Runs on Atlassian",
    primaryUrl: "https://cleartest.pistacks.com",
    actionLabel: "Read Jira QA Docs",
    pricingSummary: "Free <=10u · $0.50-$0.02/u",
    summary: "Manage lightweight test runs and import JUnit, Playwright, or Vitest CI reports directly into Jira issues.",
    verifierDetail: "Groups duplicate CI failures inside Atlassian Forge before creating linked Jira defect tickets.",
  },
  {
    slug: "clearbudget-jira",
    name: "ClearBudget for Jira",
    rail: "atlassian",
    railLabel: "Atlassian Cloud Apps",
    status: "Runs on Atlassian",
    primaryUrl: "https://clearbudget.pistacks.com",
    actionLabel: "Read Jira Budget Docs",
    pricingSummary: "Free <=10u · $0.50-$0.02/u",
    summary: "Track project cost rollups, role rate cards, and burn forecasts directly from native Jira worklogs.",
    verifierDetail: "Computes worklog cost rollups strictly inside Atlassian Forge so hourly rates stay inside your tenant.",
  },
  {
    slug: "clearlabels-confluence",
    name: "ClearLabels for Confluence",
    rail: "atlassian",
    railLabel: "Atlassian Cloud Apps",
    status: "Runs on Atlassian",
    primaryUrl: "https://clearlabels.pistacks.com",
    actionLabel: "Read Confluence Label Docs",
    pricingSummary: "Free <=10u · $0.50-$0.02/u",
    summary: "Rename, merge, and clean up duplicate Confluence labels in bulk with a preview and 1-click undo.",
    verifierDetail: "Snapshots previous page labels inside Atlassian Forge storage for instant rollback.",
  },
  {
    slug: "apify-ats-jobs",
    name: "ATS Jobs Extractor",
    rail: "apify",
    railLabel: "Apify Data Extractors",
    status: "Apify Store",
    primaryUrl: "https://apify.com/pistack/ats-jobs-extractor",
    actionLabel: "Open on Apify Store",
    pricingSummary: "Pay-Per-Event",
    summary: "Extract structured job listings, salary bands, and locations from Greenhouse, Lever, Ashby, and Workable boards.",
    verifierDetail: "Normalizes public ATS JSON feeds into clean CSV/JSON datasets with strict run-budget caps.",
  },
  {
    slug: "apify-company-enricher",
    name: "Company Contact & Tech Stack Enricher",
    rail: "apify",
    railLabel: "Apify Data Extractors",
    status: "Apify Store",
    primaryUrl: "https://apify.com/pistack/company-contact-tech-enricher",
    actionLabel: "Open on Apify Store",
    pricingSummary: "Pay-Per-Event",
    summary: "Extract public business contact channels, social links, and detected web technologies from company domains.",
    verifierDetail: "Fast HTTP extraction with clean domain deduplication and structured JSON/CSV output.",
  },
  {
    slug: "apify-shopify-catalog",
    name: "Shopify Store Catalog & Pricing Scraper",
    rail: "apify",
    railLabel: "Apify Data Extractors",
    status: "Apify Store",
    primaryUrl: "https://apify.com/pistack/shopify-catalog-scraper",
    actionLabel: "Open on Apify Store",
    pricingSummary: "Pay-Per-Event",
    summary: "Export normalized product variants, SKUs, compare-at prices, and stock status from public Shopify storefronts.",
    verifierDetail: "Deduplicates paginated storefront variants into ready-to-analyze CSV/JSON tables.",
  },
  {
    slug: "apify-website-markdown",
    name: "Website to Clean Markdown Crawler",
    rail: "apify",
    railLabel: "Apify Data Extractors",
    status: "Apify Store",
    primaryUrl: "https://apify.com/pistack/website-markdown-crawler",
    actionLabel: "Open on Apify Store",
    pricingSummary: "Pay-Per-Event",
    summary: "Convert documentation sites and help centers into clean Markdown stripped of navigation and cookie banners.",
    verifierDetail: "Honors robots.txt rules and canonical URLs to produce clean, duplicate-free Markdown.",
  },
  {
    slug: "apify-appstore-intel",
    name: "iOS App Store Reviews Extractor",
    rail: "apify",
    railLabel: "Apify Data Extractors",
    status: "Apify Store",
    primaryUrl: "https://apify.com/pistack/appstore-intel-scraper",
    actionLabel: "Open on Apify Store",
    pricingSummary: "Pay-Per-Event",
    summary: "Collect public iOS App Store release notes, rating distributions, and multi-country user reviews.",
    verifierDetail: "Lightweight HTTP extraction across App Store country storefronts.",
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
];

export const PUBLIC_PRODUCTS: readonly ProductEntry[] = PRODUCTS.filter((p) => !p.privatePreview);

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
      "Validate EN 16931 invoices (41 rules including Mod-97 IBAN and German Leitweg-ID) and compile Stripe/Shopify/JSON payloads into Peppol UBL 2.1, XRechnung 3.0 CII, or Factur-X Hybrid PDF/A-3.",
  },
  {
    id: "clearrecon-mcp",
    registryName: "io.github.nsangwan/clearrecon",
    name: "ClearRecon AP Reconciliation MCP Server",
    transport: "streamable-http",
    endpoint: "https://clearrecon.pistacks.com/mcp",
    discovery: "https://clearrecon.pistacks.com/.well-known/mcp.json",
    purpose:
      "Reconcile supplier statements against AP ledgers (Tally, Xero, QuickBooks, CSV) and generate structured variance summaries from Claude, Cursor, or financial agents.",
  },
  {
    id: "agentready-mcp",
    registryName: "io.github.nsangwan/agentready",
    name: "AgentReady Domain & MCP Readiness Server",
    transport: "streamable-http",
    endpoint: "https://agentready.pistacks.com/mcp",
    discovery: "https://agentready.pistacks.com/.well-known/mcp.json",
    purpose:
      "Audit any B2B domain for AI-agent discoverability (llms.txt, /.well-known/mcp.json, JSON-LD, robots.txt AI crawler rules) and generate ready-to-publish discovery files.",
  },
  {
    id: "clearintake-mcp",
    registryName: "io.github.nsangwan/clearintake",
    name: "ClearIntake Document Checksum Verifier MCP Server",
    transport: "streamable-http",
    endpoint: "https://clearintake.pistacks.com/mcp",
    discovery: "https://clearintake.pistacks.com/.well-known/mcp.json",
    purpose:
      "Validate Indian Mod-36 GSTIN, PAN structure, US EIN, EU VAT prefixes, ISO 13616 Mod-97 IBANs, and contiguous multi-month bank statement date ranges.",
  },
  {
    id: "clearsync-mcp",
    registryName: "io.github.nsangwan/clearsync",
    name: "ClearSync Catalog & Board Normalizer MCP Server",
    transport: "streamable-http",
    endpoint: "https://clearsync.pistacks.com/mcp",
    discovery: "https://clearsync.pistacks.com/.well-known/mcp.json",
    purpose:
      "Normalize drifted supplier CSV/spreadsheet headers into 5,000-row SKU-deduplicated upsert pipelines for Shopify productSet JSONL/CSV and monday.com boards.",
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
      "Run 26 Regulation (EU) 2023/1542 battery passport checks, validate GS1 Digital Link QR URIs & Mod-10 GTINs, check Article 77 scope/CN codes, and compile tiered JSON-LD passports.",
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
      "3-way reconciliation for Shopify purchase orders, supplier PDF/Excel/CSV invoices, and 3PL warehouse receipts across 8 currencies (USD, EUR, GBP, AUD, SGD, NZD, CAD, CHF). Flags price/quantity variances, allocates landed freight/duty costs per saleable unit, and drafts cited supplier credit claims.",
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
      "US commercial GC subcontractor bid leveling sheet. Compares 2 to 5 subcontractor bids line by line, computes median or high plug numbers for missing scope, cites exclusion footnotes, drafts subcontractor RFIs, and exports formula-live Excel (.xlsx) matrices.",
    tools: ["level_subcontractor_bids", "apply_bid_scope_override", "draft_subcontractor_rfi"],
  },
  {
    id: "clearcatalog",
    name: "ClearCatalog — Shopify & Ecommerce Catalog Handover Auditor",
    transport: "streamable-http",
    endpoint: "https://clearcatalog.pistacks.com/mcp",
    discovery: "https://clearcatalog.pistacks.com/.well-known/mcp/server-card.json",
    serverCard: "https://clearcatalog.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://clearcatalog.pistacks.com/llms.txt",
    websiteUrl: "https://clearcatalog.pistacks.com",
    purpose:
      "Catalog migration handover and SKU auditor for Shopify, WooCommerce, Magento, and BigCommerce CSV exports. Detects missing variants, duplicate SKUs, silent size merges, price/inventory drift, image swaps, and safe 301 handle redirects.",
    tools: ["compare_catalog_exports", "inspect_catalog_skus"],
  },
  {
    id: "clearlease",
    name: "ClearLease — Commercial Lease vs. Rent Roll Reconciliation",
    transport: "streamable-http",
    endpoint: "https://clearlease.pistacks.com/mcp",
    discovery: "https://clearlease.pistacks.com/.well-known/mcp.json",
    serverCard: "https://clearlease.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://clearlease.pistacks.com/llms.txt",
    websiteUrl: "https://clearlease.pistacks.com",
    purpose:
      "Commercial lease-to-rent-roll audit tool. Compares lease base rent, step schedules, annual percentage escalations, free-rent concessions, amendment precedence, and CPI clauses against billed rent rolls to pinpoint the first divergence month and dollar variance.",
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
      "EU CosIng Annex II–VI substance lookup and supplier blend revision concentration auditor for cosmetic formulations (EU Regulation 1223/2009).",
    tools: ["lookup_cosing_substance", "audit_supplier_revision"],
  },
  {
    id: "clearfiduciary",
    name: "ClearFiduciary — California Estate Cash Reconciliation & Probate §§1061–1062",
    transport: "streamable-http",
    endpoint: "https://clearfiduciary.pistacks.com/mcp",
    discovery: "https://clearfiduciary.pistacks.com/.well-known/mcp/server-card.json",
    serverCard: "https://clearfiduciary.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://clearfiduciary.pistacks.com/llms.txt",
    websiteUrl: "https://clearfiduciary.pistacks.com",
    purpose:
      "California decedent estate cash reconciliation (Probate Code §§1061–1062), continuity verification, and redaction leak scanning. $29/file (up to 150 pages). Draft review only; excludes trusts, conservatorships, brokerage sales/reinvestments, in-kind distributions, legal or tax advice, and court certification.",
    tools: ["list_sample_estate", "check_redaction_leaks", "reconcile_estate_cash_ledger"],
  },
  {
    id: "cleardraw",
    name: "ClearDraw — Pre-Draw AIA G702/G703 Reconciliation",
    transport: "streamable-http",
    endpoint: "https://cleardraw.pistacks.com/mcp",
    discovery: "https://cleardraw.pistacks.com/.well-known/mcp/server-card.json",
    serverCard: "https://cleardraw.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://cleardraw.pistacks.com/llms.txt",
    websiteUrl: "https://cleardraw.pistacks.com",
    purpose:
      "Pre-draw reconciliation for subcontractor AIA G702/G703 pay applications: contract authority & change orders, math controls, stored-materials lot inventory, cash timing, lien waiver variance, and grounded clarification drafts.",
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
      "California CSLB subcontractor license, $25k bond, SB 1455 workers' comp exemption, SB 216 high-risk trade, and LLC $100k worker bond audit tool backed by the official 245,863-row CSLB Master License snapshot.",
    tools: ["audit_ca_subcontractor_roster", "check_ca_cslb_license"],
  },
  {
    id: "clearepr",
    registryName: "com.pistacks.clearepr/clearepr",
    name: "ClearEPR — UK Packaging EPR RAM v1.1 & Supplier Evidence Auditor",
    transport: "streamable-http",
    endpoint: "https://clearepr.pistacks.com/mcp",
    discovery: "https://clearepr.pistacks.com/.well-known/mcp/server-card.json",
    serverCard: "https://clearepr.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://clearepr.pistacks.com/llms.txt",
    websiteUrl: "https://clearepr.pistacks.com",
    purpose:
      "UK packaging EPR (pEPR) RAM v1.1 reconciliation, supplier certificate evidence gap auditing, modulated fee savings estimates, RPD CSV export, and supplier follow-up drafts.",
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
      "Special Pricing Agreement (SPA) rebate reconciliation for electrical and industrial distributors. Matches submitted claims CSVs against manufacturer EDI 849 or CSV responses and credit memos, flagging short pays, expired SPAs, duplicates, and unapplied credits.",
    tools: ["list_sample_spa", "reconcile_spa"],
  },
  {
    id: "clearcast-monday",
    registryName: "io.github.nsangwan/clearcast-monday",
    name: "ClearCast for monday.com — Cross-Board Formula & Rollup Sync",
    transport: "streamable-http",
    endpoint: "https://clearcast.pistacks.com/mcp",
    discovery: "https://clearcast.pistacks.com/.well-known/mcp/server-card.json",
    serverCard: "https://clearcast.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://clearcast.pistacks.com/llms.txt",
    websiteUrl: "https://clearcast.pistacks.com",
    purpose:
      "monday.com cross-board formula and subitem rollup compiler with a 10-item Before/After diff preview.",
    tools: ["compile_monday_formula", "list_formula_templates"],
  },
  {
    id: "clearapprove-monday",
    registryName: "io.github.nsangwan/clearapprove-monday",
    name: "ClearApprove for monday.com — Approval Routing & Audit Trail",
    transport: "streamable-http",
    endpoint: "https://clearapprove.pistacks.com/mcp",
    discovery: "https://clearapprove.pistacks.com/.well-known/mcp.json",
    serverCard: "https://clearapprove.pistacks.com/.well-known/mcp/server-card.json",
    llmsTxt: "https://clearapprove.pistacks.com/llms.txt",
    websiteUrl: "https://clearapprove.pistacks.com",
    purpose:
      "Multi-stage approval routing and sign-off audit log for monday.com workspaces.",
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
