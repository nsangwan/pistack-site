import { crc32 } from "node:zlib";

export { formula, heading, sheet };
const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const ns = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const escape = value => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const formula = (expression, value, style = 0) => ({ expression, value, style });
const heading = (...labels) => labels.map(value => ({ value, style: 1 }));
function cell(input, ref) {
  const { value, expression, style = 0 } = typeof input === "object" ? input : { value: input };
  const tag = `<c r="${ref}" s="${style}"`;
  if (expression && typeof value === "string") return `${tag} t="str"><f>${escape(expression)}</f><v>${escape(value)}</v></c>`;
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
export function workbook(sheets, tableName, headers, range) {
  const names = Object.keys(sheets);
  const percentages = Object.values(sheets).some(xml => xml.includes(' s="4"'));
  const styles = `<styleSheet xmlns="${ns}">
  <numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;$&quot;#,##0.00;(&quot;$&quot;#,##0.00)"/><numFmt numFmtId="165" formatCode="yyyy-mm-dd"/></numFmts>
  <fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>
  <fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFD400"/></patternFill></fill></fills>
  <borders count="1"><border/></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="${percentages ? 5 : 4}"><xf xfId="0"/><xf xfId="0" fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf xfId="0" numFmtId="164" applyNumberFormat="1"/><xf xfId="0" numFmtId="165" applyNumberFormat="1"/>${percentages ? '<xf xfId="0" numFmtId="10" applyNumberFormat="1"/>' : ""}</cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;
  const relationships = entries => `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${entries.map(([type,target],i) =>
  `<Relationship Id="rId${i+1}" Type="${rel}/${type}" Target="${target}"/>`).join("")}</Relationships>`;

  const parts = [
    ...names.map((name,i) => ["worksheet", `worksheets/sheet${i+1}.xml`, sheets[name]]),
    ["styles", "styles.xml", styles],
    ["table", "tables/table1.xml", `<table xmlns="${ns}" id="1" name="${tableName}" displayName="${tableName}" ref="${range}">
    <autoFilter ref="${range}"/><tableColumns count="${headers.length}">${headers.map((name,i) => `<tableColumn id="${i+1}" name="${name}"/>`).join("")}</tableColumns>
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

  return zip(files);
}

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
