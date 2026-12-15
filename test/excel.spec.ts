import { SELF } from "cloudflare:test";
import { Buffer } from "node:buffer";
import { crc32 } from "node:zlib";
import { expect, it } from "vitest";

const origin = "https://pistacks.com";
const path = "/services/excel-sales-dashboard";
const sample = "/samples/excel-sales-dashboard-sample.xlsx";

it("offers the one-time build, sample and free scope check with explicit limits", async () => {
  const response = await SELF.fetch(origin + path);
  expect(response.status).toBe(200);
  const html = await response.text();
  for (const text of [
    'href="https://buy.polar.sh/polar_cl_doGrk9s0hCEV4HJxHKoRdLbMvVSYxcIyyA0iu2XOaw9"',
    'data-ops-stage="upgrade_click" data-ops-context="services:excel-sales-dashboard"',
    "Book Fixed-Scope Build — $299 (Polar Checkout)",
    "mailto:nitin@pistacks.com?subject=Excel%20Sales%20Dashboard%20%28%24299%29%20%E2%80%94%205-Row%20Sample%20Check",
    "24 hours of complete intake", "10,000 rows", "single currency", "quantity × unit price",
    "No live ERP connectors", "multi-file joins", "tax/accounting interpretation",
    "No live production database access required", "synthetic demo data", sample,
    "$2,039.45", "$2,606.05", "$4,645.50", "RET-2026-041",
  ]) expect(html).toContain(text);
  expect(html).not.toContain("Polar order ID");
});

it("shows uncached intake instructions on checkout return", async () => {
  const response = await SELF.fetch(origin + path + "?checkout=success");
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  const html = await response.text();
  expect(html).toContain("redacted export and Polar order ID");
  expect(html).toContain('href="mailto:nitin@pistacks.com"');
  expect(html).toContain("24-hour clock starts once intake is complete");
});

it("links the offer from the services section and canonical sitemap", async () => {
  const home = await (await SELF.fetch(origin)).text();
  const services = home.split('id="services"')[1].split("</section>")[0];
  expect(services).toContain(`href="${path}"`);
  expect(services).toContain("$299 one-time");
  const sitemap = await (await SELF.fetch(origin + "/sitemap.xml")).text();
  expect(sitemap).toContain(`<loc>${origin}${path}</loc>`);
});

// This generator uses ZIP STORE with no comments, extra fields or data descriptors.
function readParts(zip: Buffer) {
  expect(zip.subarray(0, 4).toString()).toBe("PK\x03\x04");
  const end = zip.length - 22;
  expect(zip.readUInt32LE(end)).toBe(0x06054b50);
  let pos = zip.readUInt32LE(end + 16);
  const parts = new Map<string, string>();
  while (pos < end) {
    expect(zip.readUInt32LE(pos)).toBe(0x02014b50);
    const offset = zip.readUInt32LE(pos + 42);
    expect(zip.readUInt32LE(offset)).toBe(0x04034b50);
    expect(zip.readUInt16LE(offset + 8)).toBe(0);
    const length = zip.readUInt16LE(pos + 28);
    const name = zip.toString("utf8", pos + 46, pos + 46 + length);
    const start = offset + 30 + length;
    const data = zip.subarray(start, start + zip.readUInt32LE(pos + 24));
    expect(crc32(data), name).toBe(zip.readUInt32LE(pos + 16));
    parts.set(name, data.toString());
    pos += 46 + length;
  }
  expect(pos).toBe(end);
  expect(parts.size).toBe(zip.readUInt16LE(end + 10));
  return parts;
}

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
