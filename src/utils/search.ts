export const normalizeSearch = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();

export const containsSearch = (text: string, needle: string) =>
  text.indexOf(needle) !== -1;
