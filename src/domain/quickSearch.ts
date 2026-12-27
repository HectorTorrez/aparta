import { filterProfiles, type ClientProfile } from "./clients.ts";
import { filterProducts } from "./products.ts";
import { filterReservations, isOverdue } from "./reservations.ts";
import type { Product, ProductIndex, Reservation } from "./types.ts";

const RESULTS_PER_GROUP = 5;

export type QuickSearchResults = {
  reservations: Reservation[];
  clients: ClientProfile[];
  products: Product[];
};

export function quickSearch(
  source: {
    reservations: readonly Reservation[];
    clients: readonly ClientProfile[];
    products: readonly Product[];
    productIndex: ProductIndex;
  },
  query: string,
  limit = RESULTS_PER_GROUP,
): QuickSearchResults {
  if (!query.trim()) return { reservations: [], clients: [], products: [] };
  const matches = filterReservations(
    source.reservations,
    source.productIndex,
    "Todos",
    query,
  );
  return {
    reservations: [
      ...matches.filter((item) => !item.delivered),
      ...matches.filter((item) => item.delivered),
    ].slice(0, limit),
    clients: filterProfiles(source.clients, query).slice(0, limit),
    products: filterProducts(source.products, query).slice(0, limit),
  };
}

const byUrgency = (today: string) => (a: Reservation, b: Reservation) =>
  Number(isOverdue(b, today)) - Number(isOverdue(a, today)) ||
  Number(Boolean(b.due)) - Number(Boolean(a.due)) ||
  a.due.localeCompare(b.due) ||
  a.client.localeCompare(b.client);

export function reservationsToCollect(
  reservations: readonly Reservation[],
  products: ProductIndex,
  query: string,
  today: string,
): Reservation[] {
  return filterReservations(reservations, products, "En curso", query).sort(
    byUrgency(today),
  );
}
