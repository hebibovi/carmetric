import { expect, type Page, test } from "@playwright/test";

/** Holds the scripts back, as on a slow connection, and returns what lets them through. */
async function slowScripts(page: Page) {
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/*.js", async (route) => {
    await released;
    await route.continue();
  });
  return release;
}

test("choices made while the page is still loading are kept", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem("roadsum:prefs", '{"unitSystem":"metric","currency":"USD"}'),
  );
  const release = await slowScripts(page);
  await page.goto("/en/fuel-cost-calculator/", { waitUntil: "commit" });
  await page.getByRole("banner").getByLabel("Units").selectOption("us");
  await page.getByText("Round trip", { exact: true }).click();
  const distance = page.getByLabel("Distance", { exact: true });
  await distance.pressSequentially("12");
  release();
  await expect(page.getByLabel("Fuel price unit")).toHaveValue("gal");
  await expect(page.getByLabel("Round trip")).toBeChecked();
  await expect(distance).toBeFocused();
  // Typing goes on where it was.
  await distance.pressSequentially("50");
  await expect(distance).toHaveValue("1250");
  await distance.blur();
  await expect(distance).toHaveValue("1,250");
});

test("a button pressed while the page is still loading works once", async ({ page }) => {
  const release = await slowScripts(page);
  await page.goto("/en/auto-loan-calculator/", { waitUntil: "commit" });
  await page.getByRole("button", { name: "Load example" }).click();
  await page.getByLabel("Down payment, slider").fill("20");
  release();
  await expect(page.getByTestId("result-headline")).toBeVisible();
  await expect(page.getByLabel("Down payment, slider")).toHaveValue("20");
});

test("a choice made at the very moment the page starts is kept", async ({ page }) => {
  for (const delay of [0, 15, 30, 45, 60, 80, 100, 130]) {
    await page.addInitScript((ms) => {
      localStorage.setItem("roadsum:prefs", '{"unitSystem":"metric","currency":"USD"}');
      addEventListener("DOMContentLoaded", () =>
        setTimeout(() => {
          const units = document.querySelector<HTMLSelectElement>("header select")!;
          units.value = "us";
          units.dispatchEvent(new Event("change", { bubbles: true }));
        }, ms),
      );
    }, delay);
    await page.goto("/en/fuel-cost-calculator/");
    await expect(page.getByLabel("Fuel price unit"), `after ${delay} ms`).toHaveValue("gal");
  }
});
