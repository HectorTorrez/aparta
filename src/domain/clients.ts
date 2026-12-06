import { dateLabel } from "../utils/dates.ts";
import { cleanName, count } from "../utils/format.ts";
import { roundCents } from "../utils/numbers.ts";
import { storedPhone } from "../utils/phone.ts";
import { normalizeSearch } from "../utils/search.ts";
import { balance, isOverdue, paid } from "./reservations.ts";
import type { Client, Reservation } from "./types.ts";

export type ClientSummary = {
  id?: string;
  key: string;
  name: string;
  phone: string;
  pending: number;
  reservationId: string;
  reservationCount: number;
};

export const phoneClientKey = (phone: string) => `phone:${phone}`;

export const nameClientKey = (name: string) =>
  `name:${normalizeSearch(cleanName(name))}`;

export function clientKey(entity: {
  client?: string;
  name?: string;
  phone: string;
}): string {
  const phone = storedPhone(entity.phone);
  if (phone) return phoneClientKey(phone);
  const name = entity.name ?? entity.client ?? "";
  return nameClientKey(name);
}

export function collectClientPhones(
  clients: readonly Client[],
  reservations: readonly Reservation[] = [],
): Set<string> {
  const phones = new Set<string>();
  for (const client of clients) {
    const phone = storedPhone(client.phone);
    if (phone) phones.add(phone);
  }
  for (const reservation of reservations) {
    const phone = storedPhone(reservation.phone);
    if (phone) phones.add(phone);
  }
  return phones;
}

export function deriveClientsFromReservations(
  reservations: readonly Reservation[],
): Client[] {
  const byPhone = new Map<string, Client>();
  for (const reservation of reservations) {
    const phone = storedPhone(reservation.phone);
    if (!phone) continue;
    const existing = byPhone.get(phone);
    const name = cleanName(reservation.client);
    if (!existing) {
      byPhone.set(phone, {
        id: `c-${phone}`,
        name,
        phone,
        createdAt: reservation.date,
      });
    } else if (
      reservation.date &&
      (!existing.createdAt || reservation.date < existing.createdAt)
    ) {
      existing.createdAt = reservation.date;
    }
  }
  return [...byPhone.values()];
}

export function summarizeClients(
  reservations: readonly Reservation[],
  registeredClients: readonly Client[] = [],
): ClientSummary[] {
  const clients = new Map<string, ClientSummary>();
  for (const registered of registeredClients) {
    const phone = storedPhone(registered.phone);
    const key = clientKey({ name: registered.name, phone });
    if (clients.has(key)) continue;
    clients.set(key, {
      id: registered.id,
      key,
      name: cleanName(registered.name),
      phone,
      pending: 0,
      reservationId: "",
      reservationCount: 0,
    });
  }
  for (const reservation of reservations) {
    const phone = storedPhone(reservation.phone);
    const key = clientKey(reservation);
    const existing = clients.get(key);
    if (existing) {
      existing.pending = roundCents(existing.pending + balance(reservation));
      existing.reservationCount++;
      if (!existing.reservationId) existing.reservationId = reservation.id;
    } else {
      clients.set(key, {
        key,
        name: cleanName(reservation.client),
        phone,
        pending: balance(reservation),
        reservationId: reservation.id,
        reservationCount: 1,
      });
    }
  }
  return [...clients.values()];
}

export function findClientByPhone(
  clients: readonly ClientSummary[],
  rawPhone: string,
): ClientSummary | undefined {
  const normalized = storedPhone(rawPhone);
  if (!normalized) return undefined;
  return clients.find((client) => storedPhone(client.phone) === normalized);
}

export function filterClients(
  clients: readonly ClientSummary[],
  query: string,
) {
  const needle = normalizeSearch(query);
  const digits = query.replace(/\D/g, "");
  if (!needle && !digits) return clients;
  return clients.filter(
    (client) =>
      (needle.length > 0 && normalizeSearch(client.name).includes(needle)) ||
      (digits.length > 0 && client.phone.includes(digits)),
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
  id?: string;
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

function earliestDate(a: string, b: string): string {
  if (!a) return b;
  if (!b) return a;
  return a < b ? a : b;
}

function buildProfile(
  key: string,
  items: Reservation[],
  today: string,
  registered?: Client,
): ClientProfile {
  const sorted = [...items].sort(newestFirst);
  const latest = sorted[0];
  const active = sorted.filter((item) => balance(item) > 0 && !item.delivered);
  const dues = active
    .map((item) => item.due)
    .filter(Boolean)
    .sort();
  const earliestReservationDate =
    sorted.length > 0 ? sorted[sorted.length - 1].date : "";
  const phone = registered
    ? storedPhone(registered.phone)
    : latest
      ? storedPhone(latest.phone)
      : "";
  const name = registered
    ? cleanName(registered.name)
    : latest
      ? cleanName(latest.client)
      : "";
  return {
    id: registered?.id,
    key,
    name,
    phone,
    reservations: sorted,
    owed: roundCents(sorted.reduce((sum, item) => sum + balance(item), 0)),
    paid: roundCents(sorted.reduce((sum, item) => sum + paid(item), 0)),
    activeCount: active.length,
    overdueCount: active.filter((item) => isOverdue(item, today)).length,
    nextDue: dues[0] ?? "",
    since: earliestDate(registered?.createdAt ?? "", earliestReservationDate),
  };
}

export function clientProfiles(
  reservations: readonly Reservation[],
  today: string,
  registeredClients: readonly Client[] = [],
): ClientProfile[] {
  const registeredByKey = new Map<string, Client>();
  const groups = new Map<string, Reservation[]>();

  for (const registered of registeredClients) {
    const key = clientKey(registered);
    if (!registeredByKey.has(key)) {
      registeredByKey.set(key, registered);
      groups.set(key, []);
    }
  }

  for (const reservation of reservations) {
    const key = clientKey(reservation);
    const group = groups.get(key);
    if (group) group.push(reservation);
    else groups.set(key, [reservation]);
  }

  return [...groups.entries()]
    .map(([key, items]) =>
      buildProfile(key, items, today, registeredByKey.get(key)),
    )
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
  registeredClients: readonly Client[] = [],
): ClientProfile | undefined {
  if (!key) return undefined;
  const registered = registeredClients.find(
    (client) => clientKey(client) === key || client.id === key,
  );
  const resolvedKey = registered ? clientKey(registered) : key;
  const items = reservations.filter((item) => clientKey(item) === resolvedKey);
  if (!registered && items.length === 0) return undefined;
  return buildProfile(resolvedKey, items, today, registered);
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
  const digits = query.replace(/\D/g, "");
  if (!needle && !digits) return profiles;
  return profiles.filter(
    (profile) =>
      (needle.length > 0 && normalizeSearch(profile.name).includes(needle)) ||
      (digits.length > 0 && profile.phone.includes(digits)),
  );
}

const plural = (value: number, singular: string, many: string) =>
  `${count(value)} ${value === 1 ? singular : many}`;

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
  if (profile.reservations.length === 0) {
    return {
      text: "Sin apartados",
      overdue: false,
    };
  }
  return {
    text: plural(profile.reservations.length, "compra", "compras"),
    overdue: false,
  };
}
