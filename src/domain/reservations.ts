import { normalizeSearch } from "../utils/search.ts";
import { roundCents } from "../utils/numbers.ts";
import type { Payment, Product, ProductIndex, Reservation } from "./types.ts";

export const RESERVATION_FILTERS = [
  "Todos",
  "En curso",
  "Pagados",
  "Entregados",
] as const;

export type ReservationFilter = (typeof RESERVATION_FILTERS)[number];

export type ReservationStatus = "Entregado" | "Completado" | "En curso";

export function paid(reservation: Reservation) {
  let sum = 0;
  for (const payment of reservation.payments) sum += payment.amount;
  return roundCents(sum);
}

export const balance = (reservation: Reservation) =>
  Math.max(0, roundCents(reservation.total - paid(reservation)));

export const status = (reservation: Reservation): ReservationStatus =>
  reservation.delivered
    ? "Entregado"
    : balance(reservation) === 0
      ? "Completado"
      : "En curso";

export const isReadyForDelivery = (reservation: Reservation) =>
  !reservation.delivered && balance(reservation) === 0;

export const isOverdue = (reservation: Reservation, today: string) =>
  !reservation.delivered &&
  balance(reservation) > 0 &&
  Boolean(reservation.due) &&
  reservation.due < today;

export const progress = (reservation: Reservation) =>
  reservation.total > 0
    ? Math.min(1, paid(reservation) / reservation.total)
    : 1;

export function matchesFilter(
  reservation: Reservation,
  filter: ReservationFilter,
) {
  switch (filter) {
    case "Todos":
      return true;
    case "En curso":
      return balance(reservation) > 0;
    case "Pagados":
      return isReadyForDelivery(reservation);
    case "Entregados":
      return !!reservation.delivered;
  }
}

const searchKeys = new WeakMap<
  Reservation,
  { product: Product | undefined; key: string }
>();

function searchKey(reservation: Reservation, product: Product | undefined) {
  const cached = searchKeys.get(reservation);
  if (cached && cached.product === product) return cached.key;
  const key = normalizeSearch(
    `${reservation.client} ${reservation.id} ${product?.name ?? ""}`,
  );
  searchKeys.set(reservation, { product, key });
  return key;
}

export function filterReservations(
  reservations: readonly Reservation[],
  products: ProductIndex,
  filter: ReservationFilter,
  query: string,
) {
  const needle = normalizeSearch(query);
  return reservations.filter(
    (reservation) =>
      matchesFilter(reservation, filter) &&
      (!needle ||
        searchKey(reservation, products.get(reservation.productId)).includes(
          needle,
        )),
  );
}

export function countReservationsByFilter(
  reservations: readonly Reservation[],
): Record<ReservationFilter, number> {
  let active = 0;
  let paidCount = 0;
  let delivered = 0;
  for (const reservation of reservations) {
    if (reservation.delivered) delivered += 1;
    else if (balance(reservation) === 0) paidCount += 1;
    else active += 1;
  }
  return {
    Todos: reservations.length,
    "En curso": active,
    Pagados: paidCount,
    Entregados: delivered,
  };
}

export const createPayment = (
  amount: number,
  date: string,
  now: number,
): Payment => ({ id: `${now}`, amount: roundCents(amount), date });
