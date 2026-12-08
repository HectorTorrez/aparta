const shortFormatter = new Intl.DateTimeFormat("es", {
  day: "numeric",
  month: "short",
});

const shortYearFormatter = new Intl.DateTimeFormat("es", {
  day: "numeric",
  month: "short",
  year: "numeric",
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

const dateTimeFormatter = new Intl.DateTimeFormat("es-SV", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const monthFormatter = new Intl.DateTimeFormat("es-SV", {
  month: "long",
  year: "numeric",
});

const monthOnlyFormatter = new Intl.DateTimeFormat("es-SV", { month: "long" });

const shortWeekdayFormatter = new Intl.DateTimeFormat("es-SV", {
  weekday: "short",
});

const shortMonthFormatter = new Intl.DateTimeFormat("es-SV", {
  month: "short",
});

const capitalizeShort = (value: string) => {
  const clean = value.replace(/\.$/, "");
  return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : clean;
};

export const atLocalNoon = (date: string) => new Date(`${date}T12:00:00`);

const isValidDate = (value: Date) => !Number.isNaN(value.getTime());

export function dateLabel(date: string, currentYear = new Date().getFullYear()) {
  const value = atLocalNoon(date);
  if (!isValidDate(value)) return "";
  return value.getFullYear() === currentYear
    ? shortFormatter.format(value)
    : shortYearFormatter.format(value);
}

export function longDateLabel(date: string) {
  const value = atLocalNoon(date);
  return isValidDate(value) ? longFormatter.format(value) : "";
}

export function weekdayLabel(date: Date) {
  if (!isValidDate(date)) return "";
  const label = weekdayFormatter.format(date);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function dateTimeLabel(timestamp: string | number) {
  const value = new Date(timestamp);
  return isValidDate(value) ? dateTimeFormatter.format(value) : "";
}

export const monthYearLabel = (year: number, monthIndex: number) =>
  monthFormatter.format(new Date(year, monthIndex, 1, 12));

export function monthLabel(date: string, currentYear = new Date().getFullYear()) {
  const value = atLocalNoon(date);
  if (!isValidDate(value)) return "";
  return value.getFullYear() === currentYear
    ? monthOnlyFormatter.format(value)
    : monthFormatter.format(value);
}

export function shortWeekdayLabel(date: string) {
  const value = atLocalNoon(date);
  return isValidDate(value)
    ? capitalizeShort(shortWeekdayFormatter.format(value))
    : "";
}

export function shortMonthLabel(date: string) {
  const value = atLocalNoon(date);
  return isValidDate(value)
    ? capitalizeShort(shortMonthFormatter.format(value))
    : "";
}

export function dateRangeLabel(
  start: string,
  end: string,
  currentYear = new Date().getFullYear(),
) {
  if (start === end) return dateLabel(start, currentYear);
  return `${dateLabel(start, currentYear)} – ${dateLabel(end, currentYear)}`;
}

export type CalendarDayCell = { key: string; iso: string; day: number };
export type CalendarCell =
  | CalendarDayCell
  | { key: string; iso: null; day: null };

export function buildMonthGrid(
  year: number,
  monthIndex: number,
): CalendarCell[] {
  const firstDay = new Date(year, monthIndex, 1, 12);
  const leadingEmpty = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0, 12).getDate();
  const cells: CalendarCell[] = Array.from(
    { length: leadingEmpty },
    (_, slot) => ({ key: `leading-${slot}`, iso: null, day: null }),
  );
  for (let day = 1; day <= daysInMonth; day += 1) {
    const iso = `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    cells.push({ key: iso, iso, day });
  }
  while (cells.length < 42) {
    cells.push({ key: `trailing-${cells.length}`, iso: null, day: null });
  }
  return cells;
}

export const formatLocalDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export const today = () => formatLocalDate(new Date());

export function addDays(isoDate: string, days: number) {
  const date = atLocalNoon(isoDate);
  date.setDate(date.getDate() + days);
  return formatLocalDate(date);
}

export function isIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}
