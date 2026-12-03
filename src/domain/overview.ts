import { takeFirst } from "../utils/collections.ts";
import { roundCents } from "../utils/numbers.ts";
import { paid } from "./reservations.ts";
import type { Payment, Reservation, Store } from "./types.ts";

export type RecentPayment = Payment & {
  client: string;
  reservationId: string;
};

export type Overview = {
  pending: number;
  collected: number;
  todayCollected: number;
  activeCount: number;
  ready: Reservation[];
  upcoming: Reservation[];
  recentPayments: RecentPayment[];
};

const LIST_SIZE = 3;

export function getOverview(store: Store, today: string): Overview {
  let pending = 0;
  let collected = 0;
  let todayCollected = 0;
  let activeCount = 0;
  const ready: Reservation[] = [];
  const scheduled: Reservation[] = [];
  const payments: { payment: Payment; reservation: Reservation }[] = [];
  for (const reservation of store.reservations) {
    const amountPaid = paid(reservation);
    const remaining = Math.max(0, roundCents(reservation.total - amountPaid));
    collected += amountPaid;
    if (remaining > 0) {
      pending += remaining;
      activeCount++;
    } else if (!reservation.delivered) ready.push(reservation);
    if (!reservation.delivered && reservation.due) scheduled.push(reservation);
    for (const payment of reservation.payments) {
      if (payment.date === today) todayCollected += payment.amount;
      payments.push({ payment, reservation });
    }
  }
  return {
    pending: roundCents(pending),
    collected: roundCents(collected),
    todayCollected: roundCents(todayCollected),
    activeCount,
    ready,
    upcoming: takeFirst(scheduled, LIST_SIZE, (a, b) =>
      a.due.localeCompare(b.due),
    ),
    recentPayments: takeFirst(payments, LIST_SIZE, (a, b) =>
      b.payment.date.localeCompare(a.payment.date),
    ).map(({ payment, reservation }) => ({
      ...payment,
      client: reservation.client,
      reservationId: reservation.id,
    })),
  };
}
