import { monthYearLabel } from "../utils/dates.ts";
import { roundCents } from "../utils/numbers.ts";
import { balance, paid, status } from "./reservations.ts";
import type { ProductIndex, Reservation } from "./types.ts";

export type MonthTotals = {
  collected: number;
  paymentCount: number;
  reservationCount: number;
  reservedTotal: number;
  deliveredCount: number;
};

export type MonthlyClosing = {
  month: string;
  label: string;
  previousLabel: string;
  current: MonthTotals;
  previous: MonthTotals;
};

const CLOSING_MONTHS = 12;
const MISSING_PRODUCT = "Producto no disponible";

export const monthOf = (isoDate: string) => isoDate.slice(0, 7);

export function shiftMonth(month: string, delta: number): string {
  const [year, monthNumber] = month.split("-").map(Number);
  const total = year * 12 + (monthNumber - 1) + delta;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

export function monthLabel(month: string): string {
  const [year, monthNumber] = month.split("-").map(Number);
  const label = monthYearLabel(year, monthNumber - 1);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

const emptyTotals = (): MonthTotals => ({
  collected: 0,
  paymentCount: 0,
  reservationCount: 0,
  reservedTotal: 0,
  deliveredCount: 0,
});

function totalsFor(
  reservations: readonly Reservation[],
  month: string,
): MonthTotals {
  const totals = emptyTotals();
  for (const reservation of reservations) {
    if (monthOf(reservation.date) === month) {
      totals.reservationCount += 1;
      totals.reservedTotal += reservation.total;
    }
    if (reservation.delivered && monthOf(reservation.deliveredAt ?? "") === month)
      totals.deliveredCount += 1;
    for (const payment of reservation.payments) {
      if (monthOf(payment.date) !== month) continue;
      totals.collected += payment.amount;
      totals.paymentCount += 1;
    }
  }
  totals.collected = roundCents(totals.collected);
  totals.reservedTotal = roundCents(totals.reservedTotal);
  return totals;
}

export function buildMonthlyClosing(
  reservations: readonly Reservation[],
  month: string,
): MonthlyClosing {
  const previousMonth = shiftMonth(month, -1);
  return {
    month,
    label: monthLabel(month),
    previousLabel: monthLabel(previousMonth),
    current: totalsFor(reservations, month),
    previous: totalsFor(reservations, previousMonth),
  };
}

export const oldestClosingMonth = (today: string) =>
  shiftMonth(monthOf(today), -(CLOSING_MONTHS - 1));

const FORMULA_START = /^[=+\-@\t\r]/;

function csvCell(value: string | number): string {
  if (typeof value === "number") return value.toFixed(2);
  const safe = FORMULA_START.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

const toCsv = (rows: readonly (readonly (string | number)[])[]) =>
  `\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}\r\n`;

const productName = (products: ProductIndex, reservation: Reservation) =>
  products.get(reservation.productId)?.name ?? MISSING_PRODUCT;

export function paymentsCsv(
  reservations: readonly Reservation[],
  products: ProductIndex,
  month: string,
): string {
  const rows = reservations
    .flatMap((reservation) =>
      reservation.payments
        .filter((payment) => monthOf(payment.date) === month)
        .map((payment) => ({ reservation, payment })),
    )
    .sort((left, right) => left.payment.date.localeCompare(right.payment.date))
    .map(({ reservation, payment }) => [
      payment.date,
      reservation.id,
      reservation.client,
      reservation.phone,
      productName(products, reservation),
      payment.amount,
    ]);
  return toCsv([
    ["Fecha", "Apartado", "Cliente", "Teléfono", "Producto", "Abono"],
    ...rows,
  ]);
}

export function reservationsCsv(
  reservations: readonly Reservation[],
  products: ProductIndex,
): string {
  return toCsv([
    [
      "Apartado",
      "Fecha",
      "Entrega",
      "Cliente",
      "Teléfono",
      "Producto",
      "Total",
      "Pagado",
      "Saldo",
      "Estado",
    ],
    ...reservations.map((reservation) => [
      reservation.id,
      reservation.date,
      reservation.due,
      reservation.client,
      reservation.phone,
      productName(products, reservation),
      reservation.total,
      paid(reservation),
      balance(reservation),
      status(reservation),
    ]),
  ]);
}
