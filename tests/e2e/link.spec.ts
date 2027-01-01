import { expect, type Page, test } from "@playwright/test";
import { pick } from "./pick";

/** Presses Share and gives back the link in the message. */
async function share(page: Page): Promise<string> {
  await page.evaluate(() => {
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async ({ text }: { text: string }) => {
        document.body.dataset.shared = text;
      },
    });
  });
  await page.getByRole("button", { name: /^(Paylaş|Share)$/ }).click();
  const text = await page.evaluate(() => document.body.dataset.shared ?? "");
  return text.split("\n").at(-1)!;
}

test("the link of the home page opens the same car, trip and comparison", async ({
  page,
  browser,
}) => {
  await page.goto("/az/");
  await pick(page.getByLabel("Marka"), "Changan");
  await pick(page.getByLabel("Model"), "UNI-Z");
  await page.getByLabel("Mühərrik").selectOption({ index: 1 });
  await page.getByText("Gediş-gəliş", { exact: true }).click();
  await page.getByLabel("Məsafə", { exact: true }).fill("120,5");
  await page.getByRole("button", { name: "Aİ-95" }).click();
  await page.getByRole("button", { name: "Başqa maşınla müqayisə et" }).click();
  const second = page.getByRole("group", { name: "İkinci maşın" });
  await pick(second.getByLabel("Marka"), "Tesla");
  await pick(second.getByLabel("Model"), "Model S P100D");
  await second.getByLabel("İl", { exact: true }).selectOption("2019");
  await second.getByLabel("Elektrik qiyməti").fill("0,3");
  // The result and, below it, the comparison.
  const results = (p: Page) =>
    p.locator("[aria-live=polite][aria-atomic=true]").filter({ hasText: "UNI-Z" });
  await expect(results(page)).toHaveCount(2);
  const before = await results(page).allInnerTexts();
  const secondBefore = await second.innerText();
  const link = await share(page);

  // Somebody else, whose browser would suggest another currency.
  const other = await (await browser.newContext({ locale: "en-US" })).newPage();
  const asked: string[] = [];
  other.on("request", (r) => asked.push(r.url()));
  await other.goto(link);
  await expect(results(other)).toHaveCount(2);
  expect(await results(other).allInnerTexts()).toEqual(before);
  await expect(other.getByLabel("Məsafə", { exact: true })).toHaveValue("120,5");
  await expect(other.getByLabel("Marka").first()).toHaveValue("Changan");
  await expect(other.getByRole("button", { name: "Aİ-95" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const otherSecond = other.getByRole("group", { name: "İkinci maşın" });
  await expect(otherSecond).toContainText("Tesla");
  expect(await otherSecond.innerText()).toBe(secondBefore);
  expect(new URL(other.url()).hash).toBe("");
  expect(asked.filter((url) => url.includes("120"))).toEqual([]);
  await other.context().close();
});

test("a link keeps its currency and units without changing the reader's own", async ({ page }) => {
  await page.goto("/en/fuel-cost-calculator/");
  const header = page.getByRole("banner");
  await header.getByLabel("Currency").selectOption("EUR");
  const figures =
    "#s=fuel&currency=USD&system=us&fuel_=1&fuel_distance=300&fuel_consumption=30&fuel_fuelPrice=3.5" +
    "&fuel-distance=mi&fuel-consumption=mpg&fuel-priceVolume=gal&fuel.priceSource=own";
  await page.goto(`/en/fuel-cost-calculator/${figures}`);
  await expect(page.getByTestId("result-headline")).toContainText("$35.00");
  await expect(header.getByLabel("Currency")).toHaveValue("USD");
  await page.reload();
  await expect(header.getByLabel("Currency")).toHaveValue("EUR");
});

test("figures written for a comma are read on an English page", async ({ page }) => {
  await page.goto(
    "/en/fuel-cost-calculator/#s=fuel&currency=AZN&system=metric&comma=1&fuel_=1" +
      "&fuel_distance=100&fuel_consumption=6%2C5&fuel_fuelPrice=2&fuel-distance=mpg&fuel.priceSource=own",
  );
  await expect(page.getByTestId("result-headline")).toContainText("13.00");
});

test("each calculator can be shared", async ({ page }) => {
  for (const path of [
    "fuel-cost-calculator",
    "auto-loan-calculator",
    "car-maintenance-cost",
    "ev-charging-cost",
    "customs-calculator",
  ]) {
    await page.goto(`/az/${path}/`);
    await page.getByRole("button", { name: "Nümunəni yüklə" }).click();
    const headline = page.getByTestId("result-headline");
    const figure = await headline.innerText();
    const link = await share(page);
    await page.goto("about:blank");
    await page.goto(link);
    await expect(headline, path).toHaveText(figure);
    await expect(page).toHaveURL(new RegExp(`/az/${path}/$`));
  }
});
