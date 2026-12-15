export const ATLASSIAN_PARTNER_STATUS = "PiStack is a verified Atlassian Marketplace Partner.";

export interface AtlassianSiteSpec {
  readonly host: string;
  readonly name: string;
  readonly product: "Jira Cloud" | "Confluence Cloud";
  readonly headline: string;
  readonly summary: string;
  readonly modules: readonly string[];
  readonly workflows: readonly { title: string; detail: string }[];
  readonly scopes: readonly string[];
}

export const ATLASSIAN_HOST_SITES: Record<string, AtlassianSiteSpec> = {
  "clearmark.pistacks.com": {
    host: "clearmark.pistacks.com",
    name: "ClearMark for Confluence",
    product: "Confluence Cloud",
    headline: "Bulk Markdown & ZIP Import, Split-Pane GFM Editor, and Native Markdown Macros for Confluence Cloud.",
    summary:
      "ClearMark runs 100% inside Atlassian Forge with zero external egress, letting engineering and documentation teams import nested Markdown repositories (.md / .zip) into Confluence page trees, round-trip GFM Markdown <-> Confluence ADF without formatting corruption, and embed live Markdown blocks.",
    modules: [
      "Global Bulk Markdown & .zip Page-Tree Importer / Space Exporter",
      "Space-Scoped Markdown Repository Sync Workspace",
      "Single-Page Split-Pane GFM <-> Confluence ADF Editor",
      "Embeddable Confluence Markdown Block Macro",
    ],
    workflows: [
      {
        title: "1. Drop a .md File or Nested .zip Archive",
        detail:
          "Preview the target Confluence parent page hierarchy, automatic heading/table/code-fence conversion, and relative link rewriting before creating or updating pages.",
      },
      {
        title: "2. Inspect the Deterministic ADF Dry-Run Preview",
        detail:
          "ClearMark validates GFM tables, fenced code blocks, task lists, and callouts against Confluence Atlassian Document Format (ADF) schemas before writing any page revision.",
      },
      {
        title: "3. Zero-Egress Commit & One-Click .md Export",
        detail:
          "All conversions execute inside Atlassian's Forge runtime and browser sandbox with zero external network calls, preserving Runs on Atlassian data residency.",
      },
    ],
    scopes: ["read:page:confluence", "write:page:confluence", "read:space:confluence", "storage:app"],
  },
  "cleartest.pistacks.com": {
    host: "cleartest.pistacks.com",
    name: "ClearTest for Jira",
    product: "Jira Cloud",
    headline: "Lightweight Test Cases, Execution Runs, JUnit/Playwright CI Report Import, and Release Traceability for Jira Cloud.",
    summary:
      "ClearTest gives engineering and QA teams fast, zero-egress test management directly inside Jira projects and issue panels — importing JUnit XML, Playwright, and Vitest/Jest CI reports, tracking pass/fail runs, and filing linked Jira defects in one click without heavyweight enterprise bloat.",
    modules: [
      "Jira Project QA Workspace (Test Cases, Suites & Execution Runs)",
      "Client-Side JUnit XML / Playwright / Jest CI Report Importer",
      "Jira Issue Coverage & Linked Execution Panel",
      "Release Traceability Matrix & CSV Sign-Off Export",
    ],
    workflows: [
      {
        title: "1. Link Test Cases or Drop a CI JUnit/JSON Report",
        detail:
          "Author structured test steps directly on Jira stories or drop a JUnit XML / Playwright report from GitHub Actions, GitLab CI, or Jenkins.",
      },
      {
        title: "2. Verify Failed Assertions Before Filing Defects",
        detail:
          "ClearTest parses stack traces and test durations deterministically, grouping duplicate failures so you preview exact linked defects before creating Jira bugs.",
      },
      {
        title: "3. Export Release Traceability Inside Atlassian Forge",
        detail:
          "All test cases, run histories, and CI summaries live in Forge storage with zero external servers and progressive per-seat Atlassian Marketplace billing.",
      },
    ],
    scopes: ["read:jira-work", "write:jira-work", "storage:app"],
  },
  "clearbudget.pistacks.com": {
    host: "clearbudget.pistacks.com",
    name: "ClearBudget for Jira",
    product: "Jira Cloud",
    headline: "Real-Time Project Cost Tracking, Role Rate Cards, Fixed Expenses, and Burn-Rate Forecasting off Native Jira Worklogs.",
    summary:
      "ClearBudget turns existing Jira Cloud worklogs, epics, and sprint estimates into penny-accurate project cost rollups and burn-rate forecasts — running 100% on Atlassian Forge with zero financial data leaving your Atlassian tenant.",
    modules: [
      "Jira Project Budget Dashboard, Burn Chart & Variance Alerts",
      "Role / Assignee Hourly Rate Cards & Fixed Expense Ledger",
      "Cross-Project Portfolio Cost Overview",
      "Finance-Ready CSV & Excel Cost Rollup Exporter",
    ],
    workflows: [
      {
        title: "1. Set Project Budget Baseline & Role Rate Cards",
        detail:
          "Define labor rates by role or assignee plus fixed vendor/cloud expenses for any Jira project without exporting sensitive payroll rates to third-party SaaS servers.",
      },
      {
        title: "2. Deterministic Integer-Cent Worklog Rollup",
        detail:
          "ClearBudget aggregates native Jira worklog seconds against effective rate dates using integer-cent arithmetic across Epics, Sprints, and Components.",
      },
      {
        title: "3. Forecast Burn & Export Finance Ledgers",
        detail:
          "Spot budget overruns early from remaining story/time estimates and download audit-ready CSV/XLSX cost statements directly from Jira.",
      },
    ],
    scopes: ["read:jira-work", "read:jira-user", "storage:app"],
  },
  "clearlabels.pistacks.com": {
    host: "clearlabels.pistacks.com",
    name: "ClearLabels for Confluence",
    product: "Confluence Cloud",
    headline: "Bulk Label Rename, Merge, Typo Hygiene, Dry-Run CQL Previews, and One-Click Undo for Confluence Cloud.",
    summary:
      "ClearLabels lets Confluence administrators and knowledge managers clean up sprawling label taxonomies across hundreds of pages — detecting near-duplicate typos, previewing every affected page via CQL dry-run, and recording reversible undo snapshots inside Atlassian Forge.",
    modules: [
      "Site-Wide & Space-Scoped Label Inventory & Usage Histogram",
      "Automatic Near-Duplicate & Case/Hyphen Typo Detector",
      "Dry-Run CQL Bulk Rename, Merge, Add & Remove Workbench",
      "Reversible Batch Audit Log with One-Click Undo",
    ],
    workflows: [
      {
        title: "1. Audit Space or Site Label Entropy",
        detail:
          "Scan Confluence spaces to surface orphan single-use tags and near-duplicate variants (for example, q4-roadmap vs q4_roadmap) sorted by page count.",
      },
      {
        title: "2. Inspect the Affected-Page Dry-Run Diff",
        detail:
          "Preview the exact list of Confluence pages and before/after label sets matched by your CQL filter before any bulk mutation runs.",
      },
      {
        title: "3. Execute in Forge & Undo Anytime",
        detail:
          "Every batch operation stores a pre-change label snapshot in Forge storage so admins can roll back an entire merge or removal in one click.",
      },
    ],
    scopes: ["read:page:confluence", "write:page:confluence", "read:label:confluence", "write:label:confluence", "storage:app"],
  },
};
