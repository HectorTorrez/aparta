const shortFormatter = new Intl.DateTimeFormat("es", {
  day: "numeric",
  month: "short",
});

const longFormatter = new Intl.DateTimeFormat("es-SV", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const weekdayFormatter = new Intl.DateTimeFormat("es-SV", {
  day: "numeric",
  month: "long",
  weekday: "long",
});

export const atLocalNoon = (date: string) => new Date(`${date}T12:00:00`);

export const dateLabel = (date: string) =>
  shortFormatter.format(atLocalNoon(date));

export const longDateLabel = (date: string) =>
  longFormatter.format(atLocalNoon(date));

export const weekdayLabel = (date: Date) => weekdayFormatter.format(date);

export const formatLocalDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export const today = () => formatLocalDate(new Date());

export function isIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}
