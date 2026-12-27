import {
  ALL_CATEGORIES,
  isAvailabilityFilter,
  type AvailabilityFilter,
} from "@domain/products";
import {
  REPORT_PERIODS,
  type ReportPeriod,
} from "@domain/reports";
import {
  isReservationFilter,
  type ReservationFilter,
} from "@domain/reservations";

const text = (value: unknown) =>
  typeof value === "string" || typeof value === "number"
    ? String(value) || undefined
    : undefined;

export type ReservationSearch = { q?: string; filtro?: ReservationFilter };

export const reservationSearch = (
  raw: Record<string, unknown>,
): ReservationSearch => ({
  q: text(raw.q),
  filtro:
    isReservationFilter(raw.filtro) && raw.filtro !== "Todos"
      ? raw.filtro
      : undefined,
});

export type ProductSearch = {
  q?: string;
  categoria?: string;
  disponibilidad?: AvailabilityFilter;
};

export function productSearch(raw: Record<string, unknown>): ProductSearch {
  const availability = text(raw.disponibilidad);
  const category = text(raw.categoria);
  return {
    q: text(raw.q),
    categoria: category === ALL_CATEGORIES ? undefined : category,
    disponibilidad:
      isAvailabilityFilter(availability) && availability !== "Todos"
        ? availability
        : undefined,
  };
}

export const clientSearch = (raw: Record<string, unknown>): { q?: string } => ({
  q: text(raw.q),
});

export const CLIENT_TABS = ["top", "debtors"] as const;
export type ClientTab = (typeof CLIENT_TABS)[number];

export const reportSearch = (
  raw: Record<string, unknown>,
): { periodo?: ReportPeriod; clientes?: ClientTab } => ({
  periodo: REPORT_PERIODS.find((period) => period === raw.periodo),
  clientes: CLIENT_TABS.find((tab) => tab === raw.clientes),
});
