export function safeReturnPath(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.startsWith("/")) return undefined;
  const base = "https://aparta.invalid";
  const url = URL.parse(value, base);
  return url?.origin === base
    ? `${url.pathname}${url.search}${url.hash}`
    : undefined;
}
