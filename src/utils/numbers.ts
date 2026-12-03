export const roundCents = (value: number) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

export function parseAmount(input: string): number {
  const normalized = input.trim().replace(/\s/g, "").replace(",", ".");
  if (!/^\d+(\.\d+)?$|^\.\d+$/.test(normalized)) return Number.NaN;
  return roundCents(Number(normalized));
}
