import { describe, expect, it } from "vitest";
import { buildXlsx, type Sheet, sheetXml } from "@/lib/export/xlsx";

const sheet: Sheet = {
  title: "Ödəniş <1> & 2",
  sections: [
    {
      title: "Nəticə",
      rows: [
        { label: "Aylıq ödəniş", value: 489.927, unit: "₼", money: true },
        { label: "=1+1", value: "=SUM(A1)" },
      ],
    },
    { title: "Boş", rows: [] },
  ],
  table: { title: "İllər", head: ["İl", "Əsas borc"], rows: [[1, 4200.5]] },
  note: "Təxmini",
};

describe("Excel export", () => {
  it("keeps numbers as numbers, and text as text", () => {
    const xml = sheetXml(sheet);
    expect(xml).toContain('s="3"><v>489.927</v>');
    expect(xml).toContain("Ödəniş &lt;1&gt; &amp; 2");
    expect(xml).toContain('t="inlineStr"><is><t xml:space="preserve">=SUM(A1)</t>');
    expect(xml).not.toContain("<f>");
    // Sections without rows are left out.
    expect(xml).not.toContain("Boş");
  });

  it("is a zip with the parts Excel needs", () => {
    const text = new TextDecoder("latin1").decode(buildXlsx(sheet));
    expect(text.startsWith("PK\u0003\u0004")).toBe(true);
    for (const part of ["[Content_Types].xml", "xl/workbook.xml", "xl/worksheets/sheet1.xml"]) {
      // Once in the file itself, once in the directory at the end.
      expect(text.split(part).length, part).toBeGreaterThanOrEqual(3);
    }
  });
});
