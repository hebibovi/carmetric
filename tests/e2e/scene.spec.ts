import { expect, test } from "@playwright/test";
import { CALCULATORS } from "../../lib/constants/calculators";
import { pick } from "./pick";

test("the picture shows the same figure as the result", async ({ page }) => {
  for (const c of CALCULATORS) {
    await page.goto(`/az${c.href}`);
    const figure = page.getByTestId("scene-figure");
    const reset = page.getByRole("button", { name: "Sıfırla" });
    await reset.click();
    await expect(figure).toHaveCount(0);
    await page.locator("[data-calculator] button").first().click();
    const headline = await page.getByTestId("result-headline").textContent();
    await expect(figure, c.href).toContainText(headline!);
  }
  // Nothing is left over from the calculator before.
  await page.getByRole("main").getByRole("link", { name: "Avtokredit", exact: true }).click();
  await expect(page).toHaveURL(/auto-loan/);
  await page.getByRole("button", { name: "Sıfırla" }).click();
  await expect(page.getByTestId("scene-figure")).toHaveCount(0);
});

test("every picture of the scenes loads", async ({ page }) => {
  for (const path of ["/", ...CALCULATORS.map((c) => c.href)]) {
    await page.goto(`/az${path}`, { waitUntil: "load" });
    const broken = await page.evaluate(
      () =>
        [...document.querySelectorAll<HTMLImageElement>(".scene img")].filter(
          (i) => !i.naturalWidth,
        ).length,
    );
    expect(broken, path).toBe(0);
  }
});

test("the road moves, stops with the button and goes on", async ({ page }) => {
  await page.goto("/az");
  const at = () => page.locator(".scene-road").evaluate((el) => getComputedStyle(el).transform);
  const moves = async () => {
    const before = await at();
    await page.waitForTimeout(250);
    return before !== (await at());
  };
  await expect.poll(moves).toBe(true);
  await page.getByRole("button", { name: "Animasiyanı dayandır" }).click();
  await expect.poll(moves).toBe(false);
  await page.getByRole("button", { name: "Animasiyanı işə sal" }).click();
  await expect.poll(moves).toBe(true);
});

test("nothing moves for a visitor who asked for less motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/az");
  await expect(page.locator(".scene-pause")).toBeHidden();
  expect(
    await page.evaluate(
      () => document.querySelector(".scene")!.getAnimations({ subtree: true }).length,
    ),
  ).toBe(0);
});

test("the chosen make drives on the home page", async ({ page }) => {
  await page.goto("/az");
  const body = page.locator(".scene-car > img");
  await expect(body).toHaveAttribute("src", /bmw/);
  const car = page.getByRole("region", { name: "Avtomobiliniz nə qədər yandıracaq?" });
  await pick(car.getByLabel("Marka"), "Mercedes-Benz");
  await pick(car.getByLabel("Model"), "E350");
  await car.getByLabel("İl", { exact: true }).selectOption("2014");
  await car.getByLabel("Mühərrik").selectOption({ index: 1 });
  await expect(body).toHaveAttribute("src", /eclass/);
  await pick(car.getByLabel("Marka"), "Tesla");
  await pick(car.getByLabel("Model"), "Model S P100D");
  await car.getByLabel("İl", { exact: true }).selectOption("2019");
  await expect(body).toHaveAttribute("src", /tesla/);
});

test("the down payment paints the car", async ({ page }) => {
  await page.goto("/az/auto-loan-calculator");
  await page.getByRole("button", { name: "Sıfırla" }).click();
  await expect(page.locator(".scene-mark")).toHaveCount(0);
  await page.locator("[data-calculator] button").first().click();
  // 5,000 of 32,000.
  await expect(page.locator(".scene-mark")).toBeVisible();
  await expect(page.locator(".scene-split")).toHaveText("İlkin ödəniş 16 %Kredit 84 %");
});
