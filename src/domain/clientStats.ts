import { isIsoDate } from "../utils/dates.ts";
import { roundCents } from "../utils/numbers.ts";
import {
  balance,
  isOverdue,
  isReadyForDelivery,
  paid,
} from "./reservations.ts";
import type { ProductIndex, Reservation } from "./types.ts";

export type LastPayment = {
  date: string;
  amount: number;
};

export type ClientPaymentEntry = {
  id: string;
  paymentId: string;
  reservationId: string;
  productName: string;
  date: string;
  amount: number;
};

export type ClientStats = {
  hasReservations: boolean;
  reservationsCount: number;
  totalReserved: number;
  totalPaid: number;
  totalPending: number;
  paymentRate: number;
  paymentCount: number;
  averageTicket: number;
  averagePayment: number;
  onTrackCount: number;
  overdueCount: number;
  readyCount: number;
  deliveredCount: number;
  lastPayment: LastPayment | null;
  favoriteCategory: string | null;
  payments: ClientPaymentEntry[];
};

const MISSING_PRODUCT = "Producto no disponible";

type CategoryTally = {
  category: string;
  count: number;
  total: number;
};

function pickFavoriteCategory(tallies: Map<string, CategoryTally>): string | null {
  let best: CategoryTally | null = null;
  for (const entry of tallies.values()) {
    if (
      !best ||
      entry.count > best.count ||
      (entry.count === best.count && entry.total > best.total) ||
      (entry.count === best.count &&
        entry.total === best.total &&
        entry.category.localeCompare(best.category) < 0)
    ) {
      best = entry;
    }
  }
  return best ? best.category : null;
}

export function buildClientStats(
  reservations: readonly Reservation[],
  products: ProductIndex,
  today: string,
): ClientStats {
  let totalReserved = 0;
  let totalPaid = 0;
  let totalPending = 0;
  let paymentCount = 0;
  let onTrackCount = 0;
  let overdueCount = 0;
  let readyCount = 0;
  let deliveredCount = 0;
  let lastPayment: LastPayment | null = null;
  const categories = new Map<string, CategoryTally>();
  const rawPayments: { entry: ClientPaymentEntry; validDate: boolean; order: number }[] = [];

  for (const reservation of reservations) {
    const amountPaid = paid(reservation);
    const remaining = balance(reservation);
    totalReserved += reservation.total;
    totalPaid += amountPaid;
    totalPending += remaining;

    if (reservation.delivered) {
      deliveredCount += 1;
    } else if (isReadyForDelivery(reservation)) {
      readyCount += 1;
    } else if (remaining > 0) {
      if (isOverdue(reservation, today)) overdueCount += 1;
      else onTrackCount += 1;
    }

    const product = products.get(reservation.productId);
    const productName = product?.name || MISSING_PRODUCT;
    const category = product?.category?.trim();
    if (category) {
      const existing = categories.get(category);
      if (existing) {
        existing.count += 1;
        existing.total += reservation.total;
      } else {
        categories.set(category, {
          category,
          count: 1,
          total: reservation.total,
        });
      }
    }

    for (const payment of reservation.payments) {
      paymentCount += 1;
      const validDate = isIsoDate(payment.date);
      const roundedAmount = roundCents(payment.amount);
      rawPayments.push({
        entry: {
          id: `${reservation.id}:${payment.id}`,
          paymentId: payment.id,
          reservationId: reservation.id,
          productName,
          date: payment.date,
          amount: roundedAmount,
        },
        validDate,
        order: paymentCount,
      });
      if (
        validDate &&
        (!lastPayment || payment.date >= lastPayment.date)
      ) {
        lastPayment = {
          date: payment.date,
          amount: roundedAmount,
        };
      }
    }
  }

  rawPayments.sort((a, b) => {
    if (a.validDate !== b.validDate) return a.validDate ? -1 : 1;
    if (a.validDate && b.validDate) {
      const dateDiff = b.entry.date.localeCompare(a.entry.date);
      if (dateDiff !== 0) return dateDiff;
    }
    return b.order - a.order;
  });
  const payments = rawPayments.map((item) => item.entry);

  const roundedReserved = roundCents(totalReserved);
  const roundedPaid = roundCents(totalPaid);
  const roundedPending = roundCents(totalPending);
  const reservationsCount = reservations.length;

  return {
    hasReservations: reservationsCount > 0,
    reservationsCount,
    totalReserved: roundedReserved,
    totalPaid: roundedPaid,
    totalPending: roundedPending,
    paymentRate:
      roundedReserved > 0 ? Math.min(1, roundedPaid / roundedReserved) : 0,
    paymentCount,
    averageTicket:
      reservationsCount > 0
        ? roundCents(roundedReserved / reservationsCount)
        : 0,
    averagePayment:
      paymentCount > 0 ? roundCents(roundedPaid / paymentCount) : 0,
    onTrackCount,
    overdueCount,
    readyCount,
    deliveredCount,
    lastPayment,
    favoriteCategory: pickFavoriteCategory(categories),
    payments,
  };
}
