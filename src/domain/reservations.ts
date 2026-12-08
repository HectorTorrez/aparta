import { containsSearch, normalizeSearch } from "../utils/search.ts";
import { roundCents } from "../utils/numbers.ts";
import type { Payment, Product, ProductIndex, Reservation } from "./types.ts";

export const RESERVATION_FILTERS = [
  "Todos",
  "En curso",
  "Pagados",
  "Entregados",
] as const;

export type ReservationFilter = (typeof RESERVATION_FILTERS)[number];

export const isReservationFilter = (
  value: unknown,
): value is ReservationFilter =>
  typeof value === "string" &&
  (RESERVATION_FILTERS as readonly string[]).includes(value);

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

export function progressPercent(reservation: Reservation) {
  const percent = Math.floor(progress(reservation) * 100);
  return balance(reservation) > 0 ? Math.min(99, percent) : 100;
}

export function matchesFilter(
  reservation: Reservation,
  filter: ReservationFilter,
) {
  switch (filter) {
    case "Todos":
      return true;
    case "En curso":
      return !reservation.delivered && balance(reservation) > 0;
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
        containsSearch(
          searchKey(reservation, products.get(reservation.productId)),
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

export function totalBalance(reservations: readonly Reservation[]) {
  let sum = 0;
  for (const reservation of reservations) sum += balance(reservation);
  return roundCents(sum);
}

export const createPayment = (
  amount: number,
  date: string,
  now: number,
): Payment => ({ id: `${now}`, amount: roundCents(amount), date });

export type TimelineEvent =
  | { kind: "created"; id: string; date: string; total: number }
  | {
      kind: "payment";
      id: string;
      date: string;
      amount: number;
      balanceAfter: number;
      first: boolean;
      settled: boolean;
    }
  | { kind: "delivered"; id: string; date: string | undefined };

export function paymentTimeline(reservation: Reservation): TimelineEvent[] {
  const events: TimelineEvent[] = [
    {
      kind: "created",
      id: `created-${reservation.id}`,
      date: reservation.date,
      total: reservation.total,
    },
  ];
  let paidSoFar = 0;
  reservation.payments.forEach((payment, index) => {
    const wasSettled = paidSoFar >= reservation.total;
    paidSoFar = roundCents(paidSoFar + payment.amount);
    const balanceAfter = Math.max(0, roundCents(reservation.total - paidSoFar));
    events.push({
      kind: "payment",
      id: payment.id,
      date: payment.date,
      amount: payment.amount,
      balanceAfter,
      first: index === 0,
      settled: !wasSettled && balanceAfter === 0,
    });
  });
  if (reservation.delivered)
    events.push({
      kind: "delivered",
      id: `delivered-${reservation.id}`,
      date: reservation.deliveredAt,
    });
  return events;
}

export function settledOn(reservation: Reservation): string | undefined {
  for (const event of paymentTimeline(reservation))
    if (event.kind === "payment" && event.settled) return event.date;
  return undefined;
}
