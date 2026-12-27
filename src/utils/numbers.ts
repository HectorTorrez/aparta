export const roundCents = (value: number) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

const THOUSANDS_PATTERN = /^\d{1,3}(,\d{3})+(\.\d*)?$/;
const COMMA_DECIMAL_PATTERN = /^\d*,\d{1,2}$/;

export function parseAmount(input: string): number {
  const stripped = input.trim().replace(/\s/g, "");
  let normalized = stripped;
  if (THOUSANDS_PATTERN.test(stripped)) {
    normalized = stripped.replace(/,/g, "");
  } else if (COMMA_DECIMAL_PATTERN.test(stripped)) {
    normalized = stripped.replace(",", ".");
  }
  if (!/^\d+(\.\d+)?$|^\.\d+$/.test(normalized)) return Number.NaN;
  return roundCents(Number(normalized));
}

export function sanitizeDecimalInput(input: string): string {
  const raw = input.replace(/[^\d.,]/g, "");
  const cleaned = THOUSANDS_PATTERN.test(raw)
    ? raw.replace(/,/g, "")
    : raw.replace(/,/g, ".");
  const dotIndex = cleaned.indexOf(".");
  if (dotIndex === -1) return cleaned;
  const whole = cleaned.slice(0, dotIndex);
  const decimals = cleaned.slice(dotIndex + 1).replace(/\./g, "").slice(0, 2);
  return `${whole}.${decimals}`;
}

export function sanitizeIntegerInput(input: string): string {
  return input.replace(/\D/g, "").slice(0, 4);
}

export function parseStock(input?: string): number {
  if (input === undefined || !input.trim()) return 1;
  if (!/^\d+$/.test(input.trim())) return Number.NaN;
  return Number.parseInt(input.trim(), 10);
}

export function formatAmountInput(value: number): string {
  const rounded = roundCents(value);
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}

export function quickPaymentAmounts(remaining: number): number[] {
  if (!(remaining > 0)) return [];
  const candidates = [5, 10, 20, 50].filter((value) => value < remaining);
  const half = roundCents(remaining / 2);
  if (candidates.length < 2 && half >= 1 && half < remaining && !candidates.includes(half)) {
    candidates.push(half);
  }
  return candidates.sort((a, b) => a - b).slice(0, 3);
}

const MAX_KEYPAD_INTEGER_DIGITS = 7;

export function applyKeypadKey(current: string, key: string): string {
  if (key === "backspace") {
    return current.slice(0, -1);
  }
  if (key === ".") {
    if (current.includes(".")) return current;
    return current === "" ? "0." : `${current}.`;
  }
  if (!/^\d$/.test(key)) return current;
  const dotIndex = current.indexOf(".");
  if (dotIndex !== -1) {
    if (current.length - dotIndex - 1 >= 2) return current;
    return `${current}${key}`;
  }
  if (current === "0") {
    return key === "0" ? "0" : key;
  }
  if (current.length >= MAX_KEYPAD_INTEGER_DIGITS) return current;
  return `${current}${key}`;
}
