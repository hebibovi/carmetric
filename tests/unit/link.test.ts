import { describe, expect, it } from "vitest";
import { readLink, type SharedForm, writeLink } from "@/lib/share/link";

const AZN = { currency: "AZN", unitSystem: "metric" } as const;
const form: SharedForm = {
  values: { distance: "360", fuelPrice: "1,35", consumption: "" },
  units: { distance: "km", priceVolume: "L" },
  system: "metric",
  decimalComma: true,
};
const car = {
  make: "toyota",
  model: "Camry",
  year: "2020",
  variant: "1",
  engine: "2.5 L, 4 cyl, automatic",
};

describe("links to a calculation", () => {
  it("bring back what was kept", () => {
    const kept: Record<string, unknown> = {
      home: form,
      "home.car": car,
      "home.back": true,
      "home.mix": "combined",
    };
    const link = writeLink("home", AZN, (key) => kept[key]);
    const shared = readLink("home", `#${link}`)!;
    expect(shared.preferences).toEqual(AZN);
    expect(shared.kept.get("home")).toEqual({
      ...form,
      values: { distance: "360", fuelPrice: "1,35" },
    });
    expect(shared.kept.get("home.back")).toBe(true);
    expect(shared.kept.has("home.mix")).toBe(false);
    expect(shared.cars[0].car).toEqual(car);
  });

  it("drop anything that the page could not have written", () => {
    const base = "#s=home&currency=AZN&system=metric";
    expect(readLink("home", "#estimate-heading")).toBeNull();
    expect(readLink("fuel", base)).toBeNull();
    expect(readLink("home", base.replace("AZN", "XYZ"))).toBeNull();
    expect(readLink("home", `${base}&home_distance=${"9".repeat(5000)}`)).toBeNull();
    const shared = readLink(
      "home",
      `${base}&home_=1&home_distance=${"9".repeat(50)}&home.mix=<b>&home.vehicle=x`,
    )!;
    expect([...shared.kept.keys()]).toEqual(["home"]);
    expect((shared.kept.get("home") as SharedForm).values).toEqual({});
    expect(readLink("loan", "#s=loan&currency=USD&system=us&loan.downShare=900")!.kept.size).toBe(
      0,
    );
  });
});
