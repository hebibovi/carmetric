/**
 * Writes a small Excel file (.xlsx) in the browser: one sheet, bold headings, numbers kept as
 * numbers. An .xlsx file is a zip of XML files; stored uncompressed, it needs no library.
 */

export type CellValue = string | number;

export interface SheetRow {
  label: string;
  value: CellValue;
  /** Unit or currency sign, in a column of its own so the value stays a number. */
  unit?: string;
  /** Shown with two decimals. Other numbers are rounded to four. */
  money?: boolean;
}

export interface Sheet {
  title: string;
  sections: { title: string; rows: SheetRow[] }[];
  /** Optional table under the sections. Its numbers are money, except in the first column. */
  table?: { title: string; head: string[]; rows: CellValue[][] };
  note: string;
}

const enum Style {
  Plain,
  Title,
  Heading,
  Money,
  Note,
}

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><i/><sz val="10"/><color rgb="FF56626D"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="2"><border/><border><left/><right/><top/><bottom style="thin"><color rgb="FFB7C2CB"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1"/><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

const NS = "http://schemas.openxmlformats.org";
const XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`;

function escapeXml(text: string): string {
  return text
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

type Cell = [value: CellValue, style: Style];

function rowXml(cells: Cell[], row: number): string {
  const xml = cells.map(([value, style], column) => {
    const at = `r="${String.fromCharCode(65 + column)}${row}" s="${style}"`;
    return typeof value === "number" && Number.isFinite(value)
      ? `<c ${at}><v>${style === Style.Money ? value : Number(value.toFixed(4))}</v></c>`
      : // Text cells are never read as formulas.
        `<c ${at} t="inlineStr"><is><t xml:space="preserve">${escapeXml(String(value))}</t></is></c>`;
  });
  return `<row r="${row}">${xml.join("")}</row>`;
}

export function sheetXml(sheet: Sheet): string {
  const rows: Cell[][] = [[[sheet.title, Style.Title]], []];
  for (const section of sheet.sections) {
    if (section.rows.length === 0) continue;
    rows.push([
      [section.title, Style.Heading],
      ["", Style.Heading],
      ["", Style.Heading],
    ]);
    for (const { label, value, unit, money } of section.rows) {
      rows.push([
        [label, Style.Plain],
        [value, money ? Style.Money : Style.Plain],
        ...(unit ? ([[unit, Style.Plain]] satisfies Cell[]) : []),
      ]);
    }
    rows.push([]);
  }
  if (sheet.table) {
    rows.push([[sheet.table.title, Style.Title]]);
    rows.push(sheet.table.head.map((h) => [h, Style.Heading]));
    for (const row of sheet.table.rows) {
      rows.push(row.map((v, i) => [v, i > 0 && typeof v === "number" ? Style.Money : Style.Plain]));
    }
    rows.push([]);
  }
  rows.push([[sheet.note, Style.Note]]);
  return `${XML}<worksheet xmlns="${NS}/spreadsheetml/2006/main"><cols><col min="1" max="1" width="40" customWidth="1"/><col min="2" max="5" width="18" customWidth="1"/></cols><sheetData>${rows
    .map((cells, i) => rowXml(cells, i + 1))
    .join("")}</sheetData></worksheet>`;
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const byte of bytes) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Little-endian fields: [value, size in bytes]. */
function record(fields: [number, 2 | 4][]): Uint8Array {
  const out = new Uint8Array(fields.reduce((sum, [, size]) => sum + size, 0));
  const view = new DataView(out.buffer);
  let at = 0;
  for (const [value, size] of fields) {
    if (size === 2) view.setUint16(at, value, true);
    else view.setUint32(at, value, true);
    at += size;
  }
  return out;
}

function zip(files: [name: string, text: string][]): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder();
  const body: Uint8Array[] = [];
  const directory: Uint8Array[] = [];
  const sizeOf = (parts: Uint8Array[]) => parts.reduce((sum, p) => sum + p.length, 0);
  for (const [fileName, text] of files) {
    const name = encoder.encode(fileName);
    const data = encoder.encode(text);
    const offset = sizeOf(body);
    // Version, UTF-8 names, stored, 1 January 1980, checksum, sizes, name length, no extras.
    const common: [number, 2 | 4][] = [
      [20, 2],
      [0x0800, 2],
      [0, 2],
      [0, 2],
      [0x21, 2],
      [crc32(data), 4],
      [data.length, 4],
      [data.length, 4],
      [name.length, 2],
      [0, 2],
    ];
    body.push(record([[0x04034b50, 4], ...common]), name, data);
    directory.push(
      record([[0x02014b50, 4], [20, 2], ...common, [0, 2], [0, 2], [0, 2], [0, 4], [offset, 4]]),
      name,
    );
  }
  const end = record([
    [0x06054b50, 4],
    [0, 2],
    [0, 2],
    [files.length, 2],
    [files.length, 2],
    [sizeOf(directory), 4],
    [sizeOf(body), 4],
    [0, 2],
  ]);
  const parts = [...body, ...directory, end];
  const out = new Uint8Array(sizeOf(parts));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

export function buildXlsx(sheet: Sheet): Uint8Array<ArrayBuffer> {
  const office = `${NS}/officeDocument/2006/relationships`;
  const type = "application/vnd.openxmlformats-officedocument.spreadsheetml";
  return zip([
    [
      "[Content_Types].xml",
      `${XML}<Types xmlns="${NS}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${type}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${type}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${type}.styles+xml"/></Types>`,
    ],
    [
      "_rels/.rels",
      `${XML}<Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${office}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    ],
    [
      "xl/workbook.xml",
      `${XML}<workbook xmlns="${NS}/spreadsheetml/2006/main" xmlns:r="${office}"><sheets><sheet name="CarMetric" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    ],
    [
      "xl/_rels/workbook.xml.rels",
      `${XML}<Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${office}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${office}/styles" Target="styles.xml"/></Relationships>`,
    ],
    ["xl/worksheets/sheet1.xml", sheetXml(sheet)],
    ["xl/styles.xml", STYLES],
  ]);
}

export function downloadXlsx(sheet: Sheet, fileName: string): void {
  const blob = new Blob([buildXlsx(sheet)], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
