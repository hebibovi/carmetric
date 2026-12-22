import { expect, test } from "@playwright/test";
import { CALCULATORS } from "../../lib/constants/calculators";
import { LOCALES, localePath } from "../../lib/i18n/config";

for (const locale of LOCALES) {
  test(`neighbouring fields stay level (${locale})`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    for (const c of CALCULATORS) {
      await page.goto(localePath(locale, c.href));
      const uneven = await page.evaluate(() => {
        document.querySelectorAll("details").forEach((d) => (d.open = true));
        const out: string[] = [];
        for (const grid of document.querySelectorAll(".field-grid")) {
          const fields = [...grid.querySelectorAll<HTMLElement>(":scope > .field")];
          fields.slice(1).forEach((field, i) => {
            const previous = fields[i];
            const top = (el: Element) => el.getBoundingClientRect().top;
            if (Math.abs(top(previous) - top(field)) > 2) return;
            const [a, b] = [previous, field].map((f) => top(f.querySelector("input, select")!));
            if (Math.abs(a - b) > 2) out.push(`${previous.innerText} | ${field.innerText}`);
          });
        }
        return out;
      });
      expect(uneven, `${locale} ${c.href}`).toEqual([]);
    }
  });
}

test("form controls are large enough that iOS does not zoom in on focus", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  for (const c of CALCULATORS) {
    await page.goto(localePath("az", c.href));
    const small = await page
      .locator("main input:not([type=radio], [type=checkbox]), main select")
      .evaluateAll(
        (els) => els.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16).length,
      );
    expect(small, c.href).toBe(0);
  }
});

test("focus is clearly visible in the light theme", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "carmetric:prefs",
      JSON.stringify({ v: 2, theme: "light", unitSystem: "metric", currency: "AZN" }),
    ),
  );
  await page.goto("/en/fuel-cost-calculator/");
  const input = page.getByLabel("Distance", { exact: true });
  await input.focus();
  await expect(input.locator("..")).toHaveCSS("border-color", "rgb(43, 80, 109)");
});

test("clicking the currency symbol focuses the field", async ({ page }) => {
  await page.goto("/en/auto-loan-calculator/");
  const input = page.getByLabel("Vehicle price");
  await input.locator("xpath=preceding-sibling::span").click();
  await expect(input).toBeFocused();
});
