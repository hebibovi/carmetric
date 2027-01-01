/**
 * Azerbaijan passenger-car import charges, 2027. Every rate used by the customs
 * calculator lives here, so a change in the law is a change to this file only.
 *
 * Checked against the official texts on e-qanun.az and customs.gov.az (1 January 2027):
 * - excise: Tax Code art. 190.4.1, 190.4.1-3 and 190.4.1-4;
 * - VAT: Tax Code art. 164 (no exemption left for electric or hybrid passenger cars);
 * - fees: Cabinet of Ministers decision no. 168 of 26 April 2016, 2.1, 2.4 and 2.6;
 * - duty per cm³, the one-year limit and the VAT base: the Committee's own calculator at
 *   /az/ferdler-ucun/avtomobillerin-getirilmesi. That calculator still uses the older 1.2
 *   and 1.5 age coefficients and the expired hybrid and electric VAT exemptions;
 * - duty rates, electric cars included: Cabinet of Ministers decision no. 500 of
 *   17 November 2017, heading 8703, with its changes up to 15 December 2026;
 * - utilisation fee: Cabinet of Ministers decision no. 61 of 31 January 2024.
 */
export const CUSTOMS_AZ = {
  asOf: "2027",
  officialCalculatorUrl: "https://customs.gov.az/az/ferdler-ucun/avtomobillerin-getirilmesi",
  /** Official AZN per USD rate, unchanged since 2017. */
  usdRate: 1.7,
  /** Import duty, USD per cm³ of engine capacity. `new` is up to 1 year from production. */
  dutyUsdPerCc: {
    smallEngineMaxCc: 1500,
    new: { small: 0.4, large: 0.7 },
    used: { small: 0.7, large: 1.2 },
  },
  /** Fully electric cars: share of customs value. `new` is up to 3 years. */
  electricDuty: { new: 0, used: 0.15 },
  /** Excise in AZN: `base` + `perCc` for each cm³ above `over`. */
  excise: [
    { over: 0, base: 0, perCc: 0.3, perCcUsed: 0.3, baseUsed: 0 },
    { over: 2000, base: 600, perCc: 5, perCcUsed: 5, baseUsed: 600 },
    { over: 3000, base: 5600, perCc: 13, perCcUsed: 15, baseUsed: 5600 },
    { over: 4000, base: 18600, perCc: 35, perCcUsed: 40, baseUsed: 20600 },
    { over: 5000, base: 53600, perCc: 70, perCcUsed: 80, baseUsed: 60600 },
  ],
  /** Excise multiplier for cars more than 7 years old. */
  exciseOldCoefficient: { petrol: 1.5, diesel: 2 },
  vatRate: 0.18,
  /** Customs clearance fee in AZN by customs value. */
  clearanceFee: [
    { upTo: 1_000, fee: 15 },
    { upTo: 10_000, fee: 60 },
    { upTo: 50_000, fee: 120 },
    { upTo: 100_000, fee: 200 },
    { upTo: 500_000, fee: 300 },
    { upTo: 1_000_000, fee: 600 },
    { upTo: Infinity, fee: 1000 },
  ],
  vehicleCertificateFee: 30,
  /** Electronic customs service, VAT is added on top. */
  electronicServiceFee: 30,
  utilisationFee: { upTo1: 0, from1To3: 0, from3To4: 0, from4To7: 400, over7: 700 },
} as const;
