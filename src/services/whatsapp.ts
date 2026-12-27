import * as Linking from "expo-linking";
import type { Product, Reservation } from "../domain/types";
import {
  buildWhatsAppGreeting,
  buildWhatsAppReminder,
  whatsAppUrl,
} from "../domain/whatsapp";

async function openChat(phone: string, text: string): Promise<boolean> {
  const url = whatsAppUrl(phone, text);
  if (!url) return false;
  await Linking.openURL(url);
  return true;
}

export const openWhatsAppReminder = (
  storeName: string,
  reservation: Reservation,
  product?: Product,
): Promise<boolean> =>
  openChat(
    reservation.phone,
    buildWhatsAppReminder(storeName, reservation, product),
  );

export const openWhatsAppChat = (
  storeName: string,
  clientName: string,
  phone: string,
): Promise<boolean> =>
  openChat(phone, buildWhatsAppGreeting(storeName, clientName));
