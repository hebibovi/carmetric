/** localStorage key. Only non-sensitive preferences (theme, unit system, currency) are stored. */
export const PREFS_KEY = "carmetric:prefs";

/** Inline script that applies the stored theme before first paint (no flash). */
export const THEME_BOOTSTRAP_SCRIPT = `(function(){try{var p=JSON.parse(localStorage.getItem(${JSON.stringify(
  PREFS_KEY,
)})||"{}");if(p.theme==="light"||p.theme==="dark")document.documentElement.setAttribute("data-theme",p.theme)}catch(e){}})()`;
