import { normalizeSearch } from "../utils/search.ts";
import { roundCents } from "../utils/numbers.ts";
import { balance } from "./reservations.ts";
import type { Reservation } from "./types.ts";

export type ClientSummary = {
  name: string;
  phone: string;
  pending: number;
  reservationId: string;
  reservationCount: number;
};

export function summarizeClients(
  reservations: readonly Reservation[],
): ClientSummary[] {
  const clients = new Map<string, ClientSummary>();
  for (const reservation of reservations) {
    const existing = clients.get(reservation.client);
    if (existing) {
      existing.pending = roundCents(existing.pending + balance(reservation));
      existing.reservationCount++;
    } else {
      clients.set(reservation.client, {
        name: reservation.client,
        phone: reservation.phone,
        pending: balance(reservation),
        reservationId: reservation.id,
        reservationCount: 1,
      });
    }
  }
  return [...clients.values()];
}

export function filterClients(
  clients: readonly ClientSummary[],
  query: string,
) {
  const needle = normalizeSearch(query);
  if (!needle) return clients;
  return clients.filter((client) =>
    normalizeSearch(client.name).includes(needle),
  );
}
