import type { Locator } from "@playwright/test";

/** Chooses from a list that is searched by typing, such as the car makes. */
export async function pick(field: Locator, name: string) {
  // The open list has a label of its own, which would match the field's locator too.
  const input = field.and(field.page().getByRole("combobox"));
  await input.click();
  await input.fill(name);
  await field.page().getByRole("option", { name, exact: true }).click();
}
