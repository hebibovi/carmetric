import { expect, type Page, test } from "@playwright/test";
import { CALCULATORS, INFO_PAGES } from "../../lib/constants/calculators";
import { LOCALES, localePath } from "../../lib/i18n/config";
import { pick } from "./pick";

/** Every page in every language. The tests below use the English pages unless noted. */
const PATHS = ["/", ...CALCULATORS.map((c) => c.href), ...INFO_PAGES.map((p) => p.href)];
const ALL_ROUTES = LOCALES.flatMap((l) => PATHS.map((path) => localePath(l, path)));
const isCalculator = (route: string) => CALCULATORS.some((c) => route.endsWith(c.href));

/** Collects console errors and uncaught exceptions for a page. */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("pageerror", (err) => errors.push(err.message));
  return errors;
}

async function setMetricUsd(page: Page) {
  await page.addInitScript(() => {
    if (!localStorage.getItem("roadsum:prefs")) {
      localStorage.setItem(
        "roadsum:prefs",
        JSON.stringify({ unitSystem: "metric", currency: "USD" }),
      );
    }
  });
}

test("home page loads and links to every calculator", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Know what your car really costs.",
  );
  const list = page.getByRole("main").getByRole("navigation", { name: "Calculators" });
  for (const c of CALCULATORS) {
    await expect(list.locator(`a[href="/en${c.href}/"]`)).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test("home estimate: distance and car model give fuel used and cost", async ({ page }) => {
  const errors = watchErrors(page);
  await setMetricUsd(page);
  await page.goto("/en");
  await page.getByLabel("Distance", { exact: true }).fill("100");
  await pick(page.getByLabel("Make"), "Toyota");
  await pick(page.getByLabel("Model"), "Camry");
  await page.getByLabel("Year").selectOption("2015");
  await page.getByLabel("Engine").selectOption({ index: 1 });
  const car = page.getByRole("region", { name: "How much will your car use?" });
  await expect(page.getByTestId("estimate-used")).toHaveText(/^[89]\.\d L$/);
  await expect(car).toContainText("Add a price");
  await page.getByLabel("Fuel price", { exact: true }).fill("2");
  await expect(car).toContainText(/\$1[6-9]\.\d{2}/);
  await pick(page.getByLabel("Make"), "Honda");
  await expect(page.getByTestId("estimate-used")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("fuel: choosing a car fills in the consumption", async ({ page }) => {
  await setMetricUsd(page);
  await page.goto("/en/fuel-cost-calculator");
  await page.getByText("Don’t know your consumption? Find your car").click();
  await pick(page.getByLabel("Make"), "Toyota");
  await pick(page.getByLabel("Model"), "Prius");
  await page.getByLabel("Year").selectOption("2010");
  await expect(page.getByLabel("Fuel consumption", { exact: true })).toHaveValue("4.7");
});

test.describe("every calculator completes with valid inputs, without console errors", () => {
  for (const c of CALCULATORS) {
    test(c.name, async ({ page }) => {
      const errors = watchErrors(page);
      await setMetricUsd(page);
      await page.goto(localePath("en", c.href));
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      // Every calculator opens with its example; a reset empties it.
      await expect(page.getByTestId("result-headline")).toBeVisible();
      await page.getByRole("button", { name: "Reset" }).click();
      await expect(page.getByTestId("empty-result")).toBeVisible();
      await page.getByRole("button", { name: "Load example" }).click();
      await expect(page.getByTestId("result-headline")).toHaveText(
        c.id === "customs" ? /^₼[\d,]+\.\d{2}$/ : /^\$[\d,]+\.\d{2}$/,
      );
      await expect(page.getByRole("button", { name: "Copy result" })).toBeEnabled();
      expect(errors).toEqual([]);
    });
  }
});

test("fuel: manual entry, live updates and invalid input", async ({ page }) => {
  await setMetricUsd(page);
  await page.goto("/en/fuel-cost-calculator");
  await page.getByLabel("Distance", { exact: true }).fill("250");
  await page.getByLabel("Fuel consumption", { exact: true }).fill("6.5");
  await page.getByLabel("Fuel price", { exact: true }).fill("1.80");
  await expect(page.getByTestId("result-headline")).toHaveText("$29.25");

  await page.getByLabel("Distance", { exact: true }).fill("500");
  await expect(page.getByTestId("result-headline")).toHaveText("$58.50");

  await page.getByLabel("Distance", { exact: true }).fill("12km");
  await expect(page.getByText("Enter a number, e.g. 42 or 42.5.")).toBeVisible();
  await expect(page.getByTestId("empty-result")).toContainText("Fix the highlighted fields");

  await page.getByLabel("Distance", { exact: true }).fill("0");
  await expect(page.getByText("Distance must be greater than 0.")).toBeVisible();
});

test("loan: shows a clear error when down payment exceeds the price", async ({ page }) => {
  await page.goto("/en/auto-loan-calculator");
  await page.getByLabel("Vehicle price", { exact: true }).fill("10000");
  await page.getByLabel("Down payment", { exact: true }).fill("15000");
  await page.getByLabel("APR", { exact: true }).fill("5");
  await page.getByLabel("Loan term, slider").fill("48");
  await expect(page.getByText("Down payment cannot exceed the vehicle price.")).toBeVisible();
});

test("switching the global unit system converts values and keeps the result", async ({ page }) => {
  await setMetricUsd(page);
  await page.goto("/en/fuel-cost-calculator");
  await page.getByLabel("Distance", { exact: true }).fill("100");
  await page.getByLabel("Fuel consumption", { exact: true }).fill("8");
  await page.getByLabel("Fuel price", { exact: true }).fill("1.5");
  await expect(page.getByTestId("result-headline")).toHaveText("$12.00");

  await page.getByRole("banner").getByLabel("Units").selectOption("us");
  await expect(page.getByLabel("Distance unit")).toHaveValue("mi");
  await expect(page.getByLabel("Distance", { exact: true })).toHaveValue("62.1371");
  await expect(page.getByLabel("Consumption unit")).toHaveValue("mpg");
  await expect(page.getByTestId("result-headline")).toHaveText("$12.00");
  await expect(page.getByText(/Converted entered values from km to mi/)).toBeVisible();

  // Preference persists to the next calculator.
  await page.goto("/en/car-maintenance-cost");
  await expect(page.getByLabel("Distance unit")).toHaveValue("mi");
});

test("currency selection changes formatting only", async ({ page }) => {
  await setMetricUsd(page);
  await page.goto("/en/fuel-cost-calculator");
  await page.getByRole("button", { name: "Load example" }).click();
  await expect(page.getByTestId("result-headline")).toHaveText("$29.25");
  await page.getByRole("banner").getByLabel("Currency").selectOption("EUR");
  await expect(page.getByTestId("result-headline")).toHaveText("€29.25");
});

test("the page stays light, also with a dark theme saved before", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.addInitScript(() =>
    localStorage.setItem(
      "roadsum:prefs",
      JSON.stringify({ v: 2, theme: "dark", unitSystem: "metric", currency: "EUR" }),
    ),
  );
  await page.goto("/en");
  await expect(page.locator("html")).toHaveCSS("background-color", "rgb(237, 241, 244)");
  await expect(page.getByRole("banner").getByLabel("Currency")).toHaveValue("EUR");
});

test("a Chinese car: declared figure, or the reader’s own", async ({ page }) => {
  await page.goto("/az");
  const car = page.getByRole("region", { name: "Avtomobiliniz nə qədər yandıracaq?" });
  await car.getByLabel("Məsafə", { exact: true }).fill("100");
  await pick(car.getByLabel("Marka"), "BYD");
  // One entry, so the year and the engine are chosen at once.
  await pick(car.getByLabel("Model"), "Destroyer 05");
  await expect(page.getByTestId("estimate-used")).toHaveText("4,6 L");
  await expect(car).toContainText("Elan edilmiş göstərici");
  await expect(car).toContainText("6,21");

  await pick(car.getByLabel("Marka"), "Changan");
  await pick(car.getByLabel("Model"), "UNI-S");
  await car.getByLabel("Mühərrik").selectOption("benzin");
  await expect(page.getByTestId("estimate-used")).toHaveCount(0);
  await car.getByLabel("Sərfiyyat", { exact: true }).fill("500");
  await expect(car).toContainText("Sərfiyyat çox yüksəkdir");
  await car.getByLabel("Sərfiyyat", { exact: true }).fill("10");
  await expect(page.getByTestId("estimate-used")).toHaveText("10 L");
  await expect(car).toContainText("13,50");
});

test("the calculators list every car, also those without a figure", async ({ page }) => {
  await page.goto("/az/fuel-cost-calculator");
  await page.locator("details summary").first().click();
  await pick(page.getByLabel("Marka"), "Changan");
  await pick(page.getByLabel("Model"), "UNI-Z");
  await page.getByLabel("Mühərrik").selectOption("1.5 L, 4 silindr, turbo");
  const own = page.getByLabel("Yanacaq sərfiyyatı", { exact: true });
  await expect(own).toHaveValue("7,1");
  await pick(page.getByLabel("Model"), "UNI-S");
  await page.getByLabel("Mühərrik").selectOption("benzin");
  await expect(page.getByText("Bu avtomobilin göstəricisi bizdə yoxdur")).toBeVisible();
  // The figure of the car chosen before does not stay behind.
  await expect(own).toHaveValue("");

  await page.goto("/az/ev-charging-cost");
  await pick(page.getByLabel("Marka"), "BYD");
  await pick(page.getByLabel("Model"), "Dolphin");
  await page.getByLabel("Məsafə", { exact: true }).fill("100");
  await page.getByLabel("1 kVt·saat qiyməti").fill("1");
  // Test data already include the charging losses; a figure from the car itself does not.
  await expect(page.getByTestId("result-headline")).toHaveText("15,90 ₼");
  await expect(page.getByText("Doldurma itkiləri")).toHaveCount(0);
  await page.getByLabel("Elektromobilin sərfiyyatı").fill("18");
  await expect(page.getByTestId("result-headline")).toHaveText("20,00 ₼");
  await expect(page.getByText("Doldurma itkiləri, 10%")).toBeVisible();
  await pick(page.getByLabel("Model"), "Seagull");
  await expect(page.getByText("Bu avtomobilin göstəricisi bizdə yoxdur")).toBeVisible();
  await expect(page.getByLabel("Elektromobilin sərfiyyatı")).toHaveValue("");
});

test("the source note goes away with the car", async ({ page }) => {
  await page.goto("/az/fuel-cost-calculator");
  await page.locator("details summary").first().click();
  await pick(page.getByLabel("Marka"), "Toyota");
  await pick(page.getByLabel("Model"), "Camry");
  await page.getByLabel("İl", { exact: true }).selectOption("2020");
  await page.getByLabel("Mühərrik").selectOption({ index: 1 });
  await expect(page.getByText("ABŞ sınaq")).toBeVisible();
  await pick(page.getByLabel("Marka"), "Audi");
  await expect(page.getByText("ABŞ sınaq")).toHaveCount(0);
});

test("the result downloads as an Excel file", async ({ page }) => {
  await page.goto("/az/auto-loan-calculator");
  const excel = page.getByRole("button", { name: "Excel faylını yüklə" });
  await expect(excel).toBeDisabled();
  await page.locator("[data-calculator] button").first().click();
  const [download] = await Promise.all([page.waitForEvent("download"), excel.click()]);
  expect(download.suggestedFilename()).toBe("roadsum-loan.xlsx");
});

test("gallons are offered only with US units, on the English pages", async ({ page }) => {
  await setMetricUsd(page);
  await page.goto("/en/fuel-cost-calculator");
  await expect(page.getByLabel("Fuel price unit")).toHaveCount(0);
  await expect(page.getByLabel("Consumption unit").locator("option")).toHaveCount(2);
  await page.getByRole("banner").getByLabel("Units").selectOption("us");
  await expect(page.getByLabel("Fuel price unit")).toHaveValue("gal");
  await page.goto("/az/fuel-cost-calculator");
  await expect(page.getByRole("banner").getByLabel("Ölçü vahidləri")).toHaveCount(0);
  await expect(page.getByLabel("Məsafə vahidi")).toHaveValue("km");
});

test("home in manat: example car, return trip, roads from Baku", async ({ page }) => {
  await page.goto("/az");
  const car = page.getByRole("region", { name: "Avtomobiliniz nə qədər yandıracaq?" });
  // 360 km × 6.9 L/100 km × 1.35 AZN
  await expect(car).toContainText("33,53");
  await car.getByText("Gediş-gəliş", { exact: true }).click();
  await expect(car).toContainText("67,07");
  await page.getByRole("button", { name: /Quba/ }).click();
  await expect(car.getByLabel("Məsafə", { exact: true })).toHaveValue("170");
  // 2 × 170 km
  await expect(car).toContainText("31,67");
  // The suggested manat price must not turn into dollars.
  await page.getByRole("banner").getByLabel("Valyuta").selectOption("USD");
  await expect(car.getByLabel("Yanacaq qiyməti", { exact: true })).toHaveValue("");
});

test("on a phone the current calculator’s tab is in view", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/ru/customs-calculator");
  const tab = page.getByRole("main").getByRole("link", { name: "Таможенные расходы", exact: true });
  await expect(tab).toBeInViewport({ ratio: 0.98 });
  await expect(tab).toHaveAttribute("aria-current", "page");
});

for (const locale of LOCALES) {
  test(`mobile layout has no horizontal overflow (${locale})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 780 });
    for (const route of PATHS.map((path) => localePath(locale, path))) {
      await page.goto(route);
      if (isCalculator(route)) await page.locator("[data-calculator] button").first().click();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `horizontal overflow on ${route}`).toBeLessThanOrEqual(0);
    }
  });
}

test("the mobile menu works", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/en");
  await page.getByRole("button", { name: "Menu" }).click();
  // The panel covers the page below the header.
  const panel = await page.getByRole("navigation", { name: "Mobile" }).locator("..").boundingBox();
  expect(panel?.height).toBeGreaterThan(700);
  await page
    .getByRole("navigation", { name: "Mobile" })
    .getByRole("link", { name: "Auto Loan" })
    .click();
  await expect(page).toHaveURL(/en\/auto-loan-calculator/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Auto loan calculator");
});

test("sitemap and robots.txt are reachable", async ({ request }) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBe(true);
  const xml = await sitemap.text();
  for (const route of ALL_ROUTES) expect(xml).toContain(route);
  const robots = await request.get("/robots.txt");
  expect(robots.ok()).toBe(true);
  expect(await robots.text()).toContain("Sitemap:");
});

test("each route has a unique title, description, canonical and one h1", async ({ page }) => {
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  for (const route of ALL_ROUTES) {
    await page.goto(route);
    const title = await page.title();
    const description = await page.locator('meta[name="description"]').getAttribute("content");
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(title, route).not.toBe("");
    expect(description, route).toBeTruthy();
    expect(canonical, route).toMatch(new RegExp(`${route}/$`));
    await expect(page.locator("h1"), route).toHaveCount(1);
    await expect(page.locator("html"), route).toHaveAttribute("lang", route.slice(1, 3));
    await expect(page.locator('link[rel="alternate"][hreflang]'), route).toHaveCount(4);
    titles.add(title);
    descriptions.add(description ?? "");
  }
  expect(titles.size).toBe(ALL_ROUTES.length);
  expect(descriptions.size).toBe(ALL_ROUTES.length);
});

test("all internal links resolve", async ({ page, request }) => {
  const hrefs = new Set<string>();
  for (const route of ALL_ROUTES) {
    await page.goto(route);
    const links = await page
      .locator('a[href^="/"]')
      .evaluateAll((els) => els.map((e) => e.getAttribute("href") ?? ""));
    links.forEach((h) => hrefs.add(h.split("#")[0] || "/"));
  }
  expect(hrefs.size).toBeGreaterThan(10);
  for (const href of hrefs) {
    const res = await request.get(href);
    expect(res.status(), href).toBe(200);
  }
});

test("unknown routes show the not-found page", async ({ page }) => {
  for (const path of ["/does-not-exist", "/az/does-not-exist"]) {
    const res = await page.goto(path);
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("404");
    await expect(page.getByRole("link", { name: "Azərbaycanca" })).toBeVisible();
  }
});

test("entries are still there after visiting another calculator, until a reload", async ({
  page,
}) => {
  await page.goto("/az/fuel-cost-calculator");
  const tab = (name: string) => page.getByRole("main").getByRole("link", { name, exact: true });
  const distance = page.getByLabel("Məsafə", { exact: true });
  const consumption = page.getByLabel("Yanacaq sərfiyyatı", { exact: true });
  await distance.fill("700");
  await page.getByRole("button", { name: "Aİ-95", exact: true }).click();
  await page.locator("details summary").first().click();
  await pick(page.getByLabel("Marka"), "Changan");
  await pick(page.getByLabel("Model"), "UNI-Z");
  await page.getByLabel("Mühərrik").selectOption({ index: 1 });
  await consumption.fill("8,5");
  await tab("Gömrük xərcləri").click();
  // The fuel page has a diesel button too, so wait until it is gone.
  await expect(page).toHaveURL(/customs-calculator/);
  await page.getByRole("radio", { name: "Dizel" }).check({ force: true });
  await tab("Yanacaq").click();
  await expect(distance).toHaveValue("700");
  await expect(consumption).toHaveValue("8,5");
  await expect(page.getByRole("button", { name: "Aİ-95", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.locator("details summary").first().click();
  await expect(page.getByLabel("Model")).toHaveValue("UNI-Z");
  await expect(page.getByLabel("Mühərrik")).toHaveValue("0");
  await tab("Gömrük xərcləri").click();
  await expect(page.getByRole("radio", { name: "Dizel" })).toBeChecked();
  await tab("Yanacaq").click();
  // A reset empties the chosen car too.
  await page.getByRole("button", { name: "Sıfırla" }).click();
  await expect(distance).toHaveValue("");
  await page.locator("details summary").first().click();
  await expect(page.getByLabel("Marka")).toHaveValue("");
  await distance.fill("700");
  await page.reload();
  // The example again.
  await expect(distance).toHaveValue("250");
});

test("the home page keeps the chosen car", async ({ page }) => {
  await page.goto("/az");
  const car = page.getByRole("region", { name: "Avtomobiliniz nə qədər yandıracaq?" });
  await pick(car.getByLabel("Marka"), "BYD");
  await pick(car.getByLabel("Model"), "Chazor");
  await expect(car).toContainText("22,36");
  await page.getByRole("main").getByRole("link", { name: "Avtokredit", exact: true }).click();
  await expect(page).toHaveURL(/auto-loan/);
  await page.goBack();
  await expect(car).toContainText("22,36");
  await expect(car.getByLabel("Model")).toHaveValue("Chazor");
});

test("a printout has every input and no closed boxes", async ({ page }) => {
  await page.goto("/az/customs-calculator");
  await page.locator("[data-calculator] button").first().click();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByText("1.500 $")).toBeVisible();
  await page.emulateMedia({ media: "screen" });
  await page.goto("/az/auto-loan-calculator");
  await page.locator("[data-calculator] button").first().click();
  const schedule = page.getByText("İllər üzrə ödəniş cədvəli");
  await expect(schedule).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(schedule).toBeHidden();
});

test("entries follow the reader to another language", async ({ page }) => {
  await page.goto("/az/fuel-cost-calculator");
  await page.getByLabel("Yanacaq sərfiyyatı", { exact: true }).fill("6,5");
  await page.getByLabel("Məsafə", { exact: true }).fill("1.500");
  await page.locator("header a[lang=en]").first().click();
  await expect(page.getByLabel("Fuel consumption", { exact: true })).toHaveValue("6.5");
  await expect(page.getByLabel("Distance", { exact: true })).toHaveValue(/^1.?500$/);
});

test("a model is found by typing, with the keyboard alone", async ({ page }) => {
  await page.goto("/az");
  const model = page.getByLabel("Model", { exact: true });
  const options = page.getByRole("listbox").getByRole("option");
  await expect(model).toHaveValue("Camry");
  await model.focus();
  await page.keyboard.type("coro");
  await expect(options.first()).toHaveText("Corolla");
  await page.keyboard.press("Enter");
  await expect(model).toHaveValue("Corolla");
  // What leads nowhere is undone.
  await page.keyboard.type("zzz");
  await expect(options).toHaveText("Heç nə tapılmadı");
  await page.keyboard.press("Tab");
  await expect(model).toHaveValue("Corolla");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await model.click();
  await expect(options.and(page.locator("[aria-selected=true]"))).toHaveText("Corolla");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox")).toHaveCount(0);
});

test("two cars are compared on the same trip", async ({ page }) => {
  await page.goto("/az");
  // Camry 2020: 360 km × 6.9 L × 1.35 = 33.53.
  await expect(page.getByText("33,53 ₼").filter({ visible: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Başqa maşınla müqayisə et" }).click();
  const second = page.getByRole("group", { name: "İkinci maşın" });
  await pick(second.getByLabel("Marka"), "BYD");
  await pick(second.getByLabel("Model"), "Chazor");
  await expect(second).toContainText("BYD Chazor bu yolda 11,18 ₼ ucuz başa gəlir.");
  await expect(second.getByLabel("Yanacaq qiyməti", { exact: true })).toHaveCount(0);
  // An electric car needs a price of its own.
  await pick(second.getByLabel("Marka"), "Tesla");
  await pick(second.getByLabel("Model"), "Model S P100D");
  await second.getByLabel("İl", { exact: true }).selectOption("2019");
  await second.getByLabel("Elektrik qiyməti").fill("0,1");
  await expect(second).toContainText("Tesla Model S P100D 2019 bu yolda");
});

test("a result is shared through WhatsApp where the browser has no share menu", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { value: undefined });
    window.open = (url) => {
      document.title = String(url);
      return null;
    };
  });
  await page.goto("/az");
  await page.getByRole("button", { name: "Paylaş" }).click();
  const url = new URL(await page.title());
  expect(url.host).toBe("wa.me");
  expect(url.searchParams.get("text")).toContain("Toyota Camry 2020");
  expect(url.searchParams.get("text")).toMatch(/33,53\s₼/);
  expect(url.searchParams.get("text")).toContain("/az");
});

test("customs: a chosen car fills in the fuel, the age and the engine size", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-28"));
  await page.goto("/az/customs-calculator");
  const engine = page.getByLabel("Mühərrikin həcmi", { exact: true });
  const fuel = (name: string) => page.getByRole("radio", { name });
  await pick(page.getByLabel("Marka"), "Volkswagen");
  await pick(page.getByLabel("Model"), "Jetta");
  await page.getByLabel("İl", { exact: true }).selectOption("2014");
  const variants = page.getByLabel("Mühərrik", { exact: true });
  const diesel = (await variants.locator("option").allTextContents()).find((o) => /dizel/.test(o));
  await variants.selectOption({ label: diesel });
  await expect(engine).toHaveValue("2000");
  await expect(fuel("Dizel")).toBeChecked();
  await expect(page.getByLabel("Yaşı")).toHaveValue("over7");
  await expect(page.getByText("Modelə görə, yuvarlaq rəqəmdir.")).toBeVisible();
  await engine.fill("1968");
  await expect(page.getByText("Modelə görə, yuvarlaq rəqəmdir.")).toHaveCount(0);
  // An electric car has no engine size; one that is unknown is asked for, not left over.
  await pick(page.getByLabel("Marka"), "BYD");
  await pick(page.getByLabel("Model"), "Dolphin");
  await expect(fuel("Elektrik")).toBeChecked();
  await expect(engine).toHaveCount(0);
  await pick(page.getByLabel("Marka"), "Changan");
  await pick(page.getByLabel("Model"), "UNI-S");
  await variants.selectOption("benzin");
  await expect(engine).toHaveValue("");
  await expect(page.getByText("Bu mühərrikin həcmi bizdə yoxdur.")).toBeVisible();
  await page.getByRole("button", { name: "Sıfırla" }).click();
  await expect(page.getByLabel("Marka")).toHaveValue("");
});

test("loan: the down payment slider follows the price until an amount is typed", async ({
  page,
}) => {
  await page.goto("/az/auto-loan-calculator");
  const price = page.getByLabel("Avtomobilin satış qiyməti");
  const down = page.getByLabel("İlkin ödəniş", { exact: true });
  const slider = page.getByLabel("İlkin ödəniş, sürüşdürmə");
  await page.getByRole("button", { name: "Sıfırla" }).click();
  await expect(down).toHaveValue("");
  await slider.fill("20");
  await expect(down).toHaveValue("");
  await price.fill("30000");
  await expect(down).toHaveValue("6.000");
  await price.fill("40000");
  await expect(down).toHaveValue("8.000");
  await down.fill("10000");
  await expect(slider).toHaveValue("25");
  await price.fill("50000");
  await expect(down).toHaveValue("10.000");
  await expect(slider).toHaveValue("20");
  await page.getByRole("button", { name: "Sıfırla" }).click();
  await expect(down).toHaveValue("");
  await expect(slider).toHaveValue("0");
});

test("the home page shows the cost of a month and a year", async ({ page }) => {
  await page.goto("/az");
  await expect(page.getByText("33,53 ₼").filter({ visible: true }).first()).toBeVisible();
  await page.getByText("Hər ay", { exact: true }).click();
  const distance = page.getByLabel("Aylıq məsafə", { exact: true });
  await expect(distance).toHaveValue("1.000");
  // 1000 km × 6.9 L × 1.35 = 93.15 a month.
  await expect(page.getByText("Aylıq yanacaq xərci, Toyota Camry 2020")).toBeVisible();
  await expect(page.getByText("93,15 ₼").filter({ visible: true }).first()).toBeVisible();
  await expect(page.getByTestId("estimate-year")).toHaveText("1.117,80 ₼");
  await distance.fill("2000");
  await expect(page.getByTestId("estimate-year")).toHaveText("2.235,60 ₼");
  // A road is one trip.
  await page.getByRole("button", { name: /^Quba/ }).click();
  await expect(page.getByLabel("Məsafə", { exact: true })).toHaveValue("170");
  await expect(page.getByTestId("estimate-year")).toHaveCount(0);
});

test("customs costs: charges are listed and the loan can be left out", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/az/customs-calculator");
  await page.getByLabel("Mühərrikin həcmi", { exact: true }).fill("2000");
  await page.getByLabel("Avtomobilin qiyməti", { exact: true }).fill("12000");
  await page.getByLabel("Daşınma və sığorta", { exact: true }).fill("1500");
  await expect(page.getByText("10.265,80 ₼").first()).toBeVisible();
  await expect(page.getByText("5.000,40 ₼").first()).toBeVisible();
  await page.getByLabel("Digər xərclər", { exact: true }).fill("500");
  const headline = page.getByTestId("result-headline");
  const withLoan = await headline.textContent();
  await expect(page.getByText("6.743,16 ₼").first()).toBeVisible();
  await page.getByLabel("İlkin ödəniş, sürüşdürmə").fill("50");
  await expect(headline).not.toHaveText(withLoan!);
  // Wrong terms do not matter once there is no loan.
  await page.getByLabel("Kreditin müddəti", { exact: true }).fill("abc");
  await expect(headline).toHaveCount(0);
  await page.getByText("Nağd", { exact: true }).click();
  await expect(headline).toHaveText("33.715,80 ₼");
  await expect(page.getByLabel("Kreditin müddəti", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Sıfırla" }).click();
  await expect(page.getByLabel("Avtomobilin qiyməti", { exact: true })).toHaveValue("");
  await expect(page.getByRole("radio", { name: "Kreditlə" })).toBeChecked();
  expect(errors).toEqual([]);
});

test("the old address of the import calculator leads to customs costs", async ({ page }) => {
  await page.goto("/az/car-import-cost/");
  await expect(page).toHaveURL(/\/az\/customs-calculator\/?$/);
});

test("a round trip doubles the cost of the distance", async ({ page }) => {
  await page.goto("/az/fuel-cost-calculator");
  await page.getByRole("button", { name: "Nümunəni yüklə" }).click();
  await expect(page.getByTestId("result-headline")).toHaveText("21,94 ₼");
  await page.getByText("Gediş-gəliş", { exact: true }).click();
  await expect(page.getByTestId("result-headline")).toHaveText("43,88 ₼");
  await expect(page.getByText("500 km üçün")).toBeVisible();
  await page.getByRole("button", { name: "Sıfırla" }).click();
  await expect(page.getByRole("radio", { name: "Bir istiqamət" })).toBeChecked();
});
