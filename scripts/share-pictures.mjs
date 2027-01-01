// Makes the pictures that social networks show for a link: public/og/<page>-<language>.jpg.
// Run `npm run build` first; the pictures use the site's own font from out/.
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const TEXT = {
  home: {
    az: "Maşınınız əslində neçəyə başa gəlir?",
    en: "What does your car really cost?",
    ru: "Во сколько обходится ваша машина?",
  },
  fuel: {
    az: "Yola nə qədər yanacaq gedəcək?",
    en: "What will the fuel cost?",
    ru: "Сколько топлива уйдёт на дорогу?",
  },
  loan: {
    az: "Avtokredit: ayda nə qədər?",
    en: "Car loan: how much a month?",
    ru: "Автокредит: сколько в месяц?",
  },
  maintenance: {
    az: "Servis ildə neçəyə başa gəlir?",
    en: "What does servicing cost a year?",
    ru: "Сколько стоит сервис в год?",
  },
  ev: {
    az: "Elektromobil neçə ilə özünü çıxarır?",
    en: "When does an electric car pay off?",
    ru: "За сколько лет окупится электромобиль?",
  },
  customs: {
    az: "Maşının gömrüyü nə qədər olacaq?",
    en: "Car customs in Azerbaijan: how much?",
    ru: "Сколько стоит растаможка машины?",
  },
  yearly: {
    az: "Maşın ildə neçəyə başa gəlir?",
    en: "What does a car cost in a year?",
    ru: "Сколько стоит машина в год?",
  },
  road: {
    az: "Yol neçə manatlıq yanacaq aparır?",
    en: "What does the drive cost in fuel?",
    ru: "Сколько стоит топливо на дорогу?",
  },
  car: {
    az: "Maşın 100 km-ə nə qədər yandırır?",
    en: "How much does it use per 100 km?",
    ru: "Какой расход на 100 км?",
  },
};
const CARS = {
  home: "sportage",
  fuel: "bmw",
  loan: "sportage",
  maintenance: "outlander",
  ev: "tesla",
  customs: "sclass",
  yearly: "eclass",
  road: "bmw",
  car: "eclass",
};
/** Wheel rims of the driving cars, drawn apart from the body: left, top and width in %. */
const RIMS = {
  bmw: [
    [20.899, 69.343, 8.712],
    [75.192, 69.726, 8.712],
  ],
  eclass: [
    [21.189, 67.032, 9.645],
    [74.351, 67.02, 9.645],
  ],
  tesla: [
    [19.833, 64.697, 10.333],
    [74.833, 65, 10.333],
  ],
  sclass: [
    [20.769, 66.437, 10],
    [74.231, 66.437, 10],
  ],
};

const data = (file, type) => `data:${type};base64,${readFileSync(file).toString("base64")}`;
const picture = (name) => data(`assets/cars/${name}.webp`, "image/webp");

// The built style sheets name the font files; they are put into the page itself.
const css = execFileSync("find", ["out/_next", "-name", "*.css"], { encoding: "utf8" })
  .trim()
  .split("\n")
  .map((f) => readFileSync(f, "utf8"))
  .join("\n");
const media = "out/_next/static/media";
const fonts = readdirSync(media).filter((f) => f.endsWith(".woff2"));
const faces = (css.match(/@font-face\s*{[^}]*}/g) ?? [])
  .filter((face) => fonts.some((f) => face.includes(f)))
  .map((face) =>
    face.replace(
      /url\([^)]*?([^/)"]+\.woff2)[^)]*\)/,
      (_, f) => `url(${data(`${media}/${f}`, "font/woff2")})`,
    ),
  )
  .join("\n");
const family = /font-family:\s*([^;}]+)/.exec(faces)?.[1];
if (!family) throw new Error("No font found in out/; run `npm run build` first");

const html = (text, car, dark) => `<!doctype html><meta charset="utf-8"><style>${faces}
body{margin:0;width:1200px;height:630px;overflow:hidden;position:relative;font-family:${family};
color:${dark ? "#fff" : "#16222c"};background:${
  dark
    ? "radial-gradient(60% 60% at 60% 70%,#1d3547,transparent 75%),#0f1c27"
    : "linear-gradient(#cfd7df,#eaeef0 62%,#d5dce0 62%,#cbd4d8)"
}}
header{position:absolute;left:72px;top:54px;display:flex;align-items:center;gap:16px;font-size:44px;font-weight:700}
h1{position:absolute;left:72px;top:140px;margin:0;width:1056px;font-size:62px;line-height:1.1;font-weight:700;letter-spacing:-.02em}
.car{position:absolute;right:40px;bottom:22px;width:900px;aspect-ratio:1800/660}
.car img{position:absolute}.car .body{inset:0;width:100%;height:100%;
mask-image:linear-gradient(90deg,transparent,#000 5%,#000 95%,transparent)}</style>
<header><svg width="64" height="64" viewBox="0 0 32 32"><g fill="none" stroke-linejoin="round">
<path d="M26 6.2H7L16.6 16 7 25.8H26" stroke="${dark ? "#fff" : "#2b506d"}" stroke-width="7" stroke-linecap="round"/>
<path d="M25.5 6.2H9.8M9 8.3 16.6 16 9 23.7M9.8 25.8H25.5" stroke="${dark ? "#b9721a" : "#f2b45c"}" stroke-width="1.8" stroke-dasharray="3.2 2.3"/>
</g></svg>Roadsum</header><h1>${text}</h1>
<div class="car"><img class="body" src="${picture(car)}">${(RIMS[car] ?? [])
  .map(
    ([l, t, w]) => `<img src="${picture(`${car}-rim`)}" style="left:${l}%;top:${t}%;width:${w}%">`,
  )
  .join("")}</div>`;

mkdirSync("public/og", { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1200, height: 630 } });
await Promise.all(
  ["az", "en", "ru"].map(async (lang) => {
    const page = await context.newPage();
    for (const [id, text] of Object.entries(TEXT)) {
      await page.setContent(html(text[lang], CARS[id], id === "ev"), { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: `public/og/${id}-${lang}.jpg`, type: "jpeg", quality: 84 });
    }
  }),
);
await browser.close();
