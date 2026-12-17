import { SELF } from "cloudflare:test";
import { Buffer } from "node:buffer";
import { readParts } from "./workbook";
import { expect, it } from "vitest";

const origin = "https://pistacks.com";
const path = "/services/excel-sales-dashboard";
const sample = "/samples/excel-sales-dashboard-sample.xlsx";

it("offers the one-time build, sample and free scope check with explicit limits", async () => {
  const response = await SELF.fetch(origin + path);
  expect(response.status).toBe(200);
  const html = await response.text();
  for (const text of [
    "24 hours of receiving your file and agreed reporting rules", "10,000 rows", "single currency", "quantity × unit price",
    "excludes live ERP connections", "combining files", "tax or accounting advice",
    "without accessing your production database", "fictional example", sample,
    "$2,039.45", "$2,606.05", "$4,645.50", "RET-2026-041",
  ]) expect(html).toContain(text);
  expect(html).not.toContain("invoice or reference number");
});

it("pairs free scoping with the sample and reserves the invoice request for the end of the build details", async () => {
  const html = await (await SELF.fetch(origin + path)).text();
  const hero = html.split('<section class="hero')[1].split("</section>")[0];
  expect(hero).toContain("Start with your work email. No files, login credentials or upfront payment are required.");
  expect(hero).toContain("Within 24 hours, we’ll email a redacted scope for review.");
  expect(hero).toContain("$299 Wise B2B invoice</strong> only after you approve the scope.");
  expect(hero).not.toContain("buy.polar.sh");
  const row = hero.split('<div class="renewal-actions">')[1].split("</div>")[0];
  const links = row.match(/<a [^>]+>[^<]+<\/a>/g)!;
  expect(links).toHaveLength(2);
  const [scope, proof] = links;
  expect(scope).not.toContain("btn-primary");
  expect(scope).not.toContain("btn-signal");
  expect(scope).toContain('href="#scope-intake"');
  const fallback = hero.split(">Or email nitin@pistacks.com directly")[0].split("<a ").pop()!;
  const mail = new URL(/href="([^"]+)"/.exec(fallback)![1].replaceAll("&amp;", "&"));
  expect(mail.protocol + mail.pathname).toBe("mailto:nitin@pistacks.com");
  expect(mail.searchParams.get("subject")).toBe("Excel Sales Dashboard — Free scope check");
  expect(mail.searchParams.get("body")).toBe("Please email me a redacted scope for review.");
  expect(proof).toContain(`download href="${sample}"`);
  expect(proof).toContain('data-ops-stage="proof_click" data-ops-context="excel-dashboard:sample_workbook"');
  expect(html.split(sample)).toHaveLength(2);

  const details = html.split("<h2>What the $299 build covers</h2>")[1].split("</section>")[0];
  expect(details.trim()).toMatch(/Already scoped\? <a [^>]+>Request a fixed \$299 Wise B2B invoice<\/a><\/p>$/);
});

it("shows uncached intake instructions on checkout return", async () => {
  const response = await SELF.fetch(origin + path + "?checkout=success");
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  const html = await response.text();
  expect(html).toContain("redacted export and invoice or reference number");
  expect(html).toContain('href="mailto:nitin@pistacks.com"');
  expect(html).toContain("24-hour clock starts once intake is complete");
});

it("links the offer from the services section and canonical sitemap", async () => {
  const hub = "https://hub.pistacks.com";
  const home = await (await SELF.fetch(hub)).text();
  const services = home.split('id="services"')[1].split("</section>")[0];
  expect(services).toContain(`href="${path}"`);
  expect(services).toContain("$299 one-time");
  const sitemap = await (await SELF.fetch(hub + "/sitemap.xml")).text();
  expect(sitemap).toContain(`<loc>${hub}${path}</loc>`);
});

it("serves an intact Excel table with calculated and independently reconciled cents", async () => {
  const response = await SELF.fetch(origin + sample);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  const parts = readParts(Buffer.from(await response.arrayBuffer()));
  for (const name of ["Dashboard", "Sales_Data", "Reconciliation", "Exceptions"]) {
    expect(parts.get("xl/workbook.xml")).toContain(`name="${name}"`);
  }
  expect(parts.get("xl/tables/table1.xml")).toContain('<autoFilter ref="A1:F6"/>');
  const [dashboard, sales, checks, exceptions] = [1,2,3,4].map(i => parts.get(`xl/worksheets/sheet${i}.xml`)!);
  expect(sales).toContain("RET-2026-041");
  expect(sales).toContain("<v>46326</v>"); // Excel date 2026-10-31
  const cents = [...sales.matchAll(/<c r="F\d+"[^>]*><v>(-?\d+)<\/v>/g)].map(m => Number(m[1]));
  expect(cents).toEqual([125000, 78945, 155050, -18945, 124500]);
  expect(exceptions).toContain("ORD-2026-043");
  expect(exceptions).toContain("unknown");
  expect(dashboard).toContain("<f>SUM(Sales_Data[Cents])</f><v>464550</v>");
  expect(dashboard).toContain("<f>SUBTOTAL(109,Sales_Data[Cents])</f><v>464550</v>");
  expect(dashboard).toContain("<f>SUMIF(");
  [203945, 260605, 280050, 184500, 249500, 215050, 464550, 5, 1, 6].forEach((value, i) => {
    const row = i < 7 ? i + 2 : i + 3;
    expect(checks).toContain(`<c r="B${row}" s="0"><v>${value}</v>`);
    expect(checks).toContain(`<f>C${row}-B${row}</f><v>0</v>`);
    if (i < 6) expect(dashboard).toContain(`</f><v>${value}</v>`);
  });
});
