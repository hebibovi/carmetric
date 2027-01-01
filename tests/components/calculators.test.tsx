// @vitest-environment jsdom
import { fireEvent, act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FuelCalculator } from "@/components/calculators/FuelCalculator";
import { LoanCalculator } from "@/components/calculators/LoanCalculator";
import { MaintenanceCalculator } from "@/components/calculators/MaintenanceCalculator";
import { EvCalculator } from "@/components/calculators/EvCalculator";
import { NumberField } from "@/components/forms/fields";
import { MobileNavigation } from "@/components/layout/MobileNavigation";
import { __forgetAll } from "@/lib/storage/kept";
import { __resetPreferencesCache, PREFS_KEY } from "@/lib/storage/preferences";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

function setPrefs(prefs: Record<string, string>) {
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  __resetPreferencesCache();
}

beforeEach(() => {
  __forgetAll();
  localStorage.clear();
  __resetPreferencesCache();
  setPrefs({ unitSystem: "metric", currency: "USD" });
});

/** A page opens with the example; this leaves the form empty. */
async function renderEmpty(calculator: ReactElement) {
  render(calculator);
  await screen.findByTestId("result-headline");
  fireEvent.click(screen.getByRole("button", { name: "Reset" }));
}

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
  it("opens with the example, but not over what was typed already", async () => {
    const { unmount } = render(<FuelCalculator />);
    await screen.findByTestId("result-headline");
    expect(headline()).toBe("$29.25");
    unmount();
    __forgetAll();
    render(<FuelCalculator />);
    fireEvent.change(screen.getByLabelText("Distance"), { target: { value: "7" } });
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(screen.getByLabelText("Distance")).toHaveValue("7");
    expect(screen.getByTestId("empty-result")).toBeInTheDocument();
  });

  it("shows the empty state, then a result that updates as inputs change", async () => {
    const user = userEvent.setup();
    await renderEmpty(<FuelCalculator />);
    expect(screen.getByTestId("empty-result")).toBeInTheDocument();
    await fillFuel(user);
    expect(headline()).toBe("$29.25");
    await user.clear(screen.getByLabelText("Distance"));
    await user.type(screen.getByLabelText("Distance"), "500");
    expect(headline()).toBe("$58.50");
  });

  it("shows required errors only after a field is touched", async () => {
    const user = userEvent.setup();
    await renderEmpty(<FuelCalculator />);
    expect(screen.queryByText("Distance is required.")).not.toBeInTheDocument();
    await user.click(screen.getByLabelText("Distance"));
    await user.tab();
    expect(screen.getByText("Distance is required.")).toBeInTheDocument();
  });

  it("rejects malformed and negative input with field-specific messages", async () => {
    const user = userEvent.setup();
    await renderEmpty(<FuelCalculator />);
    await user.type(screen.getByLabelText("Distance"), "1,5");
    expect(screen.getByLabelText("Distance")).toHaveAccessibleDescription(/dot for decimals/);
    await user.type(screen.getByLabelText("Fuel price"), "-2");
    expect(screen.getByText("Fuel price cannot be negative.")).toBeInTheDocument();
    expect(screen.getByText("Fix the highlighted fields")).toBeInTheDocument();
  });

  it("converts entered values when the unit changes, keeping the result", async () => {
    setPrefs({ unitSystem: "us", currency: "USD" });
    const user = userEvent.setup();
    await renderEmpty(<FuelCalculator />);
    await user.type(screen.getByLabelText("Distance"), "300");
    await user.type(screen.getByLabelText("Fuel consumption"), "30");
    await user.type(screen.getByLabelText("Fuel price"), "3.5");
    expect(headline()).toBe("$35.00");
    await user.selectOptions(screen.getByLabelText("Distance unit"), "km");
    expect(screen.getByLabelText("Distance")).toHaveValue("482.8032");
    await user.selectOptions(screen.getByLabelText("Consumption unit"), "L/100km");
    await user.selectOptions(screen.getByLabelText("Fuel price unit"), "L");
    expect(screen.getByLabelText("Fuel price")).toHaveValue("0.9246");
    expect(headline()).toBe("$35.00");
    expect(screen.getByText(/Converted entered values from/)).toBeInTheDocument();
  });

  it("formats with the selected currency", async () => {
    setPrefs({ unitSystem: "metric", currency: "EUR" });
    const user = userEvent.setup();
    await renderEmpty(<FuelCalculator />);
    await fillFuel(user);
    expect(headline()).toBe("€29.25");
  });

  it("uses US units when that is the preference", async () => {
    setPrefs({ unitSystem: "us", currency: "USD" });
    const user = userEvent.setup();
    await renderEmpty(<FuelCalculator />);
    expect(screen.getByLabelText("Distance unit")).toHaveValue("mi");
    await user.click(screen.getByRole("button", { name: "Load example" }));
    expect(headline()).toBe("$35.00");
  });

  it("resets the form", async () => {
    const user = userEvent.setup();
    await renderEmpty(<FuelCalculator />);
    await fillFuel(user);
    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByLabelText("Distance")).toHaveValue("");
    expect(screen.getByTestId("empty-result")).toBeInTheDocument();
  });

  it("copies the result and confirms it", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    await renderEmpty(<FuelCalculator />);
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
  it("loan: zero APR", async () => {
    const user = userEvent.setup();
    await renderEmpty(<LoanCalculator />);
    await user.type(screen.getByLabelText("Vehicle price"), "12000");
    await user.type(screen.getByLabelText("APR"), "0");
    fireEvent.change(screen.getByLabelText("Loan term, slider"), { target: { value: "48" } });
    expect(headline()).toBe("$250.00");
    await user.type(screen.getByLabelText("Down payment"), "2400");
    expect(headline()).toBe("$200.00");
  });

  it("loan: rejects a down payment above the price", async () => {
    const user = userEvent.setup();
    await renderEmpty(<LoanCalculator />);
    await user.type(screen.getByLabelText("Vehicle price"), "10000");
    await user.type(screen.getByLabelText("Down payment"), "12000");
    await user.type(screen.getByLabelText("APR"), "5");
    await user.type(screen.getByLabelText("Loan term"), "36");
    expect(screen.getByText("Down payment cannot exceed the vehicle price.")).toBeInTheDocument();
  });

  it("maintenance: lists distance items as not included without annual distance", async () => {
    const user = userEvent.setup();
    await renderEmpty(<MaintenanceCalculator />);
    await user.click(screen.getByRole("button", { name: "Load example" }));
    // 135 + 210 + 131.25 + 36 + 60 + 400 = 972.25 ÷ 12
    expect(headline()).toBe("$81.02");
    await user.clear(screen.getByLabelText("Distance per year"));
    expect(screen.getByText(/Not included — add your annual distance/)).toBeInTheDocument();
  });

  it("ev: adds the charging loss to a typed consumption", async () => {
    const user = userEvent.setup();
    await renderEmpty(<EvCalculator />);
    await user.click(screen.getByRole("button", { name: "Load example" }));
    // 1500 × 17 / 100 = 255 kWh ÷ 0.9 = 283.33 × 0.28 = 79.33
    expect(headline()).toBe("$79.33");
    expect(screen.getByText("Charging losses, 10%")).toBeInTheDocument();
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
    expect(within(nav).getAllByRole("link")).toHaveLength(12);
    expect(within(nav).getAllByRole("link")[0]).toHaveFocus();
    await act(async () => {
      await user.keyboard("{Escape}");
    });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveFocus();
  });
});
