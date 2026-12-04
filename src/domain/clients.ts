import { cleanName } from "../utils/format.ts";
import { normalizeSearch } from "../utils/search.ts";
import { roundCents } from "../utils/numbers.ts";
import { balance } from "./reservations.ts";
import type { Reservation } from "./types.ts";

export type ClientSummary = {
  key: string;
  name: string;
  phone: string;
  pending: number;
  reservationId: string;
  reservationCount: number;
};

export const clientKey = (reservation: Reservation) =>
  `${normalizeSearch(cleanName(reservation.client))}|${reservation.phone}`;

export function summarizeClients(
  reservations: readonly Reservation[],
): ClientSummary[] {
  const clients = new Map<string, ClientSummary>();
  for (const reservation of reservations) {
    const key = clientKey(reservation);
    const existing = clients.get(key);
    if (existing) {
      existing.pending = roundCents(existing.pending + balance(reservation));
      existing.reservationCount++;
    } else {
      clients.set(key, {
        key,
        name: cleanName(reservation.client),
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
