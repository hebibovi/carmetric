import { expect, test } from "@playwright/test";

test("the charging map loads from PlugShare only when asked for", async ({ page }) => {
  const asked: string[] = [];
  await page.route("https://www.plugshare.com/**", (route) => {
    asked.push(route.request().url());
    return route.fulfill({ contentType: "text/html", body: "<p>map</p>" });
  });
  await page.goto("/az/ev-charging-cost/");
  await page.getByText("Bakı", { exact: true }).click();
  await page.getByText("Bütün ölkə", { exact: true }).click();
  expect(asked).toEqual([]);

  await page.getByRole("button", { name: "Xəritəni göstər" }).click();
  const map = page.getByTitle("Zaryadka yerlərinin xəritəsi");
  await expect(map.contentFrame().getByText("map")).toBeVisible();
  expect(new URL(asked[0]).searchParams.get("latitude")).toBe("40.3");

  await page.getByText("Yaxınlığımda", { exact: true }).click();
  await expect(map).not.toHaveAttribute("src", /latitude/);
  await expect(map).toHaveAttribute("allow", "geolocation");
});
