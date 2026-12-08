import * as Linking from "expo-linking";
import { balance, paid } from "../domain/reservations";
import type { Product, Reservation } from "../domain/types";
import { dateLabel } from "../utils/dates";
import { money } from "../utils/format";
import { sanitizePhoneForLink } from "../utils/phone";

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

export async function openWhatsAppReminder(
  storeName: string,
  reservation: Reservation,
  product?: Product,
): Promise<boolean> {
  const digits = sanitizePhoneForLink(reservation.phone);
  if (!digits) return false;
  const text = buildWhatsAppReminder(storeName, reservation, product);
  const url = `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  await Linking.openURL(url);
  return true;
}

export async function openWhatsAppChat(
  storeName: string,
  clientName: string,
  phone: string,
): Promise<boolean> {
  const digits = sanitizePhoneForLink(phone);
  if (!digits) return false;
  const text = `Hola ${clientName}, te saludamos de ${storeName}.`;
  const url = `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  await Linking.openURL(url);
  return true;
}
