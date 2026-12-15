import { mkdirSync, writeFileSync } from "node:fs";
import { formula, heading, sheet, workbook } from "./workbook.mjs";

// Synthetic source. Amounts stay in integer cents until the USD display cells.
const headers = ["Order", "Date", "Customer", "Region", "Product", "Cents"];
const source = [
  ["ORD-2026-038", "2026-10-08", "Birch", "East", "Desk", 125000],
  ["ORD-2026-039", "2026-10-31", "Maple", "West", "Lamp", 78945],
  ["ORD-2026-040", "2026-11-01", "Cedar", "East", "Lamp", 155050],
  ["RET-2026-041", "2026-11-04", "Maple", "West", "Lamp", -18945],
  ["ORD-2026-042", "2026-11-18", "Pine", "West", "Desk", 124500],
  ["ORD-2026-043", "2026-11-19", "Ash", "East", "Lamp", "unknown"],
];
const accepted = source.filter(row => Number.isSafeInteger(row[5]));
const rejected = source.filter(row => !Number.isSafeInteger(row[5]));
const sum = rows => rows.reduce((total, row) => total + row[5], 0);
const total = sum(accepted);
const serial = iso => Date.parse(iso) / 86400000 + 25569;
const groups = [
  ...["2026-10", "2026-11"].map(month => {
    const start = serial(month + "-01");
    const end = serial(month === "2026-10" ? "2026-11-01" : "2026-12-01");
    return [month, sum(accepted.filter(row => row[1].startsWith(month))),
      `SUMIFS(Sales_Data[Cents],Sales_Data[Date],">="&${start},Sales_Data[Date],"<"&${end})`];
  }),
  ...["Region", "Product"].flatMap(field => {
    const index = headers.indexOf(field);
    return [...new Set(accepted.map(row => row[index]))].map(key => [
      key, sum(accepted.filter(row => row[index] === key)),
      `SUMIF(Sales_Data[${field}],"${key}",Sales_Data[Cents])`,
    ]);
  }),
];

const dashboard = [
  heading("Net sales · synthetic demo", "Cents", "USD"),
  ["All accepted", formula("SUM(Sales_Data[Cents])", total), formula("B2/100", total/100, 2)],
  ["Visible after filters", formula("SUBTOTAL(109,Sales_Data[Cents])", total), formula("B3/100", total/100, 2)],
];
const checks = [heading("Original export", "Source cents", "Live cents", "Difference")];
groups.forEach(([label, cents, expression], i) => {
  if (i % 2 === 0) dashboard.push(heading(["Month", "Region", "Product"][i/2], "All cents", "USD"));
  const row = dashboard.length + 1;
  dashboard.push([label, formula(expression, cents), formula(`B${row}/100`, cents/100, 2)]);
  checks.push([label, cents, formula(`Dashboard!B${row}`, cents), formula(`C${i+2}-B${i+2}`, 0)]);
});
dashboard.push([],
  heading("Refresh in Excel"),
  ["Filter Sales_Data by date, region or product. Row 3 shows visible sales."],
  ["Clear filters. Press Tab in the last table cell to add a row."],
  ["Enter an order, date, customer, region, product and signed cents."],
  ["Use the months and categories above. Returns reduce sales on their date."],
  ["Press F9 twice. Check the change against Reconciliation, then delete the row."],
  ["All names and orders are synthetic. Amounts use 100 cents per USD."]);
checks.push(
  ["Net sales", total, formula("Dashboard!B2", total), formula("C8-B8", 0)],
  heading("Row disposition", "Source rows", "Live rows", "Difference"),
  ["Accepted", accepted.length, formula("ROWS(Sales_Data[Order])", accepted.length), formula("C10-B10", 0)],
  ["Rejected", rejected.length, formula("COUNTA(Exceptions!A2:A10001)", rejected.length), formula("C11-B11", 0)],
  ["Input", source.length, formula("SUM(C10:C11)", source.length), formula("C12-B12", 0)],
  [], ["Column B is fixed to the synthetic source. Zero differences mean a match."],
  ["Filters leave these checks unchanged. Edits show as differences."]);
const sheets = {
  Dashboard: sheet([34, 23, 23], dashboard),
  Sales_Data: sheet([23, 20, 19, 16, 16, 16], [
    heading(...headers),
    ...accepted.map(([order, date, ...fields]) => [order, { value: serial(date), style: 3 }, ...fields]),
  ], true),
  Reconciliation: sheet([26, 20, 20, 20], checks),
  Exceptions: sheet([23, 20, 19, 16, 16, 16, 36], [
    heading(...headers, "Rejection reason"),
    ...rejected.map(row => [...row, "Expected signed integer cents"]),
  ]),
};
const folder = new URL("../public/samples/", import.meta.url);
mkdirSync(folder, { recursive: true });
writeFileSync(new URL("excel-sales-dashboard-sample.xlsx", folder), workbook(sheets, "Sales_Data", headers, `A1:F${accepted.length+1}`));
