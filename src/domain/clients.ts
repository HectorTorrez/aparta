import { dateLabel } from "../utils/dates.ts";
import { cleanName } from "../utils/format.ts";
import { normalizeSearch } from "../utils/search.ts";
import { roundCents } from "../utils/numbers.ts";
import { balance, isOverdue, paid } from "./reservations.ts";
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

export function suggestClients(
  clients: readonly ClientSummary[],
  query: string,
  limit = 3,
): ClientSummary[] {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const matches = filterClients(clients, trimmed);
  const exactOnly =
    matches.length === 1 &&
    matches[0].name.toLowerCase() === trimmed.toLowerCase();
  return exactOnly ? [] : matches.slice(0, limit);
}

export type ClientProfile = {
  key: string;
  name: string;
  phone: string;
  reservations: Reservation[];
  owed: number;
  paid: number;
  activeCount: number;
  overdueCount: number;
  nextDue: string;
  since: string;
};

const newestFirst = (a: Reservation, b: Reservation) =>
  b.date.localeCompare(a.date);

function buildProfile(
  key: string,
  items: Reservation[],
  today: string,
): ClientProfile {
  const sorted = [...items].sort(newestFirst);
  const latest = sorted[0];
  const active = sorted.filter((item) => balance(item) > 0 && !item.delivered);
  const dues = active
    .map((item) => item.due)
    .filter(Boolean)
    .sort();
  return {
    key,
    name: cleanName(latest.client),
    phone: latest.phone,
    reservations: sorted,
    owed: roundCents(sorted.reduce((sum, item) => sum + balance(item), 0)),
    paid: roundCents(sorted.reduce((sum, item) => sum + paid(item), 0)),
    activeCount: active.length,
    overdueCount: active.filter((item) => isOverdue(item, today)).length,
    nextDue: dues[0] ?? "",
    since: sorted[sorted.length - 1].date,
  };
}

export function clientProfiles(
  reservations: readonly Reservation[],
  today: string,
): ClientProfile[] {
  const groups = new Map<string, Reservation[]>();
  for (const reservation of reservations) {
    const key = clientKey(reservation);
    const group = groups.get(key);
    if (group) group.push(reservation);
    else groups.set(key, [reservation]);
  }
  return [...groups.entries()]
    .map(([key, items]) => buildProfile(key, items, today))
    .sort(
      (a, b) =>
        b.overdueCount - a.overdueCount ||
        b.owed - a.owed ||
        a.name.localeCompare(b.name),
    );
}

export function findClientProfile(
  reservations: readonly Reservation[],
  key: string,
  today: string,
): ClientProfile | undefined {
  const items = reservations.filter((item) => clientKey(item) === key);
  return items.length > 0 ? buildProfile(key, items, today) : undefined;
}

export function splitByBalance(profiles: readonly ClientProfile[]) {
  return {
    withBalance: profiles.filter((profile) => profile.owed > 0),
    settled: profiles.filter((profile) => profile.owed === 0),
  };
}

export function filterProfiles(
  profiles: readonly ClientProfile[],
  query: string,
) {
  const needle = normalizeSearch(query);
  if (!needle) return profiles;
  return profiles.filter(
    (profile) =>
      normalizeSearch(profile.name).includes(needle) ||
      profile.phone.includes(needle),
  );
}

const plural = (value: number, singular: string, many: string) =>
  `${value} ${value === 1 ? singular : many}`;

export function clientStatusLine(
  profile: ClientProfile,
  currentYear = new Date().getFullYear(),
): { text: string; overdue: boolean } {
  if (profile.overdueCount > 0)
    return {
      text: plural(profile.overdueCount, "apartado vencido", "apartados vencidos"),
      overdue: true,
    };
  if (profile.activeCount > 0) {
    const active = plural(profile.activeCount, "apartado", "apartados");
    return {
      text: profile.nextDue
        ? `${active} · entrega ${dateLabel(profile.nextDue, currentYear)}`
        : active,
      overdue: false,
    };
  }
  return {
    text: plural(profile.reservations.length, "compra", "compras"),
    overdue: false,
  };
}
