/** "UNI-K", "uni k" and "unık" are the same to a search. */
function plain(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .replace(/ə/g, "e");
}
const squeeze = (text: string) => plain(text).replace(/[^\p{L}\p{N}]/gu, "");

/** Options that contain every typed word; those that begin with the text come first. */
export function searchOptions<O extends { label: string }>(
  options: readonly O[],
  query: string,
): readonly O[] {
  const whole = squeeze(query);
  if (!whole) return options;
  const words = plain(query).split(/\s+/).map(squeeze).filter(Boolean);
  const found = options
    .map((option) => ({ option, text: squeeze(option.label) }))
    .filter(({ text }) => words.every((w) => text.includes(w)));
  const rank = (text: string) => (text === whole ? 0 : text.startsWith(whole) ? 1 : 2);
  return found.sort((a, b) => rank(a.text) - rank(b.text)).map(({ option }) => option);
}

export function sameText(a: string, b: string): boolean {
  return squeeze(a) === squeeze(b);
}
