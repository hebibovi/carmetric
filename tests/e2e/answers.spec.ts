import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

test("a car's page answers the question and opens the estimate for it", async ({ page }) => {
  await page.goto("/az/fuel-costs/toyota-camry/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Toyota Camry");
  await expect(page.getByRole("main")).toContainText("6,9 L");
  await page.getByRole("link", { name: "Öz maşınınızla hesablayın" }).click();
  await expect(page.getByLabel("Model", { exact: true })).toHaveValue("Camry");
  await expect(page.getByTestId("scene-figure")).toBeVisible();
});

test("a road's page opens the estimate with its distance", async ({ page }) => {
  await page.goto("/en/fuel-costs/baku-sheki/");
  await expect(page.getByRole("main")).toContainText("300 km");
  await page.getByRole("link", { name: "Work it out for your car" }).click();
  await expect(page.getByLabel("Distance", { exact: true })).toHaveValue("300");
});

test("the list leads to every page, and they have no accessibility problems", async ({ page }) => {
  await page.goto("/ru/fuel-costs/");
  await expect(page.locator("main li.card")).toHaveCount(28);
  for (const path of ["", "bmw-528i/", "baku-ganja/"]) {
    await page.goto(`/ru/fuel-costs/${path}`);
    expect((await new AxeBuilder({ page }).analyze()).violations, path).toEqual([]);
  }
});

test("every page names a picture that exists", async ({ page }) => {
  for (const path of [
    "",
    "yearly-car-cost/",
    "fuel-costs/kia-rio/",
    "fuel-costs/baku-quba/",
    "about/",
  ]) {
    await page.goto(`/az/${path}`);
    const url = await page.locator('meta[property="og:image"]').getAttribute("content");
    const file = /og\/[a-z]+-az\.jpg$/.exec(url!)![0];
    expect(readFileSync(`public/${file}`).length, path).toBeGreaterThan(10_000);
  }
});

test("phones show the first field of the form without scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto("/az/");
  await expect(page.getByLabel("Marka")).toBeInViewport({ ratio: 1 });
});
