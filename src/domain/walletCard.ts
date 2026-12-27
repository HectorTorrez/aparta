import { dateLabel } from "../utils/dates.ts";
import { money } from "../utils/format.ts";
import { balance, isOverdue, progress } from "./reservations.ts";
import type { Product, Reservation } from "./types.ts";

export type WalletCardView = {
  productName: string;
  productLine: string;
  owedLabel: string;
  amountCaption: string;
  amountLabel: string;
  totalLabel: string;
  dueLabel: string;
  overdue: boolean;
  pending: boolean;
  progress: number;
  accessibilityLabel: string;
};

const MISSING_PRODUCT = "Producto no disponible";

function owedLabelFor(item: Reservation, remaining: number) {
  if (item.delivered) return "Entregado";
  if (remaining === 0) return "Pagado";
  return money(remaining);
}

export function describeWalletCard(
  item: Reservation,
  product: Product | undefined,
  today: string,
): WalletCardView {
  const remaining = balance(item);
  const overdue = isOverdue(item, today);
  const productName = product?.name || MISSING_PRODUCT;
  const owedLabel = owedLabelFor(item, remaining);
  const pending = remaining > 0;
  return {
    productName,
    productLine: overdue
      ? `${productName}, venció el ${dateLabel(item.due)}`
      : productName,
    owedLabel,
    amountCaption: pending ? "Resta" : "Total pagado",
    amountLabel: money(pending ? remaining : item.total),
    totalLabel: pending ? `de ${money(item.total)}` : "",
    dueLabel:
      item.due && !item.delivered && !overdue ? `Entrega ${dateLabel(item.due)}` : "",
    overdue,
    pending,
    progress: progress(item),
    accessibilityLabel: `${item.client}, ${productName}. ${owedLabel}${overdue ? ", vencido" : ""}`,
  };
}
