/**
 * Engine kinds of the models in newer-us-models.json, which has names and years only.
 * p petrol, d diesel, h hybrid, x plug-in hybrid, e electric; null = leave the car out.
 *
 * US names nearly always say when a car is not a plain petrol one ("Hybrid", "EV", "T8").
 * The rules per make are for those that do not. The first match wins; the numbers are the
 * first and last model year a rule is for.
 */
const HYDROGEN = /^(Mirai|Nexo)\b|FCEV/i;

const MAKES = {
  Acura: [[/^ZDX/, "e"]],
  "Alfa Romeo": [[/eAWD/, "x"]],
  "Aston Martin": [[/^Valhalla/, "x"]],
  Audi: [
    [/TFSI e\b/, "x"],
    [/e-tron/i, "e"],
  ],
  Bentley: [
    [/Hybrid/i, "x"],
    [/^(Continental|Flying).*Speed/i, "x", 2025],
    [/^(Continental|Flying)/i, "p x", 2025],
  ],
  BMW: [
    [/^i(X|\d)/, "e"],
    [/^XM|\d\de\b/, "x"],
    [/^M5 (Sedan|Touring)/i, "x", 2025],
  ],
  Cadillac: [
    [/^(Lyriq|Optiq|Vistiq|Celestiq)/i, "e"],
    [/^Escalade [24]WD/, "p d", 2021, 2024],
  ],
  Chevrolet: [
    [/^Bolt/, "e"],
    [/E-Ray|ZR1X/i, "h"],
    [/^Colorado [24]WD/, "p d", 2021, 2022],
    [/^(Silverado(?! EV)|Suburban|Tahoe)/, "p d"],
  ],
  Chrysler: [[/Hybrid/, "x"]],
  Dodge: [[/Daytona/, "e"]],
  Ferrari: [
    [/^(296|SF90)/, "x"],
    [/^F80/, "h"],
  ],
  Fiat: [[/^500e/, "e"]],
  Fisker: [[/./, "e"]],
  Ford: [
    [/Lightning|Mach-E/i, "e"],
    [/^F150 Pickup 4WD$/, "p d", 2021, 2021],
  ],
  Genesis: [[/^GV60/, "e"]],
  GMC: [
    [/^Canyon [24]WD/, "p d", 2021, 2022],
    [/^(Sierra(?! EV)|Yukon)/, "p d"],
  ],
  Honda: [
    [/^Prologue/, "e"],
    [/^(Insight|Prelude|CR-V AWD TrailSport)/, "h"],
  ],
  Hyundai: [
    [/^Ioniq \d/, "e"],
    [/^Ioniq( Blue)?$/, "h"],
  ],
  Ineos: [[/./, "p d"]],
  Jaguar: [[/^I-Pace/, "e"]],
  Jeep: [
    [/4xe/, "x"],
    [/EcoDiesel/, "d"],
    [/^(Wagoneer S|Recon)\b/, "e"],
    [/^Cherokee/, "h", 2026],
  ],
  Kia: [
    [/^EV\d/, "e"],
    [/^Niro( FE| Touring)?$/, "h"],
  ],
  Lamborghini: [[/^(Revuelto|Temerario|Urus SE)/, "x"]],
  Lexus: [
    [/\dh Plus/, "x"],
    [/\dh\b/, "h"],
    [/\de\b/, "e"],
  ],
  Lordstown: [[/./, "e"]],
  Lucid: [[/./, "e"]],
  Maserati: [[/Folgore/i, "e"]],
  Mazda: [
    [/^MX-30/, "e"],
    [/^CX-50/, "p h", 2025],
  ],
  "McLaren Automotive": [[/^Artura/, "x"]],
  "Mercedes-Benz": [
    [/EQ Hybrid|E Performance|E53 Hybrid|\de\b/i, "x"],
    [/EQ[BES]\b|EQ Tech/, "e"],
  ],
  MINI: [
    [/^Cooper SE Countryman/, "x"],
    [/\bSE\b/, "e"],
  ],
  // Announced for 2027; its engines are not known yet.
  Mitsubishi: [[/^Eclipse Sportback/, "p h e"]],
  Nissan: [[/^(Ariya|Leaf)/i, "e"]],
  Polestar: [[/./, "e"]],
  Porsche: [
    [/E-Hybrid/i, "x"],
    [/^Taycan/i, "e"],
  ],
  Ram: [[/^1500 ([24]WD|Classic)/, "p d", 2021, 2023]],
  Rivian: [[/./, "e"]],
  "Rolls-Royce": [[/^Spectre/, "e"]],
  Subaru: [
    [/^(Solterra|Trailseeker|Uncharted)/, "e"],
    [/^Crosstrek Hybrid/, "x", 2021, 2023],
  ],
  Tesla: [[/./, "e"]],
  Toyota: [
    [/^bZ/, "e"],
    [/^C-HR/, "e", 2026],
    [/Prime/, "x"],
    [/^(Prius(?! PHEV)|Sienna|Venza|Crown|Land Cruiser)/i, "h"],
    [/^Sequoia/, "h", 2023],
    [/^Camry/, "h", 2025],
    [/^RAV4(?! PHEV)/, "h", 2026],
  ],
  VinFast: [[/./, "e"]],
  Volkswagen: [[/^ID\./, "e"]],
  Volvo: [
    [/T8/, "x"],
    [/^E?[CX]+\d+ Recharge|^E[CX]/, "e"],
  ],
};

const ANY_MAKE = [
  [/\bPHEV\b|Plug-in/i, "x"],
  [/\bHEV\b|Hybrid(?! Boost)/i, "h"],
  [/\bEV\b|\bElectric\b|Electrified|kW Ch/i, "e"],
];

/** Kinds as letters, or null for a hydrogen car. */
export function engineKinds(make, model, year) {
  if (HYDROGEN.test(model)) return null;
  const rule = [...(MAKES[make] ?? []), ...ANY_MAKE].find(
    ([name, , from = 0, to = 9999]) => name.test(model) && year >= from && year <= to,
  );
  return (rule?.[1] ?? "p").split(" ");
}
