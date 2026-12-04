const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

const countFormatter = new Intl.NumberFormat("en-US");

export const money = (value: number) => currencyFormatter.format(value);

export const count = (value: number) => countFormatter.format(value);

export const cleanName = (name: string) => name.trim().replace(/\s+/g, " ");

const PARTICLES = new Set(["de", "del", "la", "las", "los", "y", "e", "da"]);
const SUFFIXES = new Set(["jr", "sr", "ii", "iii", "iv"]);

const startsWithLetter = (word: string) => /^\p{L}/u.test(word);

const isTitle = (word: string) => word.endsWith(".");

function nameWords(name: string): string[] {
  return cleanName(name)
    .split(" ")
    .filter(
      (word) =>
        startsWithLetter(word) &&
        !isTitle(word) &&
        !PARTICLES.has(word.toLowerCase()) &&
        !SUFFIXES.has(word.toLowerCase().replace(/\.$/, "")),
    );
}

const firstLetter = (word: string) => Array.from(word)[0] ?? "";

export const initials = (name: string) =>
  nameWords(name)
    .slice(0, 2)
    .map(firstLetter)
    .join("")
    .toUpperCase();

export function firstName(name: string): string {
  const [first] = nameWords(name);
  if (!first) return "";
  const letters = Array.from(first);
  return letters[0].toUpperCase() + letters.slice(1).join("");
}

export function fitFontSize(
  text: string,
  baseSize: number,
  comfortableLength: number,
  minimumSize = baseSize * 0.55,
): number {
  const length = Array.from(text).length;
  if (length <= comfortableLength) return baseSize;
  return Math.max(
    minimumSize,
    Math.floor((baseSize * comfortableLength) / length),
  );
}

const DIGIT_WIDTH_RATIO = 0.62;

export function amountsFitColumns(
  values: readonly string[],
  width: number,
  fontSize: number,
  gap = 17,
): boolean {
  if (width <= 0 || values.length === 0) return true;
  const column = (width - gap * (values.length - 1)) / values.length;
  return values.every(
    (value) => Array.from(value).length * fontSize * DIGIT_WIDTH_RATIO <= column,
  );
}
