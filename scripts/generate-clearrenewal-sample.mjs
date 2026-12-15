import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { formula, heading, sheet, workbook } from "./workbook.mjs";

const headers = ["Redacted_ID", "Fictional company", "Base_cents", "Seat_cap", "Extra_seat_cents", "Renewal_CPI", "Promo", "Promo_end", "Add_on_cents", "Signed terms"];
const terms = [
  ["CONTRACT-SYN-001", "Flintdemo Labs", 200000, 0, 0, .05, 0, "", 0, "Year 2 starts Dec 1 • CPI on base"],
  ["CONTRACT-SYN-002", "Pinequill Demo", 135000, 30, 4500, 0, 0, "", 0, "30 included • monthly active seats"],
  ["CONTRACT-SYN-003", "Demo Orbitworks", 300000, 0, 0, 0, .20, "2026-08-31", 0, "Intro credit through August"],
  ["CONTRACT-SYN-004", "Testhaven Cloud", 100000, 0, 0, 0, 0, "", 35000, "SSO + audit logs from Dec 1"],
  ["CONTRACT-SYN-005", "Mockwood Data", 150000, 0, 0, 0, 0, "", 0, "Flat monthly fee"],
];

// Synthetic December subscription snapshot joined to usage by redacted ID.
const csv = `Contract_ID,Provider,Invoice,Active_seats,Net_cents
CONTRACT-SYN-001,Stripe,INV-001-12,0,200000
CONTRACT-SYN-002,Chargebee,INV-002-12,45,135000
CONTRACT-SYN-003,Stripe,INV-003-12,0,240000
CONTRACT-SYN-004,Stripe,INV-004-12,0,100000
CONTRACT-SYN-005,Chargebee,INV-005-12,0,150000`;
const [columns, ...billing] = csv.split("\n").map(line => line.split(","));
const date = iso => ({ value: Date.parse(iso) / 86400000 + 25569, style: 3 });
const usd = (expr, cents) => {
  assert(Number.isSafeInteger(cents));
  return formula(expr, cents / 100, 2);
};
const term = (row, col) => `VLOOKUP(A${row},Contract_Terms!$A$2:$I$6,${col},0)`;
const match = [heading(...columns, "Expected_Monthly", "Billed_Monthly", "Monthly_Variance", "Annualized_Leakage", "Status", "Evidence_Ref", "Realized_USD")];
let expectedTotal = 0, billedTotal = 0, leakage = 0;
for (const [i, [id, provider, invoice, seats, net]] of billing.entries()) {
  const r = i + 2;
  const [, , base, cap, rate, cpi, , , addon] = terms.find(t => t[0] === id);
  const expected = base + Math.round(base * cpi) + Math.max(0, Number(seats) - cap) * rate + addon;
  const gap = expected - Number(net);
  assert.equal(gap, [10000, 67500, 60000, 35000, 0][i]);
  expectedTotal += expected;
  billedTotal += Number(net);
  leakage += gap;
  match.push([id, provider, invoice, Number(seats), Number(net),
    usd(`(ROUND(${term(r, 3)}*(1+${term(r, 6)}),0)+MAX(0,D${r}-${term(r, 4)})*${term(r, 5)}+${term(r, 9)})/100`, expected),
    usd(`E${r}/100`, Number(net)), usd(`ROUND(F${r}-G${r},2)`, gap),
    usd(`MAX(0,H${r})*12`, gap * 12),
    formula(`IF(H${r}=0,"Matched",IF(H${r}>0,"Leakage","Overbilled"))`, gap ? "Leakage" : "Matched"),
    formula(`A${r}&" / "&C${r}`, id + " / " + invoice),
    usd(`SUMIF($A$10:$A$13,A${r},$F$10:$F$13)`, i === 2 ? 240000 : 0)]);
}
match.push([], ["Synthetic invoice history • only the expired coupon has four documented months"],
  heading("Contract_ID", "Invoice", "Period_end", "Net_cents", "Due_cents", "Realized_USD"));
for (const [i, month] of ["09-30", "10-31", "11-30", "12-31"].entries()) {
  const r = i + 10;
  match.push(["CONTRACT-SYN-003", "INV-003-" + month.slice(0, 2), date("2026-" + month), 240000,
    formula(`ROUND(${term(r, 3)}*IF(C${r}>${term(r, 8)},1,1-${term(r, 7)}),0)`, 300000),
    usd(`MAX(0,E${r}-D${r})/100`, 60000)]);
}
assert.equal(expectedTotal - billedTotal - leakage, 0);
assert.deepEqual([expectedTotal, billedTotal, leakage], [997500, 825000, 172500]);
const range = col => `Billing_CSV_Match!${col}2:${col}6`;
const summary = [
  heading("ClearRenewal • December 2026", "USD / count", "Synthetic demo • all contracts, companies and invoices are fictional"),
  ["Contracted ARR", usd(`SUM(${range("F")})*12`, expectedTotal * 12), "Current monthly terms including usage, annualized at December volume."],
  ["Billed ARR", usd(`SUM(${range("G")})*12`, billedTotal * 12), "Net subscriptions from the synthetic Stripe / Chargebee CSV."],
  ["Monthly leakage", usd(`SUMIF(${range("J")},"Leakage",${range("H")})`, leakage), "Positive differences only. See Billing_CSV_Match for invoice references."],
  ["Annualized leakage", usd(`SUM(${range("I")})`, leakage * 12), "Twelve months at the current gap. Recovery is not guaranteed."],
  ["Realized leakage • Sep–Dec", usd(`SUM(${range("L")})`, 240000), "Four invoices for SYN-003 only. Do not add this to the annual estimate."],
  ["Contracts with leakage", formula(`COUNTIF(${range("J")},"Leakage")`, 4)],
  ["Matched controls", formula(`COUNTIF(${range("J")},"Matched")`, 1)],
  ["Reconciliation delta", usd("ROUND(B2-B3-B5,2)", 0), "Expected zero • contracted ARR less billed ARR and annualized gaps."],
];
const sheets = {
  Executive_Summary: sheet([36, 19, 88], summary),
  Contract_Terms: sheet([24, 24, 16, 14, 21, 18, 12, 17, 18, 42], [
    heading(...headers),
    ...terms.map(([id, name, base, cap, rate, cpi, promo, expiry, ...rest]) =>
      [id, name, base, cap, rate, { value: cpi, style: 4 }, { value: promo, style: 4 }, expiry ? date(expiry) : "", ...rest]),
  ], true),
  Billing_CSV_Match: sheet([24, 16, 18, 17, 16, 23, 21, 23, 25, 17, 40, 18], match),
  Remediation_Checklist: sheet([25, 74, 68], [
    heading("Synthetic case", "Draft change • verify before publishing", "Customer notice and review"),
    [terms[0][0], "Stripe • schedule the $2,100 monthly price at renewal.", "Confirm CPI basis, notice period and effective date."],
    [terms[1][0], "Chargebee • set the extra-seat item to 15 units at $45 each.", "Share the 45-seat roster count and confirm the usage window."],
    [terms[2][0], "Stripe • remove the expired 20% subscription discount.", "Review four invoices separately before proposing any back-bill."],
    [terms[3][0], "Stripe • add the $350 recurring SSO and audit-log item.", "Confirm activation and proration with the customer."],
    [terms[4][0], "Matched • leave the subscription unchanged.", "Retain the $1,500 invoice as a control."],
    ["Before applying", "Preview the next invoice and proration. Obtain owner approval.", "Send old and new totals, effective date and a dispute contact."],
    ["After applying", "Export the updated invoices and rerun the comparison.", "Record the approval, notice date and invoice reference."],
  ]),
};
const bytes = workbook(sheets, "SyntheticTerms", headers, "A1:J6");
// The shared writer stores XML uncompressed. Check the serialized formulas and caches.
const xml = bytes.toString();
assert.doesNotMatch(xml, /t="e"|#REF!|#DIV\/0!|#VALUE!|#NAME\?|NaN/);
assert.equal(xml.match(/<f>[^<]+<\/f><v>[^<]+<\/v>/g)?.length, 51);
for (const fn of ["SUM", "SUMIF", "COUNTIF", "VLOOKUP"]) assert(xml.includes(`<f>${fn}(`) || xml.includes(`(${fn}(`));
assert(xml.includes("<f>ROUND(B2-B3-B5,2)</f><v>0</v>"));
const folder = new URL("../public/samples/", import.meta.url);
mkdirSync(folder, { recursive: true });
writeFileSync(new URL("clearrenewal-leakage-audit-sample.xlsx", folder), bytes);
