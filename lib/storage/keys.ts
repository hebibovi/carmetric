import { LOCALES } from "@/lib/i18n/config";

/** localStorage key. Only non-sensitive preferences (theme, unit system, currency) are stored. */
export const PREFS_KEY = "carmetric:prefs";
/** localStorage key for the language picked in the header. */
export const LANG_KEY = "carmetric:lang";

/**
 * Version of the stored preferences. Before version 2 the site was dark by default and
 * saved "dark" along with any other choice, so an older "dark" is not a choice to keep.
 */
export const PREFS_VERSION = 2;

/** Inline script that applies the stored theme before first paint (no flash). */
export const THEME_BOOTSTRAP_SCRIPT = `(function(){try{var p=JSON.parse(localStorage.getItem(${JSON.stringify(
  PREFS_KEY,
)})||"{}");if(p.v===${PREFS_VERSION}&&p.theme==="dark")document.documentElement.setAttribute("data-theme","dark")}catch(e){}})()`;

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH?.replace(/\/$/, "") ?? "";

/**
 * Inline script that sends the visitor to a language version: the remembered language,
 * else the first supported browser language, else English. It runs on the site root, and
 * on the 404 page for the given routes, which had no language prefix before.
 */
export function languageRedirectScript(routes: readonly string[]): string {
  return `(function(){var b=${JSON.stringify(BASE_PATH)},r=${JSON.stringify(routes)},s=${JSON.stringify(LOCALES)},l;
var p=location.pathname.slice(b.length).replace(/\\/+$/,"")||"/";if(r.indexOf(p)<0)return;
try{l=localStorage.getItem(${JSON.stringify(LANG_KEY)})}catch(e){}
if(s.indexOf(l)<0){l="en";var n=navigator.languages||[navigator.language||""];
for(var i=0;i<n.length;i++){var c=n[i].slice(0,2).toLowerCase();if(s.indexOf(c)>=0){l=c;break}}}
location.replace(b+"/"+l+(p==="/"?"":p)+"/"+location.search+location.hash)})()`;
}
