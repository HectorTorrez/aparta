export function salvadorLocalDigits(input: string): string {
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("00503")) digits = digits.slice(5);
  else if (
    digits.startsWith("503") &&
    (digits.length === 11 || input.trim().startsWith("+503"))
  )
    digits = digits.slice(3);
  return digits.slice(0, 8);
}
export function formatSalvadorPhone(input: string): string {
  const digits = salvadorLocalDigits(input);
  return digits.length > 4
    ? `${digits.slice(0, 4)} ${digits.slice(4)}`
    : digits;
}
export function storedSalvadorPhone(input: string): string {
  const digits = salvadorLocalDigits(input);
  return digits ? `503${digits}` : "";
}

export function formatStoredPhone(stored: string): string {
  const digits = stored.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("503") && digits.length === 11)
    return `+503 ${formatSalvadorPhone(digits.slice(3))}`;
  return `+${digits}`;
}
