import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { CALCULATORS, INFO_PAGES } from "../../lib/constants/calculators";
import { LOCALES, localePath } from "../../lib/i18n/config";

const PATHS = ["/", ...CALCULATORS.map((c) => c.href), ...INFO_PAGES.map((p) => p.href)];
const ROUTES = [...LOCALES.flatMap((l) => PATHS.map((path) => localePath(l, path))), "/not-found"];

for (const theme of ["dark", "light"] as const) {
  test.describe(`accessibility (${theme} theme)`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((t) => {
        localStorage.setItem(
          "carmetric:prefs",
          JSON.stringify({ v: 2, theme: t, unitSystem: "metric", currency: "USD" }),
        );
      }, theme);
    });

    for (const route of ROUTES) {
      test(route, async ({ page }) => {
        await page.goto(route);
        if (CALCULATORS.some((c) => route.endsWith(c.href))) {
          await page.locator("form button").first().click();
          await expect(page.getByTestId("result-headline")).toBeVisible();
        }
        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();
        const serious = results.violations.filter(
          (v) => v.impact === "serious" || v.impact === "critical",
        );
        expect(
          serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
        ).toEqual([]);
      });
    }
  });
}
