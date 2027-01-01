// Replaces the built site in out/ with pages that lead to the same page at its new address.
// This repository's own GitHub Pages address is the old one; see scripts/publish.sh for the new one.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const SITE = "https://ismayilhabibov.com/roadsum/";
const pages = readdirSync("out", { recursive: true })
  .map((file) => file.replaceAll("\\", "/"))
  .filter((file) => file.endsWith(".html"));

rmSync("out", { recursive: true });
for (const page of pages) {
  const url = page === "404.html" ? SITE : SITE + page.replace(/(^|\/)index\.html$/, "$1");
  const file = join("out", page);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(
    file,
    `<!doctype html><html><head><meta charset="utf-8"><title>Roadsum</title>` +
      `<link rel="canonical" href="${url}"><script>location.replace(${JSON.stringify(url)}+location.search+location.hash)</script>` +
      `<meta http-equiv="refresh" content="0;url=${url}"></head><body><a href="${url}">Roadsum</a></body></html>\n`,
  );
}
console.log(`${pages.length} pages now lead to ${SITE}`);
