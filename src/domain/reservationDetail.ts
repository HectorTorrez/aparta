import { dateLabel, longDateLabel } from "../utils/dates.ts";
import { money } from "../utils/format.ts";
import { formatStoredPhone } from "../utils/phone.ts";
import { balance, isOverdue, paid, progress } from "./reservations.ts";
import type { Product, Reservation } from "./types.ts";

export type DetailPrimaryAction = "pay" | "deliver" | "none";

export type ReservationDetailView = {
  statusLabel: string;
  overdue: boolean;
  productLine: string;
  amountCaption: string;
  amountLabel: string;
  paidLine: string;
  progress: number;
  primaryAction: DetailPrimaryAction;
  canMessage: boolean;
  deliveryLabel: string;
  phoneLabel: string;
  createdLabel: string;
};

function statusLabelFor(item: Reservation, overdue: boolean, remaining: number) {
  if (item.delivered) return "Entregado";
  if (overdue) return "Vencido";
  if (remaining === 0) return "Pagado";
  return "Al corriente";
}

function deliveryLabelFor(item: Reservation) {
  if (item.delivered) {
    return item.deliveredAt
      ? `Entregado ${dateLabel(item.deliveredAt)}`
      : "Entregado";
  }
  return item.due ? dateLabel(item.due) : "Por coordinar";
}

function primaryActionFor(item: Reservation, remaining: number) {
  if (item.delivered) return "none";
  return remaining > 0 ? "pay" : "deliver";
}

export function describeReservationDetail(
  item: Reservation,
  product: Product | undefined,
  today: string,
): ReservationDetailView {
  const remaining = balance(item);
  const overdue = isOverdue(item, today);
  const pending = remaining > 0;
  const productName = product?.name || "Producto no disponible";
  const showDue = Boolean(item.due) && !item.delivered;
  return {
    statusLabel: statusLabelFor(item, overdue, remaining),
    overdue,
    productLine: showDue
      ? `${productName} · entrega el ${longDateLabel(item.due)}`
      : productName,
    amountCaption: pending ? "Resta" : "Total pagado",
    amountLabel: money(pending ? remaining : item.total),
    paidLine: pending
      ? `pagado ${money(paid(item))} de ${money(item.total)}`
      : "",
    progress: progress(item),
    primaryAction: primaryActionFor(item, remaining),
    canMessage: !item.delivered && Boolean(item.phone),
    deliveryLabel: deliveryLabelFor(item),
    phoneLabel: item.phone ? formatStoredPhone(item.phone) : "Sin número",
    createdLabel: dateLabel(item.date),
  };
}
