import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { CALCULATORS, INFO_PAGES } from "../../lib/constants/calculators";

const ROUTES = ["/", ...CALCULATORS.map((c) => c.href), ...INFO_PAGES.map((p) => p.href)];

for (const theme of ["dark", "light"] as const) {
  test.describe(`accessibility (${theme} theme)`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((t) => {
        localStorage.setItem(
          "carmetric:prefs",
          JSON.stringify({ theme: t, unitSystem: "metric", currency: "USD" }),
        );
      }, theme);
    });

    for (const route of ROUTES) {
      test(route, async ({ page }) => {
        await page.goto(route);
        if (CALCULATORS.some((c) => c.href === route)) {
          await page.getByRole("button", { name: "Load example" }).click();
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
