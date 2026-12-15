import { mkdirSync, writeFileSync } from "node:fs";
import { crc32 } from "node:zlib";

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

const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const ns = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const escape = value => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const formula = (expression, value, style = 0) => ({ expression, value, style });
const heading = (...labels) => labels.map(value => ({ value, style: 1 }));
function cell(input, ref) {
  const { value, expression, style = 0 } = typeof input === "object" ? input : { value: input };
  const tag = `<c r="${ref}" s="${style}"`;
  if (typeof value === "string") return `${tag} t="inlineStr"><is><t>${escape(value)}</t></is></c>`;
  return `${tag}>${expression ? `<f>${escape(expression)}</f>` : ""}<v>${value}</v></c>`;
}
function sheet(widths, rows, table = false) {
  const columns = widths.map((width, i) => `<col min="${i+1}" max="${i+1}" width="${width}" customWidth="1"/>`);
  const data = rows.map((row, i) => {
    const cells = row.map((value, j) => cell(value, String.fromCharCode(65+j) + (i+1)));
    return `<row r="${i+1}">${cells.join("")}</row>`;
  });
  return `<worksheet xmlns="${ns}" xmlns:r="${rel}"><sheetFormatPr defaultRowHeight="20"/>
    <cols>${columns.join("")}</cols><sheetData>${data.join("")}</sheetData>
    ${table ? '<tableParts count="1"><tablePart r:id="rId1"/></tableParts>' : ""}</worksheet>`;
}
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
const names = Object.keys(sheets);
const styles = `<styleSheet xmlns="${ns}">
  <numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;$&quot;#,##0.00;(&quot;$&quot;#,##0.00)"/><numFmt numFmtId="165" formatCode="yyyy-mm-dd"/></numFmts>
  <fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>
  <fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFD400"/></patternFill></fill></fills>
  <borders count="1"><border/></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="4"><xf xfId="0"/><xf xfId="0" fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf xfId="0" numFmtId="164" applyNumberFormat="1"/><xf xfId="0" numFmtId="165" applyNumberFormat="1"/></cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;
const relationships = entries => `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${entries.map(([type,target],i) =>
  `<Relationship Id="rId${i+1}" Type="${rel}/${type}" Target="${target}"/>`).join("")}</Relationships>`;
const range = `A1:F${accepted.length+1}`;
const parts = [
  ...names.map((name,i) => ["worksheet", `worksheets/sheet${i+1}.xml`, sheets[name]]),
  ["styles", "styles.xml", styles],
  ["table", "tables/table1.xml", `<table xmlns="${ns}" id="1" name="Sales_Data" displayName="Sales_Data" ref="${range}">
    <autoFilter ref="${range}"/><tableColumns count="6">${headers.map((name,i) => `<tableColumn id="${i+1}" name="${name}"/>`).join("")}</tableColumns>
    <tableStyleInfo name="TableStyleMedium2" showRowStripes="1"/></table>`],
  ["sheet.main", "workbook.xml", `<workbook xmlns="${ns}" xmlns:r="${rel}"><sheets>${names.map((name,i) =>
    `<sheet name="${name}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join("")}</sheets><calcPr calcMode="auto" fullCalcOnLoad="1"/></workbook>`],
];
const files = {
  "[Content_Types].xml": `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
    <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
    <Default Extension="xml" ContentType="application/xml"/>
    ${parts.map(([type,path]) => `<Override PartName="/xl/${path}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.${type}+xml"/>`).join("")}</Types>`,
  "_rels/.rels": relationships([["officeDocument", "xl/workbook.xml"]]),
  "xl/_rels/workbook.xml.rels": relationships(parts.slice(0, names.length+1)),
  "xl/worksheets/_rels/sheet2.xml.rels": relationships([["table", "../tables/table1.xml"]]),
  ...Object.fromEntries(parts.map(([,path,content]) => ["xl/"+path, content])),
};

// ZIP STORE, fixed DOS epoch and no extra fields for reproducible bytes.
function zip(files) {
  const local = [], directory = [];
  let offset = 0;
  for (const [path, content] of Object.entries(files)) {
    const name = Buffer.from(path);
    const data = Buffer.from(xml + content);
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50);
    header.writeUInt16LE(20, 4);
    header.writeUInt16LE(33, 12);
    header.writeUInt32LE(crc32(data), 14);
    header.writeUInt32LE(data.length, 18);
    header.writeUInt32LE(data.length, 22);
    header.writeUInt16LE(name.length, 26);
    local.push(header, name, data);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50);
    entry.writeUInt16LE(20, 4);
    header.copy(entry, 6, 4);
    entry.writeUInt32LE(offset, 42);
    directory.push(entry, name);
    offset += header.length + name.length + data.length;
  }
  const central = Buffer.concat(directory);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(Object.keys(files).length, 8);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(central.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, central, end]);
}

const folder = new URL("../public/samples/", import.meta.url);
mkdirSync(folder, { recursive: true });
writeFileSync(new URL("excel-sales-dashboard-sample.xlsx", folder), zip(files));
