import type { CarAnswer, RoadAnswer } from "@/lib/constants/answers";
import { AZN_FUEL_PRICES } from "@/lib/constants/fuel-prices";
import { formatCurrency, formatNumber } from "@/lib/formatting/format";
import type { Locale } from "@/lib/i18n/config";
import { getT } from "@/lib/i18n/dictionaries";
import type { CarFigures } from "@/lib/vehicles/answers";
import { literPrice } from "@/lib/vehicles/answers";

/** A usual consumption for the short answer of a road. */
export const USUAL_LITRES = 8;
export const YEAR = AZN_FUEL_PRICES.asOf;
const [ai92, ai95, diesel] = AZN_FUEL_PRICES.items.map((p) => p.pricePerLitre);

export interface AnswerText {
  metaTitle: string;
  metaDescription: string;
  h1: string;
  /** The answer itself, in the small markdown dialect of lib/i18n/markdown.tsx. */
  answer: string;
  note: string;
}

export function answerNumbers(locale: Locale) {
  const intl = locale === "en" ? "en-US" : locale;
  return {
    azn: (n: number) => formatCurrency(n, "AZN", intl),
    num: (n: number, digits = 1) => formatNumber(n, digits, intl),
  };
}

function prices(locale: Locale): string {
  const { azn } = answerNumbers(locale);
  return {
    az: `Litrin qiyməti, ${YEAR}: Aİ-92 ${azn(ai92)}, Aİ-95 təxminən ${azn(ai95)}, dizel ${azn(diesel)}.`,
    en: `Price per litre in Azerbaijan, ${YEAR}: AI-92 ${azn(ai92)}, AI-95 about ${azn(ai95)}, diesel ${azn(diesel)}.`,
    ru: `Цена литра в Азербайджане, ${YEAR}: АИ-92 ${azn(ai92)}, АИ-95 примерно ${azn(ai95)}, дизель ${azn(diesel)}.`,
  }[locale];
}

export function roadText({ town, km }: RoadAnswer, locale: Locale): AnswerText {
  const { azn, num } = answerNumbers(locale);
  const to = getT(locale)(town);
  const used = (km * USUAL_LITRES) / 100;
  const cost = used * ai92;
  const note = prices(locale);
  return {
    az: {
      metaTitle: `Bakı – ${to} yanacaq xərci ${YEAR}: yol neçə manata başa gəlir`,
      metaDescription: `Bakı – ${to} yolu təxminən ${km} km-dir. Maşınınızın sərfiyyatına görə benzin və dizel xərci, gediş və gediş-gəliş.`,
      h1: `Bakı – ${to}: yanacaq neçəyə başa gəlir?`,
      answer: `Yol təxminən ${km} km-dir. 100 km-ə ${USUAL_LITRES} L yandıran maşın ${num(used)} L Aİ-92 işlədir: bir istiqamət **${azn(cost)}**, gediş-gəliş **${azn(cost * 2)}**.`,
      note: `${note} Real sərfiyyat sürətdən, yükdən və tıxacdan asılıdır.`,
    },
    en: {
      metaTitle: `Baku to ${to} fuel cost ${YEAR}: what the drive costs`,
      metaDescription: `Baku to ${to} is about ${km} km. Petrol and diesel cost by your car’s consumption, one way and round trip.`,
      h1: `Baku to ${to}: what does the fuel cost?`,
      answer: `The drive is about ${km} km. A car that uses ${USUAL_LITRES} L per 100 km takes ${num(used)} L of AI-92: **${azn(cost)}** one way, **${azn(cost * 2)}** there and back.`,
      note: `${note} Real consumption depends on speed, load and traffic.`,
    },
    ru: {
      metaTitle: `Баку – ${to}: сколько стоит топливо на дорогу в ${YEAR} году`,
      metaDescription: `Дорога Баку – ${to} – примерно ${km} км. Стоимость бензина и дизеля по расходу вашей машины, в одну сторону и туда-обратно.`,
      h1: `Баку – ${to}: сколько стоит топливо?`,
      answer: `Дорога – примерно ${km} км. Машина с расходом ${USUAL_LITRES} л на 100 км потратит ${num(used)} л АИ-92: **${azn(cost)}** в одну сторону, **${azn(cost * 2)}** туда и обратно.`,
      note: `${note} Реальный расход зависит от скорости, загрузки и пробок.`,
    },
  }[locale];
}

export function carText({ name }: CarAnswer, car: CarFigures, locale: Locale): AnswerText {
  const { azn, num } = answerNumbers(locale);
  const { city, highway } = car.variant.consumption;
  const engine = /^[\d.]+(?= L\b)/.exec(car.variant.label)?.[0];
  const cost = car.litres * literPrice(car.variant);
  const litres = num(car.litres);
  const parts = city && highway ? [num(city), num(highway)] : undefined;
  const note = prices(locale);
  return {
    az: {
      metaTitle: `${name} 100 km-ə nə qədər yandırır? Sərfiyyat və qiymət ${YEAR}`,
      metaDescription: `${name}: şəhərdə, şossedə və qarışıq sürüşdə yanacaq sərfiyyatı, illər və mühərriklər üzrə, üstəgəl manatla 100 km-in qiyməti.`,
      h1: `${name} 100 km-ə nə qədər yandırır?`,
      answer: `${name} ${car.year}${engine ? ` (${engine} L)` : ""} 100 km-ə orta hesabla **${litres} L** yandırır${parts ? `: şəhərdə ${parts[0]} L, şossedə ${parts[1]} L` : ""}. Bu, 100 km üçün **${azn(cost)}** deməkdir.`,
      note: `${note} Sərfiyyat ABŞ-da satılan, avtomat qutulu maşınların EPA sınağındandır. Gündəlik sürüşdə adətən bir az çox olur.`,
    },
    en: {
      metaTitle: `${name} fuel consumption per 100 km and its cost, ${YEAR}`,
      metaDescription: `${name}: consumption in town, on the highway and combined, by year and engine, with the cost per 100 km in manat.`,
      h1: `How much fuel does a ${name} use?`,
      answer: `A ${car.year} ${name}${engine ? ` (${engine} L)` : ""} uses **${litres} L** per 100 km on average${parts ? `: ${parts[0]} L in town, ${parts[1]} L on the highway` : ""}. That is **${azn(cost)}** per 100 km.`,
      note: `${note} Consumption is from EPA tests of automatic cars sold in the US. Everyday driving usually takes a little more.`,
    },
    ru: {
      metaTitle: `Расход топлива ${name} на 100 км и его цена, ${YEAR}`,
      metaDescription: `${name}: расход в городе, на трассе и смешанный, по годам и двигателям, и стоимость 100 км в манатах.`,
      h1: `${name}: какой расход на 100 км?`,
      answer: `${name} ${car.year}${engine ? ` (${engine} л)` : ""} расходует в среднем **${litres} л** на 100 км${parts ? `: в городе ${parts[0]} л, на трассе ${parts[1]} л` : ""}. Это **${azn(cost)}** за 100 км.`,
      note: `${note} Расход – по испытаниям EPA машин с автоматом, продававшихся в США. В обычной езде он, как правило, немного выше.`,
    },
  }[locale];
}

/** The page that lists the others. */
export function listText(locale: Locale): Omit<AnswerText, "answer" | "note"> {
  return {
    az: {
      metaTitle: `Maşın nə qədər yandırır? Modellər və yollar üzrə yanacaq xərci ${YEAR}`,
      metaDescription:
        "Camry, Prius, Elantra, Sportage və başqa maşınların 100 km-ə sərfiyyatı, Bakıdan Gəncə, Şəki, Lənkəran və başqa şəhərlərə yolun yanacaq xərci.",
      h1: "Maşınlar və yollar üzrə yanacaq xərci",
    },
    en: {
      metaTitle: `Fuel use by car and fuel cost by road in Azerbaijan, ${YEAR}`,
      metaDescription:
        "How much fuel the Camry, Prius, Elantra, Sportage and other cars use per 100 km, and what the drive from Baku to Ganja, Sheki, Lankaran and other towns costs.",
      h1: "Fuel cost by car and by road",
    },
    ru: {
      metaTitle: `Расход топлива по моделям и стоимость дорог из Баку, ${YEAR}`,
      metaDescription:
        "Расход Camry, Prius, Elantra, Sportage и других машин на 100 км и стоимость топлива на дорогу из Баку в Гянджу, Шеки, Ленкорань и другие города.",
      h1: "Стоимость топлива по машинам и дорогам",
    },
  }[locale];
}
