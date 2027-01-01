/**
 * Electricity prices in Azerbaijan, offered as one-tap suggestions when the currency is AZN.
 * Home: Tariff Council decision no. 19 of 29 December 2024 (e-qanun.az/framework/58787, in
 * force when checked on 1 January 2027), VAT included; each price is for that part of the
 * month's use. Stations set their own price: 0.25–0.30 in press reports and operators' pages.
 */
export const AZN_ELECTRICITY_PRICES = [
  {
    id: "home200",
    label: "Home ≤200",
    pricePerKWh: 0.084,
    note: "Home tariff for the first 200 kWh of the month",
  },
  {
    id: "home300",
    label: "Home ≤300",
    pricePerKWh: 0.1,
    note: "Home tariff for use from 200 to 300 kWh a month",
  },
  {
    id: "homeOver",
    label: "Home >300",
    pricePerKWh: 0.15,
    note: "Home tariff for use above 300 kWh a month",
  },
  {
    id: "station",
    label: "Station",
    pricePerKWh: 0.3,
    note: "Approximate, each station sets its own price",
  },
] as const;
