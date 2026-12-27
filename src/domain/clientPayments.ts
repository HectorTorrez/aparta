import { isIsoDate } from "../utils/dates.ts";
import { roundCents } from "../utils/numbers.ts";
import type { ProductIndex, Reservation } from "./types.ts";

export type ClientPaymentEntry = {
  id: string;
  reservationId: string;
  productName: string;
  date: string;
  amount: number;
};

const MISSING_PRODUCT = "Producto no disponible";

const sortableDate = (entry: ClientPaymentEntry) =>
  isIsoDate(entry.date) ? entry.date : "";

export function clientPayments(
  reservations: readonly Reservation[],
  products: ProductIndex,
): ClientPaymentEntry[] {
  return reservations
    .flatMap((reservation) =>
      reservation.payments.map((payment) => ({
        id: `${reservation.id}:${payment.id}`,
        reservationId: reservation.id,
        productName:
          products.get(reservation.productId)?.name || MISSING_PRODUCT,
        date: payment.date,
        amount: roundCents(payment.amount),
      })),
    )
    .reverse()
    .sort((a, b) => sortableDate(b).localeCompare(sortableDate(a)));
}
