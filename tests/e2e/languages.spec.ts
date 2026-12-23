import { expect, type Page, test } from "@playwright/test";
import { CALCULATORS, INFO_PAGES } from "../../lib/constants/calculators";
import { localePath } from "../../lib/i18n/config";

const PATHS = ["/", ...CALCULATORS.map((c) => c.href), ...INFO_PAGES.map((p) => p.href)];

async function setPrefs(page: Page, currency = "AZN") {
  await page.addInitScript((c) => {
    localStorage.setItem(
      "carmetric:prefs",
      JSON.stringify({ v: 2, theme: "dark", unitSystem: "metric", currency: c }),
    );
  }, currency);
}

test.describe("the site root picks a language", () => {
  for (const [browser, expected] of [
    ["az-AZ", "az"],
    ["ru-RU", "ru"],
    ["en-GB", "en"],
    ["de-DE", "en"],
  ]) {
    test(`${browser} → ${expected}`, async ({ browser: b }) => {
      const context = await b.newContext({ locale: browser });
      const page = await context.newPage();
      await page.goto("/");
      await expect(page).toHaveURL(new RegExp(`/${expected}/$`));
      await expect(page.locator("html")).toHaveAttribute("lang", expected);
      await context.close();
    });
  }
});

test("the switcher keeps the page, and the choice is remembered", async ({ page }) => {
  await page.goto("/en/auto-loan-calculator/");
  const banner = page.getByRole("banner");
  await banner.getByRole("link", { name: "AZ, Azərbaycanca" }).click();
  await expect(page).toHaveURL(/\/az\/auto-loan-calculator\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Avtokredit kalkulyatoru");
  await expect(page.locator("html")).toHaveAttribute("lang", "az");
  await page.goto("/");
  await expect(page).toHaveURL(/\/az\/$/);
  await page.getByRole("banner").getByRole("link", { name: "RU, Русский" }).click();
  await expect(page).toHaveURL(/\/ru\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Узнайте");
});

test("addresses from before there were languages still work", async ({ page }) => {
  await page.goto("/fuel-cost-calculator/");
  await expect(page).toHaveURL(/\/en\/fuel-cost-calculator\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Fuel cost calculator");
});

test("Azerbaijani: decimal commas, translated errors and manat", async ({ page }) => {
  await setPrefs(page);
  await page.goto("/az/fuel-cost-calculator/");
  await page.getByLabel("Məsafə", { exact: true }).fill("100");
  await page.getByLabel("Yanacaq sərfiyyatı", { exact: true }).fill("7,5");
  const price = page.getByLabel("Yanacaq qiyməti", { exact: true });
  await price.fill("1,6");
  // 7.5 L × 1.6 = 12
  await expect(page.getByTestId("result-headline")).toHaveText(/12,00/);
  await price.fill("-1");
  await expect(page.getByText("“Yanacaq qiyməti” mənfi ola bilməz.")).toBeVisible();
  await price.fill("1,234,5");
  await expect(page.getByText(/Minlikləri nöqtə və ya vergüllə ayırmayın/)).toBeVisible();
});

test("Azerbaijani pages suggest manat on a device set to English", async ({ page }) => {
  await page.goto("/az/");
  await expect(page.getByRole("banner").getByLabel("Valyuta")).toHaveValue("AZN");
});

test("Russian: unit conversion writes a decimal comma", async ({ page }) => {
  await setPrefs(page);
  await page.goto("/ru/fuel-cost-calculator/");
  await page.getByLabel("Расстояние", { exact: true }).fill("100");
  await page.getByLabel("Единица расстояния").selectOption("mi");
  await expect(page.getByLabel("Расстояние", { exact: true })).toHaveValue("62,1371");
  await expect(page.getByText("Введённые значения пересчитаны: км → миль.")).toBeVisible();
});

/**
 * Common English words must not show up in translated pages. "Model" lists and car names
 * are data, so option texts are left out.
 */
const ENGLISH =
  /\b(the|and|your|you|of|for|per|with|from|this|cost|price|fuel|loan|payment|distance|total|year|month|enter|energy|tax|fees|consumption)\b/i;

for (const locale of ["az", "ru"] as const) {
  for (const path of PATHS) {
    test(`no English left on ${localePath(locale, path)}`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      await setPrefs(page);
      await page.goto(localePath(locale, path));
      if (CALCULATORS.some((c) => c.href === path)) {
        await page.locator("form button").first().click();
        await expect(page.getByTestId("result-headline")).toBeVisible();
      }
      const texts = await page.evaluate(() => {
        document.querySelectorAll("details").forEach((d) => (d.open = true));
        const out: string[] = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const el = walker.currentNode.parentElement;
          if (el && !el.closest("script, style, code"))
            out.push(walker.currentNode.nodeValue ?? "");
        }
        for (const el of document.querySelectorAll("[aria-label], [title], [placeholder]")) {
          for (const a of ["aria-label", "title", "placeholder"]) {
            out.push(el.getAttribute(a) ?? "");
          }
        }
        out.push(document.title);
        out.push(document.querySelector('meta[name="description"]')?.getAttribute("content") ?? "");
        return out;
      });
      expect(texts.filter((t) => ENGLISH.test(t))).toEqual([]);
      expect(errors).toEqual([]);
    });
  }
}
