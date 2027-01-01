import { expect, test } from "@playwright/test";
import { CALCULATORS } from "../../lib/constants/calculators";
import { LOCALES, localePath } from "../../lib/i18n/config";
import { pick } from "./pick";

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
      "roadsum:prefs",
      JSON.stringify({ unitSystem: "metric", currency: "AZN" }),
    ),
  );
  await page.goto("/en/fuel-cost-calculator/");
  const input = page.getByLabel("Distance", { exact: true });
  await input.focus();
  await expect(input.locator("xpath=ancestor::*[contains(@class, 'field-box')]")).toHaveCSS(
    "border-color",
    "rgb(43, 80, 109)",
  );
});

test("clicking the currency symbol focuses the field", async ({ page }) => {
  await page.goto("/en/auto-loan-calculator/");
  const input = page.getByLabel("Vehicle price");
  await input.locator("xpath=following-sibling::span/span").click();
  await expect(input).toBeFocused();
});

test("numbers start at the same place in money and other fields", async ({ page }) => {
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/", ...CALCULATORS.map((c) => c.href)]) {
      await page.goto(localePath("az", path));
      const insets = await page
        .locator("main form .field input[inputmode]:visible")
        .evaluateAll((els) =>
          els.map((el) => {
            const box = el.parentElement!.getBoundingClientRect();
            return Math.round(el.getBoundingClientRect().left - box.left);
          }),
        );
      expect(new Set(insets).size, `${path} at ${width}`).toBe(1);
      const clipped = await page
        .locator("main form input[inputmode]")
        .evaluateAll(
          (els) =>
            els.filter((el) => el.parentElement!.scrollWidth > el.parentElement!.clientWidth)
              .length,
        );
      expect(clipped, `${path} at ${width}`).toBe(0);
    }
  }
});

test("fuel type buttons fill in the price", async ({ page }) => {
  for (const path of ["/", "/fuel-cost-calculator"]) {
    await page.goto(localePath("az", path));
    const price = page.getByLabel("Yanacaq qiyməti", { exact: true });
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    for (const [name, value] of [
      ["Aİ-92", "1,35"],
      ["Aİ-95", "1,6"],
      ["Dizel", "1,3"],
    ]) {
      await button(name).click();
      await expect(price).toHaveValue(value);
      await expect(button(name)).toHaveAttribute("aria-pressed", "true");
    }
    // A price of one's own belongs to no button.
    await price.fill("2");
    await expect(button("Dizel")).toHaveAttribute("aria-pressed", "false");
  }
  // The prices are in manat, so other currencies get no buttons.
  await page.getByRole("banner").getByLabel("Valyuta").selectOption("EUR");
  await expect(page.getByRole("button", { name: "Aİ-92" })).toHaveCount(0);
});

test("the suggested price follows a diesel car, but a typed price stays", async ({ page }) => {
  await page.goto("/az/");
  const price = page.getByLabel("Yanacaq qiyməti", { exact: true });
  const pickCar = async (make: string, model: string, year: string, engine: RegExp) => {
    await pick(page.getByLabel("Marka", { exact: true }), make);
    await pick(page.getByLabel("Model", { exact: true }), model);
    await page.getByLabel("İl", { exact: true }).selectOption({ label: year });
    const select = page.getByLabel("Mühərrik", { exact: true });
    const label = (await select.locator("option").allTextContents()).find((o) => engine.test(o));
    await select.selectOption({ label });
  };
  await expect(price).toHaveValue("1,35");
  await pickCar("Volkswagen", "Jetta", "2014", /dizel/i);
  await expect(price).toHaveValue("1,3");
  await price.fill("2");
  await pickCar("Toyota", "Camry", "2020", /2\.5/);
  await expect(price).toHaveValue("2");
});

test("the unit list and its focus ring cover the whole unit box", async ({ page }) => {
  for (const locale of LOCALES) {
    for (const path of ["/", ...CALCULATORS.map((c) => c.href)]) {
      await page.goto(localePath(locale, path));
      const wrong = await page.locator(".unit-box").evaluateAll((boxes) =>
        boxes.flatMap((box) => {
          const b = box.getBoundingClientRect();
          const parts = [...box.querySelectorAll(":scope > span")].map((s) =>
            s.getBoundingClientRect(),
          );
          const overlap = parts.slice(1).some((p, i) => p.left < parts[i].right);
          const outside = parts.some((p) => p.left < b.left || p.right > b.right + 0.5);
          const select = box.querySelector("select")?.getBoundingClientRect();
          // The box's left border is not part of the select.
          const uneven = select && Math.abs(select.width - b.width) > 1.5;
          return overlap || outside || uneven ? [(box as HTMLElement).innerText] : [];
        }),
      );
      expect(wrong, `${locale} ${path}`).toEqual([]);
    }
  }
});

test("open lists have space on the left and stay on the screen", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const path of ["/", ...CALCULATORS.map((c) => c.href)]) {
    await page.goto(localePath("az", path));
    for (const select of await page.locator("select:visible").all()) {
      if (await select.isDisabled()) continue;
      await select.click();
      const option = select.locator("option:checked");
      await expect(option).toBeVisible();
      const gap = await option.evaluate((o) => parseFloat(getComputedStyle(o).paddingLeft));
      expect(gap).toBeGreaterThanOrEqual(8);
      const box = (await option.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(1280);
      await page.keyboard.press("Escape");
    }
  }
  // Choosing with the mouse and the keyboard both work.
  await page.goto("/az/fuel-cost-calculator/");
  const unit = page.getByLabel("Məsafə vahidi");
  await unit.click();
  await unit.locator("option", { hasText: "mil" }).click();
  await expect(unit).toHaveValue("mi");
  await unit.press("Enter");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  await expect(unit).toHaveValue("km");
});

test("phones keep the result in sight until it is reached", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 760 });
  const bar = page.getByTestId("result-bar");
  for (const c of CALCULATORS) {
    await page.goto(localePath("en", c.href));
    await expect(bar).toBeVisible();
    await page.getByRole("button", { name: "Reset" }).click();
    await expect(bar).toHaveCount(0);
    await page.getByRole("button", { name: "Load example" }).click();
    await expect(bar).toBeVisible();
    const headline = page.getByTestId("result-headline");
    await expect(bar).toContainText((await headline.textContent())!);
    await bar.click();
    await expect(headline).toBeInViewport();
    await expect(bar).toHaveCount(0);
  }
});

test("copy and print stay in view on a low screen", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 640 });
  for (const c of CALCULATORS) {
    await page.goto(localePath("en", c.href));
    await page.getByRole("button", { name: "Load example" }).click();
    const print = page.getByRole("button", { name: "Print" });
    await page
      .locator("aside")
      .evaluate((el) => window.scrollTo(0, el.parentElement!.offsetTop + 200));
    await expect(print, c.href).toBeInViewport({ ratio: 1 });
  }
});

test("maintenance needs only the prices", async ({ page }) => {
  await page.goto("/az/car-maintenance-cost/");
  await page.getByRole("button", { name: "Sıfırla" }).click();
  const item = page.getByRole("group", { name: "Şinlər", exact: true });
  await expect(item.getByLabel("Təkrarlanma")).toHaveValue("50.000");
  await page.getByLabel("İllik məsafəniz").fill("15000");
  await item.getByLabel("Hər dəfənin qiyməti").fill("700");
  // 700 × 15 000 / 50 000 ÷ 12
  await expect(page.getByTestId("result-headline")).toHaveText("17,50 ₼");
  await item.getByLabel("Təkrarlanma").fill("0");
  await expect(page.getByTestId("result-headline")).toHaveCount(0);
});

test("the manat price is suggested in gallons too, and again after a reset", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem("roadsum:prefs", JSON.stringify({ unitSystem: "us", currency: "AZN" })),
  );
  for (const path of ["/", "/fuel-cost-calculator"]) {
    await page.goto(localePath("en", path));
    // 1.35 × 3.785411784
    await expect(page.getByLabel("Fuel price", { exact: true })).toHaveValue("5.11");
  }
  const price = page.getByLabel("Fuel price", { exact: true });
  await price.fill("9");
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(price).toHaveValue("5.11");
  await page.getByRole("button", { name: "Load example" }).click();
  await expect(price).toHaveValue("5.11");
});

test("typing over a whole number replaces it, also when it was shown in groups", async ({
  page,
}) => {
  await page.goto("/az/auto-loan-calculator/");
  const price = page.getByLabel("Avtomobilin satış qiyməti");
  await page.getByRole("button", { name: "Sıfırla" }).click();
  await price.fill("32.000");
  await page.getByLabel("İllik faiz dərəcəsi", { exact: true }).fill("0");
  await page.getByLabel("Kreditin müddəti, sürüşdürmə").fill("12");
  await expect(page.getByTestId("result-headline")).toHaveText("2.666,67 ₼");
  await price.fill("32000");
  await price.blur();
  await expect(price).toHaveValue("32.000");
  await price.fill("24000");
  await expect(price).toHaveValue("24000");
  await price.blur();
  await page.getByRole("button", { name: "Sıfırla" }).focus();
  await page.keyboard.press("Tab");
  await expect(price).toBeFocused();
  await page.keyboard.type("12000");
  await expect(price).toHaveValue("12000");
  // A plain click still places the caret, for changing one digit.
  await price.blur();
  await price.click();
  expect(
    await price.evaluate((el: HTMLInputElement) => el.selectionEnd! - el.selectionStart!),
  ).toBe(0);
});

test("a diesel car brings the diesel price", async ({ page }) => {
  await page.goto("/az/fuel-cost-calculator/");
  await page.locator("details summary").first().click();
  await pick(page.getByLabel("Marka"), "BMW");
  await pick(page.getByLabel("Model"), "116d");
  await expect(page.getByRole("button", { name: "Dizel", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await pick(page.getByLabel("Marka"), "Changan");
  await pick(page.getByLabel("Model"), "UNI-Z");
  await page.getByLabel("Mühərrik").selectOption({ index: 1 });
  await expect(page.getByRole("button", { name: "Aİ-92", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("the loan sliders and their numbers go together", async ({ page }) => {
  await page.goto("/az/auto-loan-calculator/");
  const term = page.getByLabel("Kreditin müddəti", { exact: true });
  const termSlider = page.getByLabel("Kreditin müddəti, sürüşdürmə");
  const rate = page.getByLabel("İllik faiz dərəcəsi", { exact: true });
  const rateSlider = page.getByLabel("İllik faiz dərəcəsi, sürüşdürmə");
  await termSlider.fill("40");
  await expect(term).toHaveValue("40");
  await termSlider.press("ArrowRight");
  await expect(term).toHaveValue("41");
  await rateSlider.fill("15.5");
  await expect(rate).toHaveValue("15,5");
  // The slider has steps and ends; a typed number is kept as it is.
  await rate.fill("7,25");
  await term.fill("120");
  await expect(termSlider).toHaveValue("59");
  await page.getByLabel("Avtomobilin satış qiyməti").fill("32000");
  await expect(page.getByTestId("result-headline")).toBeVisible();
  await expect(rate).toHaveValue("7,25");
  await expect(term).toHaveValue("120");
  // A click on the number is for replacing it.
  await term.click();
  await page.keyboard.type("24");
  await expect(termSlider).toHaveValue("24");
});

test("electricity buttons fill in the home tariff or a station price", async ({ page }) => {
  await page.goto("/az/ev-charging-cost");
  const price = page.getByLabel("1 kVt·saat qiyməti", { exact: true });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  for (const [name, value] of [
    ["Evdə ≤200", "0,084"],
    ["Evdə ≤300", "0,1"],
    ["Evdə >300", "0,15"],
    ["Stansiyada", "0,3"],
  ]) {
    await button(name).click();
    await expect(price).toHaveValue(value);
    await expect(button(name)).toHaveAttribute("aria-pressed", "true");
  }
  const currency = page.getByRole("banner").getByLabel("Valyuta");
  // A suggested price is in manat; a typed one is the reader's own.
  await currency.selectOption("EUR");
  await expect(button("Stansiyada")).toHaveCount(0);
  await expect(price).toHaveValue("");
  await currency.selectOption("AZN");
  await price.fill("0,2");
  await expect(button("Stansiyada")).toHaveAttribute("aria-pressed", "false");
  await currency.selectOption("EUR");
  await expect(price).toHaveValue("0,2");
});

test("charging at home and at stations gives an average price", async ({ page }) => {
  await page.goto("/az/ev-charging-cost");
  await page.getByLabel("Məsafə", { exact: true }).fill("1000");
  await page.getByLabel("Elektromobilin sərfiyyatı", { exact: true }).fill("18");
  await page.getByRole("button", { name: "Evdə ≤300", exact: true }).click();
  const result = page.getByTestId("result-headline");
  // 200 kWh from the grid at 0.10
  await expect(result).toContainText("20,00");
  await page.getByLabel("Həm evdə, həm stansiyada doldururam").check();
  await expect(page.getByLabel("Stansiyada 1 kVt·saat qiyməti")).toHaveValue("0,3");
  await expect(page.getByRole("button", { name: "Stansiyada", exact: true })).toHaveCount(0);
  // 0.10 × 80% + 0.30 × 20% = 0.14
  await expect(result).toContainText("28,00");
  await page.getByLabel("Evdə doldurulan hissə, sürüşdürmə").fill("50");
  await expect(result).toContainText("40,00");
});

test("the EV page says when the price difference is earned back", async ({ page }) => {
  await page.goto("/az/ev-charging-cost");
  await page.getByRole("button", { name: "Sıfırla" }).click();
  await page.getByLabel("Məsafə", { exact: true }).fill("100");
  await page.getByLabel("Elektromobilin sərfiyyatı", { exact: true }).fill("18");
  await page.getByLabel("1 kVt·saat qiyməti", { exact: true }).fill("0,1");
  await page.getByLabel("Benzin və ya dizel avtomobili ilə müqayisə et").check();
  await page.getByLabel("Benzin/dizel sərfiyyatı").fill("10");
  await expect(page.getByLabel("Aylıq məsafə")).toHaveCount(0);
  await page.getByLabel("Elektromobilin qiymət fərqi").fill("4600");
  await expect(page.getByLabel("Aylıq məsafə")).toHaveValue("1.000");
  const payback = page.getByTestId("payback");
  // 13.50 − 2.00 per 100 km is 115 a month, so 40 months.
  await expect(payback).toContainText("3 il 4 ay");
  await expect(payback).toContainText("115,00");
  await page.getByLabel("1 kVt·saat qiyməti", { exact: true }).fill("1");
  await expect(payback).toContainText("özünü çıxarmır");
});
