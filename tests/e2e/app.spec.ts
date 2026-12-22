import { expect, type Page, test } from "@playwright/test";
import { CALCULATORS, INFO_PAGES } from "../../lib/constants/calculators";

const ALL_ROUTES = ["/", ...CALCULATORS.map((c) => c.href), ...INFO_PAGES.map((p) => p.href)];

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
    if (!localStorage.getItem("carmetric:prefs")) {
      localStorage.setItem(
        "carmetric:prefs",
        JSON.stringify({ theme: "dark", unitSystem: "metric", currency: "USD" }),
      );
    }
  });
}

test("home page loads and links to every calculator", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Know what your car really costs.",
  );
  const list = page.getByRole("region", { name: "Calculators", exact: true });
  for (const c of CALCULATORS) {
    await expect(list.locator(`a[href="${c.href}/"]`)).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test("home estimate: distance and car model give fuel used and cost", async ({ page }) => {
  const errors = watchErrors(page);
  await setMetricUsd(page);
  await page.goto("/");
  await page.getByLabel("Distance", { exact: true }).fill("100");
  await page.getByLabel("Make").selectOption("Toyota");
  await page.getByLabel("Model").selectOption("Camry");
  await page.getByLabel("Year").selectOption("2015");
  await page.getByLabel("Engine").selectOption({ index: 1 });
  const car = page.getByRole("region", { name: "How much will your car use?" });
  await expect(page.getByTestId("estimate-used")).toHaveText(/^[89]\.\d L$/);
  await expect(car).toContainText("Add a price");
  await page.getByLabel("Fuel price", { exact: true }).fill("2");
  await expect(car).toContainText(/\$1[6-9]\.\d{2}/);
  await page.getByLabel("Make").selectOption("Honda");
  await expect(page.getByTestId("estimate-used")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("fuel: choosing a car fills in the consumption", async ({ page }) => {
  await setMetricUsd(page);
  await page.goto("/fuel-cost-calculator");
  await page.getByText("Don’t know your consumption? Find your car").click();
  await page.getByLabel("Make").selectOption("Toyota");
  await page.getByLabel("Model").selectOption("Prius");
  await page.getByLabel("Year").selectOption("2010");
  await expect(page.getByLabel("Fuel consumption", { exact: true })).toHaveValue("4.7");
});

test.describe("every calculator completes with valid inputs, without console errors", () => {
  for (const c of CALCULATORS) {
    test(c.name, async ({ page }) => {
      const errors = watchErrors(page);
      await setMetricUsd(page);
      await page.goto(c.href);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByTestId("empty-result")).toBeVisible();
      await page.getByRole("button", { name: "Load example" }).click();
      await expect(page.getByTestId("result-headline")).toHaveText(
        c.id === "customs" ? /^AZN\s[\d,]+\.\d{2}$/ : /^\$[\d,]+\.\d{2}$/,
      );
      await expect(page.getByRole("button", { name: "Copy result" })).toBeEnabled();
      expect(errors).toEqual([]);
    });
  }
});

test("fuel: manual entry, live updates and invalid input", async ({ page }) => {
  await setMetricUsd(page);
  await page.goto("/fuel-cost-calculator");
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
  await page.goto("/auto-loan-calculator");
  await page.getByLabel("Vehicle price", { exact: true }).fill("10000");
  await page.getByLabel("Down payment", { exact: true }).fill("15000");
  await page.getByLabel("APR", { exact: true }).fill("5");
  await page.getByRole("button", { name: "60", exact: true }).click();
  await expect(
    page.getByText("Down payment cannot exceed the vehicle price plus financed fees."),
  ).toBeVisible();
});

test("switching the global unit system converts values and keeps the result", async ({ page }) => {
  await setMetricUsd(page);
  await page.goto("/fuel-cost-calculator");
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
  await page.goto("/trip-cost-calculator");
  await expect(page.getByLabel("Distance unit")).toHaveValue("mi");
});

test("currency selection changes formatting only", async ({ page }) => {
  await setMetricUsd(page);
  await page.goto("/fuel-cost-calculator");
  await page.getByRole("button", { name: "Load example" }).click();
  await expect(page.getByTestId("result-headline")).toHaveText("$29.25");
  await page.getByRole("banner").getByLabel("Currency").selectOption("EUR");
  await expect(page.getByTestId("result-headline")).toHaveText("€29.25");
});

test("theme preference persists after refresh", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("banner").getByRole("button", { name: "Switch to light theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(
    page.getByRole("banner").getByRole("button", { name: "Switch to dark theme" }),
  ).toBeVisible();
});

test("mobile layout has no horizontal overflow and the menu works", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  for (const route of ALL_ROUTES) {
    await page.goto(route);
    if (CALCULATORS.some((c) => c.href === route)) {
      await page.getByRole("button", { name: "Load example" }).click();
    }
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `horizontal overflow on ${route}`).toBeLessThanOrEqual(0);
  }
  await page.goto("/");
  await page.getByRole("button", { name: "Menu" }).click();
  await page
    .getByRole("navigation", { name: "Mobile" })
    .getByRole("link", { name: "Auto Loan" })
    .click();
  await expect(page).toHaveURL(/auto-loan-calculator/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Auto loan calculator");
});

test("sitemap and robots.txt are reachable", async ({ request }) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBe(true);
  const xml = await sitemap.text();
  for (const route of ALL_ROUTES.filter((r) => r !== "/")) expect(xml).toContain(route);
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
    expect(canonical, route).toMatch(new RegExp(`${route === "/" ? "" : route}/$`));
    await expect(page.locator("h1"), route).toHaveCount(1);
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
  const res = await page.goto("/does-not-exist");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("That page doesn’t exist");
});
