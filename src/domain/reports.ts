import { takeFirst } from "../utils/collections.ts";
import {
  addDays,
  dateLabel,
  dateRangeLabel,
  isIsoDate,
  monthYearLabel,
  shortMonthLabel,
  shortWeekdayLabel,
} from "../utils/dates.ts";
import { cleanName, count, money } from "../utils/format.ts";
import { roundCents } from "../utils/numbers.ts";
import { storedPhone } from "../utils/phone.ts";
import { clientKey } from "./clients.ts";
import {
  balance,
  isOverdue,
  isReadyForDelivery,
  paid,
} from "./reservations.ts";
import type {
  Client,
  Product,
  ProductIndex,
  Reservation,
  Store,
} from "./types.ts";

export const REPORT_PERIODS = ["7d", "30d", "90d", "all"] as const;

export type ReportPeriod = (typeof REPORT_PERIODS)[number];

export const REPORT_PERIOD_LABELS: Record<ReportPeriod, string> = {
  "7d": "7 días",
  "30d": "30 días",
  "90d": "90 días",
  all: "Todo",
};

export const LOW_STOCK_THRESHOLD = 2;

const TOP_PRODUCTS_LIMIT = 5;
const TOP_CATEGORIES_LIMIT = 6;
const TOP_CLIENTS_LIMIT = 5;
const ALL_TIME_MONTH_BUCKETS = 6;
const MISSING_PRODUCT = "Producto no disponible";
const UNCATEGORIZED = "Sin categoría";

export type PeriodSummary = {
  collected: number;
  previousCollected: number | null;
  collectedDeltaPercent: number | null;
  paymentCount: number;
  averagePayment: number;
  soldTotal: number;
  reservationsCreated: number;
  averageTicket: number;
  deliveredCount: number;
};

export type ReportBucket = {
  key: string;
  label: string;
  detailLabel: string;
  start: string;
  end: string;
  collected: number;
  paymentCount: number;
  ratio: number;
};

export type PortfolioHealth = {
  totalReserved: number;
  totalCollected: number;
  totalPending: number;
  collectionRate: number;
  activeCount: number;
  onTrackCount: number;
  onTrackPending: number;
  overdueCount: number;
  overduePending: number;
  readyCount: number;
  readyTotal: number;
  deliveredCount: number;
  deliveredTotal: number;
  totalReservations: number;
  completionRate: number;
};

export type ProductStat = {
  productId: string;
  name: string;
  category: string;
  image?: string;
  exists: boolean;
  stock: number;
  reservationsCount: number;
  totalSold: number;
  collected: number;
  share: number;
  barRatio: number;
};

export type CategoryStat = {
  category: string;
  reservationsCount: number;
  totalSold: number;
  share: number;
};

export type ClientStat = {
  key: string;
  name: string;
  phone: string;
  paid: number;
  pending: number;
  reservationsCount: number;
  overdueCount: number;
};

export type InventorySummary = {
  productCount: number;
  totalUnits: number;
  estimatedValue: number;
  outOfStockCount: number;
  lowStockCount: number;
  activeClientCount: number;
  totalClientCount: number;
};

export type Report = {
  period: ReportPeriod;
  periodLabel: string;
  hasAnyData: boolean;
  hasPeriodActivity: boolean;
  periodSummary: PeriodSummary;
  series: ReportBucket[];
  peakBucket: ReportBucket | null;
  portfolio: PortfolioHealth;
  topProducts: ProductStat[];
  categories: CategoryStat[];
  topClients: ClientStat[];
  topDebtors: ClientStat[];
  inventory: InventorySummary;
};

type DateWindow = {
  start: string;
  end: string;
  prevStart: string;
  prevEnd: string;
};

function periodWindow(period: ReportPeriod, today: string): DateWindow | null {
  if (period === "all") return null;
  const days = period === "7d" ? 7 : period === "30d" ? 30 : 90;
  return {
    start: addDays(today, -(days - 1)),
    end: today,
    prevStart: addDays(today, -(days * 2 - 1)),
    prevEnd: addDays(today, -days),
  };
}

function inRange(date: string, start: string, end: string) {
  return Boolean(date) && date >= start && date <= end;
}

function yearOf(isoDate: string) {
  const parsed = Number.parseInt(isoDate.slice(0, 4), 10);
  return Number.isFinite(parsed) ? parsed : new Date().getFullYear();
}

function capitalize(value: string) {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

function shiftMonth(year: number, monthIndex: number, delta: number) {
  const total = year * 12 + monthIndex + delta;
  const nextYear = Math.floor(total / 12);
  const nextMonth = ((total % 12) + 12) % 12;
  return { year: nextYear, monthIndex: nextMonth };
}

function monthBounds(year: number, monthIndex: number) {
  const month = String(monthIndex + 1).padStart(2, "0");
  const lastDay = new Date(year, monthIndex + 1, 0, 12).getDate();
  return {
    start: `${year}-${month}-01`,
    end: `${year}-${month}-${String(lastDay).padStart(2, "0")}`,
  };
}

function createBuckets(
  period: ReportPeriod,
  today: string,
  latestPaymentDate: string,
): ReportBucket[] {
  const currentYear = yearOf(today);
  if (period === "7d") {
    return Array.from({ length: 7 }, (_, index) => {
      const date = addDays(today, index - 6);
      return {
        key: date,
        label: shortWeekdayLabel(date),
        detailLabel: dateLabel(date, currentYear),
        start: date,
        end: date,
        collected: 0,
        paymentCount: 0,
        ratio: 0,
      };
    });
  }
  if (period === "30d" || period === "90d") {
    const step = period === "30d" ? 5 : 15;
    const totalDays = step * 6;
    return Array.from({ length: 6 }, (_, index) => {
      const start = addDays(today, -(totalDays - 1) + index * step);
      const end = addDays(today, -(totalDays - step) + index * step);
      return {
        key: `${start}:${end}`,
        label: dateLabel(end, currentYear),
        detailLabel: dateRangeLabel(start, end, currentYear),
        start,
        end,
        collected: 0,
        paymentCount: 0,
        ratio: 0,
      };
    });
  }
  const anchorIso =
    isIsoDate(latestPaymentDate) && latestPaymentDate > today
      ? latestPaymentDate
      : today;
  const anchorYear = Number.parseInt(anchorIso.slice(0, 4), 10);
  const anchorMonthIndex = Number.parseInt(anchorIso.slice(5, 7), 10) - 1;
  return Array.from({ length: ALL_TIME_MONTH_BUCKETS }, (_, index) => {
    const offset = index - (ALL_TIME_MONTH_BUCKETS - 1);
    const { year, monthIndex } = shiftMonth(anchorYear, anchorMonthIndex, offset);
    const { start, end } = monthBounds(year, monthIndex);
    return {
      key: `${year}-${String(monthIndex + 1).padStart(2, "0")}`,
      label: shortMonthLabel(start),
      detailLabel: capitalize(monthYearLabel(year, monthIndex)),
      start,
      end,
      collected: 0,
      paymentCount: 0,
      ratio: 0,
    };
  });
}

function normalizeCategory(category: string | undefined) {
  const trimmed = category?.trim();
  return trimmed ? trimmed : UNCATEGORIZED;
}

function buildProductIndex(
  products: readonly Product[] | ProductIndex,
): ProductIndex {
  if (products instanceof Map) return products;
  return new Map((products as readonly Product[]).map((item) => [item.id, item]));
}

type MutableProductAgg = {
  productId: string;
  name: string;
  category: string;
  image?: string;
  exists: boolean;
  stock: number;
  reservationsCount: number;
  totalSold: number;
  collected: number;
};

type MutableCategoryAgg = {
  category: string;
  reservationsCount: number;
  totalSold: number;
};

type MutableClientAgg = {
  key: string;
  name: string;
  phone: string;
  periodPaid: number;
  periodReservations: number;
  totalPaid: number;
  pending: number;
  totalReservations: number;
  overdueCount: number;
};

function registerKnownClients(
  clients: readonly Client[],
  byClient: Map<string, MutableClientAgg>,
) {
  for (const client of clients) {
    const key = clientKey(client);
    if (byClient.has(key)) continue;
    byClient.set(key, {
      key,
      name: cleanName(client.name),
      phone: storedPhone(client.phone),
      periodPaid: 0,
      periodReservations: 0,
      totalPaid: 0,
      pending: 0,
      totalReservations: 0,
      overdueCount: 0,
    });
  }
}

export function buildReport(
  store: Pick<Store, "clients" | "products" | "reservations">,
  today: string,
  period: ReportPeriod = "30d",
  productIndex?: ProductIndex,
): Report {
  const products = productIndex ?? buildProductIndex(store.products);
  const window = periodWindow(period, today);

  let latestPaymentDate = "";
  for (const reservation of store.reservations) {
    for (const payment of reservation.payments) {
      if (isIsoDate(payment.date) && payment.date > latestPaymentDate)
        latestPaymentDate = payment.date;
    }
  }

  const series = createBuckets(period, today, latestPaymentDate);
  const byProduct = new Map<string, MutableProductAgg>();
  const byCategory = new Map<string, MutableCategoryAgg>();
  const byClient = new Map<string, MutableClientAgg>();
  registerKnownClients(store.clients, byClient);

  let periodCollected = 0;
  let previousCollected = 0;
  let periodPaymentCount = 0;
  let periodSoldTotal = 0;
  let periodReservationsCreated = 0;
  let periodDeliveredCount = 0;

  let totalReserved = 0;
  let totalCollected = 0;
  let totalPending = 0;
  let activeCount = 0;
  let onTrackCount = 0;
  let onTrackPending = 0;
  let overdueCount = 0;
  let overduePending = 0;
  let readyCount = 0;
  let readyTotal = 0;
  let deliveredCount = 0;
  let deliveredTotal = 0;

  for (const reservation of store.reservations) {
    const amountPaid = paid(reservation);
    const remaining = balance(reservation);
    const overdue = isOverdue(reservation, today);
    const ready = isReadyForDelivery(reservation);
    const delivered = Boolean(reservation.delivered);

    totalReserved += reservation.total;
    totalCollected += amountPaid;
    totalPending += remaining;

    if (delivered) {
      deliveredCount += 1;
      deliveredTotal += reservation.total;
    } else if (ready) {
      readyCount += 1;
      readyTotal += reservation.total;
    } else if (remaining > 0) {
      activeCount += 1;
      if (overdue) {
        overdueCount += 1;
        overduePending += remaining;
      } else {
        onTrackCount += 1;
        onTrackPending += remaining;
      }
    }

    const createdInPeriod =
      window === null || inRange(reservation.date, window.start, window.end);
    const deliveredDate =
      reservation.deliveredAt ?? reservation.due ?? reservation.date;
    const deliveredInPeriod =
      delivered &&
      (window === null || inRange(deliveredDate, window.start, window.end));
    if (deliveredInPeriod) periodDeliveredCount += 1;

    const cKey = clientKey(reservation);
    let clientAgg = byClient.get(cKey);
    if (!clientAgg) {
      clientAgg = {
        key: cKey,
        name: cleanName(reservation.client),
        phone: storedPhone(reservation.phone),
        periodPaid: 0,
        periodReservations: 0,
        totalPaid: 0,
        pending: 0,
        totalReservations: 0,
        overdueCount: 0,
      };
      byClient.set(cKey, clientAgg);
    }
    clientAgg.totalPaid += amountPaid;
    clientAgg.pending += remaining;
    clientAgg.totalReservations += 1;
    if (overdue) clientAgg.overdueCount += 1;

    if (createdInPeriod) {
      periodSoldTotal += reservation.total;
      periodReservationsCreated += 1;
      clientAgg.periodReservations += 1;

      const product = products.get(reservation.productId);
      const category = normalizeCategory(product?.category);
      const existingProduct = byProduct.get(reservation.productId);
      if (existingProduct) {
        existingProduct.reservationsCount += 1;
        existingProduct.totalSold += reservation.total;
        existingProduct.collected += amountPaid;
      } else {
        byProduct.set(reservation.productId, {
          productId: reservation.productId,
          name: product?.name ?? MISSING_PRODUCT,
          category,
          image: product?.image,
          exists: Boolean(product),
          stock: product?.stock ?? 0,
          reservationsCount: 1,
          totalSold: reservation.total,
          collected: amountPaid,
        });
      }

      const existingCategory = byCategory.get(category);
      if (existingCategory) {
        existingCategory.reservationsCount += 1;
        existingCategory.totalSold += reservation.total;
      } else {
        byCategory.set(category, {
          category,
          reservationsCount: 1,
          totalSold: reservation.total,
        });
      }
    }

    for (const payment of reservation.payments) {
      const paymentInPeriod =
        window === null || inRange(payment.date, window.start, window.end);
      if (paymentInPeriod) {
        periodCollected += payment.amount;
        periodPaymentCount += 1;
        clientAgg.periodPaid += payment.amount;
      } else if (
        window !== null &&
        inRange(payment.date, window.prevStart, window.prevEnd)
      ) {
        previousCollected += payment.amount;
      }

      if (isIsoDate(payment.date)) {
        for (const bucket of series) {
          if (payment.date >= bucket.start && payment.date <= bucket.end) {
            bucket.collected += payment.amount;
            bucket.paymentCount += 1;
            break;
          }
        }
      }
    }
  }

  let maxBucketCollected = 0;
  let peakBucket: ReportBucket | null = null;
  for (const bucket of series) {
    bucket.collected = roundCents(bucket.collected);
    if (bucket.collected > maxBucketCollected) {
      maxBucketCollected = bucket.collected;
      peakBucket = bucket;
    }
  }
  for (const bucket of series) {
    bucket.ratio =
      maxBucketCollected > 0 ? bucket.collected / maxBucketCollected : 0;
  }

  const roundedPeriodCollected = roundCents(periodCollected);
  const roundedPreviousCollected =
    window === null ? null : roundCents(previousCollected);
  const collectedDeltaPercent =
    roundedPreviousCollected !== null && roundedPreviousCollected > 0
      ? Math.round(
          ((roundedPeriodCollected - roundedPreviousCollected) /
            roundedPreviousCollected) *
            100,
        )
      : null;

  const roundedPeriodSold = roundCents(periodSoldTotal);
  const roundedTotalReserved = roundCents(totalReserved);
  const roundedTotalCollected = roundCents(totalCollected);
  const totalReservations = store.reservations.length;

  const topProductAggs = takeFirst(
    byProduct.values(),
    TOP_PRODUCTS_LIMIT,
    (a, b) =>
      b.totalSold - a.totalSold ||
      b.reservationsCount - a.reservationsCount ||
      a.name.localeCompare(b.name),
  );
  const maxProductSold = topProductAggs[0]?.totalSold ?? 0;
  const topProducts: ProductStat[] = topProductAggs.map((item) => ({
    ...item,
    totalSold: roundCents(item.totalSold),
    collected: roundCents(item.collected),
    share: roundedPeriodSold > 0 ? item.totalSold / roundedPeriodSold : 0,
    barRatio: maxProductSold > 0 ? item.totalSold / maxProductSold : 0,
  }));

  const categories: CategoryStat[] = takeFirst(
    byCategory.values(),
    TOP_CATEGORIES_LIMIT,
    (a, b) =>
      b.totalSold - a.totalSold ||
      b.reservationsCount - a.reservationsCount ||
      a.category.localeCompare(b.category),
  ).map((item) => ({
    category: item.category,
    reservationsCount: item.reservationsCount,
    totalSold: roundCents(item.totalSold),
    share: roundedPeriodSold > 0 ? item.totalSold / roundedPeriodSold : 0,
  }));

  const topClients: ClientStat[] = takeFirst(
    Array.from(byClient.values()).filter(
      (item) => item.periodPaid > 0 || item.periodReservations > 0,
    ),
    TOP_CLIENTS_LIMIT,
    (a, b) =>
      b.periodPaid - a.periodPaid ||
      b.periodReservations - a.periodReservations ||
      a.name.localeCompare(b.name),
  ).map((item) => ({
    key: item.key,
    name: item.name,
    phone: item.phone,
    paid: roundCents(item.periodPaid),
    pending: roundCents(item.pending),
    reservationsCount: item.periodReservations || item.totalReservations,
    overdueCount: item.overdueCount,
  }));

  const topDebtors: ClientStat[] = takeFirst(
    Array.from(byClient.values()).filter((item) => item.pending > 0),
    TOP_CLIENTS_LIMIT,
    (a, b) =>
      b.pending - a.pending ||
      b.overdueCount - a.overdueCount ||
      a.name.localeCompare(b.name),
  ).map((item) => ({
    key: item.key,
    name: item.name,
    phone: item.phone,
    paid: roundCents(item.totalPaid),
    pending: roundCents(item.pending),
    reservationsCount: item.totalReservations,
    overdueCount: item.overdueCount,
  }));

  let totalUnits = 0;
  let estimatedValue = 0;
  let outOfStockCount = 0;
  let lowStockCount = 0;
  for (const product of store.products) {
    totalUnits += product.stock;
    estimatedValue += product.price * product.stock;
    if (product.stock === 0) outOfStockCount += 1;
    else if (product.stock <= LOW_STOCK_THRESHOLD) lowStockCount += 1;
  }

  let activeClientCount = 0;
  for (const client of byClient.values()) {
    if (client.pending > 0) activeClientCount += 1;
  }

  return {
    period,
    periodLabel: REPORT_PERIOD_LABELS[period],
    hasAnyData: totalReservations > 0,
    hasPeriodActivity:
      roundedPeriodCollected > 0 || periodReservationsCreated > 0,
    periodSummary: {
      collected: roundedPeriodCollected,
      previousCollected: roundedPreviousCollected,
      collectedDeltaPercent,
      paymentCount: periodPaymentCount,
      averagePayment:
        periodPaymentCount > 0
          ? roundCents(roundedPeriodCollected / periodPaymentCount)
          : 0,
      soldTotal: roundedPeriodSold,
      reservationsCreated: periodReservationsCreated,
      averageTicket:
        periodReservationsCreated > 0
          ? roundCents(roundedPeriodSold / periodReservationsCreated)
          : 0,
      deliveredCount: periodDeliveredCount,
    },
    series,
    peakBucket,
    portfolio: {
      totalReserved: roundedTotalReserved,
      totalCollected: roundedTotalCollected,
      totalPending: roundCents(totalPending),
      collectionRate:
        roundedTotalReserved > 0
          ? Math.min(1, roundedTotalCollected / roundedTotalReserved)
          : 0,
      activeCount,
      onTrackCount,
      onTrackPending: roundCents(onTrackPending),
      overdueCount,
      overduePending: roundCents(overduePending),
      readyCount,
      readyTotal: roundCents(readyTotal),
      deliveredCount,
      deliveredTotal: roundCents(deliveredTotal),
      totalReservations,
      completionRate:
        totalReservations > 0
          ? (readyCount + deliveredCount) / totalReservations
          : 0,
    },
    topProducts,
    categories,
    topClients,
    topDebtors,
    inventory: {
      productCount: store.products.length,
      totalUnits,
      estimatedValue: roundCents(estimatedValue),
      outOfStockCount,
      lowStockCount,
      activeClientCount,
      totalClientCount: byClient.size,
    },
  };
}

export function buildReportSummary(
  storeName: string,
  report: Report,
  today: string,
): string {
  const title = cleanName(storeName) || "Mi negocio";
  const periodTitle =
    report.period === "all"
      ? "Histórico"
      : `Últimos ${report.periodLabel}`;
  const ratePercent = Math.round(report.portfolio.collectionRate * 100);
  const lines = [
    `Reporte de ${title} (${periodTitle}) · ${dateLabel(today, yearOf(today))}`,
    "",
    `Cobrado: ${money(report.periodSummary.collected)} (${count(report.periodSummary.paymentCount)} abono${report.periodSummary.paymentCount !== 1 ? "s" : ""})`,
    `Vendido: ${money(report.periodSummary.soldTotal)} (${count(report.periodSummary.reservationsCreated)} apartado${report.periodSummary.reservationsCreated !== 1 ? "s" : ""})`,
    "",
    "Cartera actual:",
    `• Por cobrar: ${money(report.portfolio.totalPending)} (${count(report.portfolio.activeCount)} activo${report.portfolio.activeCount !== 1 ? "s" : ""})`,
    `• Tasa de cobro: ${ratePercent}%`,
    `• Listos para entregar: ${count(report.portfolio.readyCount)}`,
    `• Entregados: ${count(report.portfolio.deliveredCount)}`,
  ];
  if (report.portfolio.overdueCount > 0) {
    lines.push(
      `• Vencidos: ${count(report.portfolio.overdueCount)} (${money(report.portfolio.overduePending)})`,
    );
  }
  if (report.topProducts.length > 0) {
    const top = report.topProducts[0];
    lines.push(
      "",
      `Producto líder: ${top.name} (${count(top.reservationsCount)} · ${money(top.totalSold)})`,
    );
  }
  return lines.join("\n");
}
