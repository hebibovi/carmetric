import type { MsgKey } from "@/lib/i18n/translate";
import { ROADS_FROM_BAKU } from "./roads";

/** Pages that answer one question with figures worked out when the site is built. */
export const ANSWERS_HREF = "/fuel-costs";

export interface RoadAnswer {
  kind: "road";
  slug: string;
  town: MsgKey;
  km: number;
}
export interface CarAnswer {
  kind: "car";
  slug: string;
  name: string;
  /** Slug of the make and name of the model in the list of cars. */
  make: string;
  model: string;
}

export const ROAD_ANSWERS: readonly RoadAnswer[] = ROADS_FROM_BAKU.map(({ town, km }) => ({
  kind: "road",
  slug: `baku-${town.toLowerCase()}`,
  town,
  km,
}));

const car = (make: string, model: string, name: string): CarAnswer => ({
  kind: "car",
  slug: name.toLowerCase().replaceAll(" ", "-"),
  name,
  make,
  model,
});

/** Cars that are common in Azerbaijan and have test figures. */
export const CAR_ANSWERS: readonly CarAnswer[] = [
  car("toyota", "Camry", "Toyota Camry"),
  car("toyota", "Corolla", "Toyota Corolla"),
  car("toyota", "Prius", "Toyota Prius"),
  car("toyota", "RAV4 AWD", "Toyota RAV4"),
  car("hyundai", "Elantra", "Hyundai Elantra"),
  car("hyundai", "Sonata", "Hyundai Sonata"),
  car("hyundai", "Accent", "Hyundai Accent"),
  car("hyundai", "Tucson FWD", "Hyundai Tucson"),
  car("kia", "Optima", "Kia Optima"),
  car("kia", "Rio", "Kia Rio"),
  car("kia", "Sportage FWD", "Kia Sportage"),
  car("kia", "Sorento FWD", "Kia Sorento"),
  car("mercedes-benz", "E350", "Mercedes-Benz E350"),
  car("mercedes-benz", "C300", "Mercedes-Benz C300"),
  car("bmw", "528i", "BMW 528i"),
  car("bmw", "320i", "BMW 320i"),
  car("chevrolet", "Cruze", "Chevrolet Cruze"),
  car("chevrolet", "Malibu", "Chevrolet Malibu"),
  car("ford", "Fusion FWD", "Ford Fusion"),
  car("volkswagen", "Jetta", "Volkswagen Jetta"),
  car("volkswagen", "Passat", "Volkswagen Passat"),
  car("lexus", "RX 350", "Lexus RX 350"),
];

export const ANSWERS: readonly (RoadAnswer | CarAnswer)[] = [...ROAD_ANSWERS, ...CAR_ANSWERS];

export const answerHref = ({ slug }: { slug: string }) => `${ANSWERS_HREF}/${slug}`;
