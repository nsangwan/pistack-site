import { SELF } from "cloudflare:test";
import { Buffer } from "node:buffer";
import { expect, it } from "vitest";
import { readParts } from "./workbook";

const origin = "https://pistacks.com";
const path = "/services/billing-leakage-audit";
const sample = "/samples/clearrenewal-leakage-audit-sample.xlsx";

it("offers a fixed-price audit, redacted scope check and synthetic proof", async () => {
  const response = await SELF.fetch(origin + path);
  expect(response.status).toBe(200);
  const html = await response.text();
  for (const text of [
    "within 48 hours of receiving the contracts and matching billing records", "delete your files", "or guarantee recovery",
    "fictional example", "$399", "$20,700", "$1,725", "$2,400",
    "How to protect customer data", "Remove customer names, emails and bank details",
    `download href="${sample}"`,
  ]) expect(html).toContain(text);
  expect(html).not.toContain("invoice or reference number");
});

it("leads with free scoping and adjacent workbook proof before the invoice request", async () => {
  const html = await (await SELF.fetch(origin + path)).text();
  const hero = html.split('<section class="hero')[1].split("</section>")[0];
  expect(hero).toContain("Start with your work email. No files, login credentials or upfront payment are required.");
  expect(hero).toContain("Within 24 hours, we’ll email a redacted scope for review.");
  expect(hero).toContain("$399 Wise B2B invoice</strong> only after you approve the scope.");
  expect(html.indexOf("Already scoped?")).toBeGreaterThan(html.indexOf(hero) + hero.length);
  const row = hero.split('<div class="renewal-actions">')[1].split("</div>")[0];
  const links = row.match(/<a [^>]+>[^<]+<\/a>/g)!;
  expect(links).toHaveLength(2);
  const [scope, proof] = links;
  expect(scope).not.toContain("btn-primary");
  expect(scope).not.toContain("btn-signal");
  expect(scope).toContain("Request free scope check");
  expect(scope).toContain('href="#scope-intake"');
  const fallback = hero.split(">Or email nitin@pistacks.com directly")[0].split("<a ").pop()!;
  const mail = new URL(/href="([^"]+)"/.exec(fallback)![1].replaceAll("&amp;", "&"));
  expect(mail.protocol + mail.pathname).toBe("mailto:nitin@pistacks.com");
  expect(mail.searchParams.get("subject")).toBe("ClearRenewal — Free 1-Contract Scope Check");
  expect(mail.searchParams.get("body")).toContain("1 redacted contract and the matching CSV column headers");
  expect(scope).not.toMatch(/upgrade_click|data-ops-upgrade|proof_click/);
  expect(proof).toContain(`download href="${sample}"`);
  expect(proof).toContain('data-ops-stage="proof_click" data-ops-context="clearrenewal:sample_workbook"');
  expect(proof).not.toMatch(/lead_intent|upgrade_click|data-ops-upgrade|data-ops-lead/);
});

it("shows uncached instructions after checkout", async () => {
  const response = await SELF.fetch(origin + path + "?checkout=success");
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  const banner = (await response.text()).split('<section class="hero')[0];
  for (const text of ["Next step after checkout", "1–5 redacted", "Stripe or Chargebee", "invoice or reference number",
    "mailto:nitin@pistacks.com", "48-hour clock starts once intake is complete"]) {
    expect(banner).toContain(text);
  }
});

it("serves the audit alias directly and preserves checkout state", async () => {
  for (const query of ["", "?checkout=success"]) {
    const response = await SELF.fetch(origin + "/services/clearrenewal-audit" + query, { redirect: "manual" });
    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toContain(`rel="canonical" href="${origin}${path}"`);
    expect(html.includes("Next step after checkout")).toBe(Boolean(query));
  }
});

it("links the canonical audit from services and the sitemap", async () => {
  const hub = "https://hub.pistacks.com";
  const home = await (await SELF.fetch(hub)).text();
  expect(home.split('id="services"')[1].split("</section>")[0]).toContain(`href="${path}">View audit scope and sample`);
  const sitemap = await (await SELF.fetch(hub + "/sitemap.xml")).text();
  expect(sitemap).toContain(`<loc>${hub}${path}</loc>`);
});

it("serves an intact audit workbook with reconciled formulas and no cached errors", async () => {
  const response = await SELF.fetch(origin + sample);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  const parts = readParts(Buffer.from(await response.arrayBuffer()));
  for (const name of ["Executive_Summary", "Contract_Terms", "Billing_CSV_Match", "Remediation_Checklist"]) {
    expect(parts.get("xl/workbook.xml")).toContain(`name="${name}"`);
  }
  expect(parts.get("xl/tables/table1.xml")).toContain('ref="A1:J6"');
  const [summary, terms, match, steps] = [1, 2, 3, 4].map(i => parts.get(`xl/worksheets/sheet${i}.xml`)!);
  const xml = [summary, terms, match, steps].join("");
  expect(xml).not.toMatch(/t="e"|#REF!|#DIV\/0!|#VALUE!|#NAME\?|NaN/);
  expect(xml.match(/<f>/g)).toHaveLength(51);
  expect(xml.match(/<f>[^<]+<\/f><v>[^<]+<\/v>/g)).toHaveLength(51);
  const values = (sheet: string, col: string) =>
    [...sheet.matchAll(new RegExp(`<c r="${col}\\d+"[^>]*>(?:<f>[^<]+</f>)?<v>([^<]+)</v>`, "g"))].map(m => m[1]);
  for (let i = 1; i <= 5; i++) {
    for (const sheet of [terms, match, steps]) expect(sheet).toContain(`CONTRACT-SYN-00${i}`);
  }
  expect(values(match, "E").slice(0, 5).map(Number)).toEqual([200000, 135000, 240000, 100000, 150000]);
  expect(values(match, "H").map(Number)).toEqual([100, 675, 600, 350, 0]);
  expect(values(match, "I").map(Number)).toEqual([1200, 8100, 7200, 4200, 0]);
  expect(values(match, "J")).toEqual(["Leakage", "Leakage", "Leakage", "Leakage", "Matched"]);
  expect(values(match, "L").map(Number)).toEqual([0, 0, 2400, 0, 0]);
  expect(values(summary, "B").map(Number)).toEqual([119700, 99000, 1725, 20700, 2400, 4, 1, 0]);
  for (const fn of ["SUM", "SUMIF", "COUNTIF"]) expect(summary).toContain(`<f>${fn}(`);
});
