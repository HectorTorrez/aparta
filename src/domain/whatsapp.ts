import { dateLabel } from "../utils/dates.ts";
import { money } from "../utils/format.ts";
import { sanitizePhoneForLink } from "../utils/phone.ts";
import { balance, paid } from "./reservations.ts";
import type { Product, Reservation } from "./types.ts";

export function buildWhatsAppReminder(
  storeName: string,
  reservation: Reservation,
  product?: Product,
): string {
  const remaining = balance(reservation);
  const paidTotal = paid(reservation);
  const itemName = product?.name || "tu producto";
  const duePart = reservation.due
    ? ` Fecha acordada de entrega: ${dateLabel(reservation.due)}.`
    : "";
  if (remaining === 0) {
    return `Hola ${reservation.client}, te saludamos de ${storeName}. Tu apartado de ${itemName} (${reservation.id}) ya está pagado por completo (${money(reservation.total)}). ¡Cuando gustes coordinamos la entrega!`;
  }
  return `Hola ${reservation.client}, te saludamos de ${storeName}. Te compartimos el estado de tu apartado ${reservation.id} (${itemName}): llevas abonado ${money(paidTotal)} y tu saldo pendiente es ${money(remaining)}.${duePart}`;
}

export const buildWhatsAppGreeting = (storeName: string, clientName: string) =>
  `Hola ${clientName}, te saludamos de ${storeName}.`;

export function whatsAppUrl(phone: string, text: string): string | null {
  const digits = sanitizePhoneForLink(phone);
  return digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
    : null;
}
