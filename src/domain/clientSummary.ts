import { dateLabel } from "../utils/dates.ts";
import { firstName, money } from "../utils/format.ts";
import { balance, paid } from "./reservations.ts";
import type { Payment, Product, Reservation } from "./types.ts";

export const SUMMARY_PAYMENT_LIMIT = 5;
export const FALLBACK_STORE_NAME = "nuestra tienda";
export const FALLBACK_PRODUCT_NAME = "Producto apartado";

const byDate = (a: Payment, b: Payment) => a.date.localeCompare(b.date);

export const withPublicLink = (message: string, publicUrl: string | null) =>
  publicUrl
    ? `${message}\n\nConsulta tu saldo actualizado aquí:\n${publicUrl}`
    : message;

function statusLine(reservation: Reservation) {
  if (reservation.delivered) return "Estado: entregado";
  const remaining = balance(reservation);
  return remaining === 0
    ? "Estado: pagado por completo, listo para entregar"
    : `Resta: ${money(remaining)}`;
}

function paymentLines(reservation: Reservation, currentYear: number) {
  const sorted = [...reservation.payments].sort(byDate);
  if (sorted.length === 0) return [];
  const shown = sorted.slice(-SUMMARY_PAYMENT_LIMIT);
  const hidden = sorted.length - shown.length;
  return [
    "",
    "Abonos:",
    ...(hidden > 0
      ? [`- ${hidden} abono${hidden === 1 ? "" : "s"} anterior${hidden === 1 ? "" : "es"}`]
      : []),
    ...shown.map(
      (payment) =>
        `- ${dateLabel(payment.date, currentYear)}: ${money(payment.amount)}`,
    ),
  ];
}

export function buildReservationSummary(
  storeName: string,
  reservation: Reservation,
  product: Product | undefined,
  currentYear = new Date().getFullYear(),
): string {
  const name = firstName(reservation.client);
  const store = storeName.trim() || FALLBACK_STORE_NAME;
  const dueLine =
    reservation.due && !reservation.delivered
      ? [`Entrega: ${dateLabel(reservation.due, currentYear)}`]
      : [];
  return [
    `${name ? `Hola ${name}` : "Hola"}, te compartimos el estado de tu apartado en ${store}.`,
    "",
    `Producto: ${product?.name || FALLBACK_PRODUCT_NAME}`,
    `Precio: ${money(reservation.total)}`,
    `Abonado: ${money(paid(reservation))}`,
    statusLine(reservation),
    ...dueLine,
    ...paymentLines(reservation, currentYear),
    "",
    "¡Gracias por tu preferencia!",
  ].join("\n");
}
