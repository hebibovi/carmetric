// @vitest-environment jsdom
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FuelCalculator } from "@/components/calculators/FuelCalculator";
import { TripCalculator } from "@/components/calculators/TripCalculator";
import { LoanCalculator } from "@/components/calculators/LoanCalculator";
import { MaintenanceCalculator } from "@/components/calculators/MaintenanceCalculator";
import { EvCalculator } from "@/components/calculators/EvCalculator";
import { OwnershipCalculator } from "@/components/calculators/OwnershipCalculator";
import { NumberField } from "@/components/forms/fields";
import { ThemeToggle } from "@/components/layout/PreferenceControls";
import { MobileNavigation } from "@/components/layout/MobileNavigation";
import { __resetPreferencesCache, PREFS_KEY } from "@/lib/storage/preferences";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

function setPrefs(prefs: Record<string, string>) {
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  __resetPreferencesCache();
}

beforeEach(() => {
  localStorage.clear();
  __resetPreferencesCache();
  setPrefs({ theme: "dark", unitSystem: "metric", currency: "USD" });
});
afterEach(() => {
  document.documentElement.removeAttribute("data-theme");
});

const headline = () => screen.getByTestId("result-headline").textContent;

async function fillFuel(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Distance"), "250");
  await user.type(screen.getByLabelText("Fuel consumption"), "6.5");
  await user.type(screen.getByLabelText("Fuel price"), "1.80");
}

describe("NumberField", () => {
  it("associates errors with the input", () => {
    render(<NumberField label="Distance" value="x" onChange={() => {}} error="Enter a number." />);
    const input = screen.getByLabelText("Distance");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription(/Enter a number\./);
  });
});

describe("FuelCalculator", () => {
  it("shows the empty state, then a result that updates as inputs change", async () => {
    const user = userEvent.setup();
    render(<FuelCalculator />);
    expect(screen.getByTestId("empty-result")).toBeInTheDocument();
    await fillFuel(user);
    expect(headline()).toBe("$29.25");
    await user.clear(screen.getByLabelText("Distance"));
    await user.type(screen.getByLabelText("Distance"), "500");
    expect(headline()).toBe("$58.50");
  });

  it("shows required errors only after a field is touched", async () => {
    const user = userEvent.setup();
    render(<FuelCalculator />);
    expect(screen.queryByText("Distance is required.")).not.toBeInTheDocument();
    await user.click(screen.getByLabelText("Distance"));
    await user.tab();
    expect(screen.getByText("Distance is required.")).toBeInTheDocument();
  });

  it("rejects malformed and negative input with field-specific messages", async () => {
    const user = userEvent.setup();
    render(<FuelCalculator />);
    await user.type(screen.getByLabelText("Distance"), "1,234");
    expect(screen.getByLabelText("Distance")).toHaveAccessibleDescription(/dot for decimals/);
    await user.type(screen.getByLabelText("Fuel price"), "-2");
    expect(screen.getByText("Fuel price cannot be negative.")).toBeInTheDocument();
    expect(screen.getByText("Fix the highlighted fields")).toBeInTheDocument();
  });

  it("converts entered values when the unit changes, keeping the result", async () => {
    const user = userEvent.setup();
    render(<FuelCalculator />);
    await fillFuel(user);
    await user.selectOptions(screen.getByLabelText("Distance unit"), "mi");
    expect(screen.getByLabelText("Distance")).toHaveValue("155.3428");
    await user.selectOptions(screen.getByLabelText("Consumption unit"), "mpg");
    await user.selectOptions(screen.getByLabelText("Fuel price unit"), "gal");
    expect(screen.getByLabelText("Fuel price")).toHaveValue("6.8137");
    expect(headline()).toBe("$29.25");
    expect(screen.getByText(/Converted entered values from/)).toBeInTheDocument();
  });

  it("formats with the selected currency", async () => {
    setPrefs({ theme: "dark", unitSystem: "metric", currency: "EUR" });
    const user = userEvent.setup();
    render(<FuelCalculator />);
    await fillFuel(user);
    expect(headline()).toBe("€29.25");
  });

  it("uses US units when that is the preference", async () => {
    setPrefs({ theme: "dark", unitSystem: "us", currency: "USD" });
    const user = userEvent.setup();
    render(<FuelCalculator />);
    expect(screen.getByLabelText("Distance unit")).toHaveValue("mi");
    await user.click(screen.getByRole("button", { name: "Load example" }));
    expect(headline()).toBe("$35.00");
  });

  it("resets the form", async () => {
    const user = userEvent.setup();
    render(<FuelCalculator />);
    await fillFuel(user);
    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByLabelText("Distance")).toHaveValue("");
    expect(screen.getByTestId("empty-result")).toBeInTheDocument();
  });

  it("copies the result and confirms it", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<FuelCalculator />);
    const copy = screen.getByRole("button", { name: "Copy result" });
    expect(copy).toBeDisabled();
    await fillFuel(user);
    await user.click(copy);
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("Total fuel cost: $29.25"));
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
    expect(screen.getByText("Result copied to clipboard.")).toBeInTheDocument();
  });
});

describe("other calculators", () => {
  it("trip: example, return toggle and per-person split", async () => {
    const user = userEvent.setup();
    render(<TripCalculator />);
    await user.click(screen.getByRole("button", { name: "Load example" }));
    // 640 km × 7 / 100 × 1.75 = 78.40 + 24 + 30 = 132.40
    expect(headline()).toBe("$132.40");
    expect(screen.getByText("Per person (3)")).toBeInTheDocument();
    await user.click(screen.getByLabelText("Return journey (double the distance)"));
    expect(headline()).toBe("$93.20");
  });

  it("loan: zero APR and financed fees", async () => {
    const user = userEvent.setup();
    render(<LoanCalculator />);
    await user.type(screen.getByLabelText("Vehicle price"), "12000");
    await user.type(screen.getByLabelText("APR"), "0");
    await user.click(screen.getByRole("button", { name: "48" }));
    expect(headline()).toBe("$250.00");
    await user.type(screen.getByLabelText("Fees"), "480");
    expect(headline()).toBe("$250.00");
    await user.click(screen.getByLabelText("Add fees to the loan"));
    expect(headline()).toBe("$260.00");
  });

  it("loan: rejects a down payment above the price", async () => {
    const user = userEvent.setup();
    render(<LoanCalculator />);
    await user.type(screen.getByLabelText("Vehicle price"), "10000");
    await user.type(screen.getByLabelText("Down payment"), "12000");
    await user.type(screen.getByLabelText("APR"), "5");
    await user.type(screen.getByLabelText("Loan term"), "36");
    expect(
      screen.getByText("Down payment cannot exceed the vehicle price plus financed fees."),
    ).toBeInTheDocument();
  });

  it("maintenance: lists distance items as not included without annual distance", async () => {
    const user = userEvent.setup();
    render(<MaintenanceCalculator />);
    await user.click(screen.getByRole("button", { name: "Load example" }));
    // 90 + 210 + 131.25 + 36 + 60 + 60 + 400 + 100 = 1087.25 ÷ 12
    expect(headline()).toBe("$90.60");
    await user.clear(screen.getByLabelText("Distance per year"));
    expect(screen.getByText(/Not included — add your annual distance/)).toBeInTheDocument();
  });

  it("ev: switches between single and split pricing", async () => {
    const user = userEvent.setup();
    render(<EvCalculator />);
    await user.click(screen.getByRole("button", { name: "Load example" }));
    // 1500 × 17 / 100 = 255 kWh ÷ 0.9 = 283.33 × 0.28 = 79.33
    expect(headline()).toBe("$79.33");
    await user.click(screen.getByLabelText("Home + public"));
    // 283.33 × (0.8 × 0.25 + 0.2 × 0.55) = 283.33 × 0.31 = 87.83
    expect(headline()).toBe("$87.83");
  });

  it("ownership: toggles between cash-flow and economic views", async () => {
    const user = userEvent.setup();
    render(<OwnershipCalculator />);
    await user.click(screen.getByRole("button", { name: "Load example" }));
    const cash = headline();
    await user.click(screen.getByLabelText("Economic cost"));
    expect(headline()).not.toBe(cash);
    const aside = screen.getByRole("complementary", { name: "Ownership cost result" });
    expect(within(aside).getByText("Depreciation (estimate)")).toBeInTheDocument();
    expect(within(aside).queryByText("Loan / finance payments")).not.toBeInTheDocument();
  });
});

describe("ThemeToggle", () => {
  it("switches theme and persists it", async () => {
    const user = userEvent.setup();
    render(<ThemeToggle />);
    await user.click(screen.getByRole("button", { name: "Switch to light theme" }));
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    expect(JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}").theme).toBe("light");
    expect(screen.getByRole("button", { name: "Switch to dark theme" })).toBeInTheDocument();
  });
});

describe("MobileNavigation", () => {
  it("opens and closes accessibly", async () => {
    const user = userEvent.setup();
    render(<MobileNavigation />);
    const button = screen.getByRole("button", { name: "Menu" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    await user.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    const nav = screen.getByRole("navigation", { name: "Mobile" });
    expect(within(nav).getAllByRole("link")).toHaveLength(11);
    expect(within(nav).getAllByRole("link")[0]).toHaveFocus();
    await act(async () => {
      await user.keyboard("{Escape}");
    });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveFocus();
  });
});
