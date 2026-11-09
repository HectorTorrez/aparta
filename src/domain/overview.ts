import { balance, paid, type Store } from "../data.ts";
export function getOverview(store: Store, today: string) {
  const active = store.reservations.filter((item) => balance(item) > 0);
  const ready = store.reservations.filter(
    (item) => balance(item) === 0 && !item.delivered,
  );
  const payments = store.reservations.flatMap((item) =>
    item.payments.map((payment) => ({
      ...payment,
      client: item.client,
      reservationId: item.id,
    })),
  );
  return {
    pending: active.reduce((sum, item) => sum + balance(item), 0),
    collected: store.reservations.reduce((sum, item) => sum + paid(item), 0),
    todayCollected: payments
      .filter((payment) => payment.date === today)
      .reduce((sum, payment) => sum + payment.amount, 0),
    activeCount: active.length,
    ready,
    upcoming: store.reservations
      .filter((item) => !item.delivered && item.due)
      .slice()
      .sort((a, b) => a.due.localeCompare(b.due))
      .slice(0, 3),
    recentPayments: payments
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 3),
  };
}
