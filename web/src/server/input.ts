const MAX_TEXT_LENGTH = 4096;

export function readText(source: unknown, key: string): string {
  const value =
    typeof source === "object" && source !== null
      ? (source as Record<string, unknown>)[key]
      : undefined;
  if (typeof value !== "string" || value.length > MAX_TEXT_LENGTH)
    throw new Error("Datos inválidos.");
  return value;
}

export function readId(source: unknown, key: string): string {
  const value = readText(source, key);
  if (!value || value === "." || value === "..")
    throw new Error("Datos inválidos.");
  return encodeURIComponent(value);
}
