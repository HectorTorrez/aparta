const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

const countFormatter = new Intl.NumberFormat("en-US");

export const money = (value: number) => currencyFormatter.format(value);

export function splitMoneyParts(value: number): {
  whole: string;
  fraction: string;
} {
  const formatted = currencyFormatter.format(value);
  const dot = formatted.lastIndexOf(".");
  if (dot === -1) return { whole: formatted, fraction: "" };
  return {
    whole: formatted.slice(0, dot),
    fraction: formatted.slice(dot),
  };
}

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

const graphemeSegmenter =
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? new Intl.Segmenter("es", { granularity: "grapheme" })
    : null;

function firstGrapheme(value: string): string {
  if (!value) return "";
  if (graphemeSegmenter) {
    const first = graphemeSegmenter.segment(value)[Symbol.iterator]().next();
    if (!first.done) return first.value.segment;
  }
  return Array.from(value)[0] ?? "";
}

const firstLetter = (word: string) => Array.from(word)[0] ?? "";

export const initials = (name: string) => {
  const letters = nameWords(name)
    .slice(0, 2)
    .map(firstLetter)
    .join("")
    .toUpperCase();
  if (letters) return letters;
  const cleaned = cleanName(name);
  return cleaned ? firstGrapheme(cleaned).toUpperCase() : "";
};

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
