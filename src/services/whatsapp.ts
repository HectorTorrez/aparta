import * as Linking from "expo-linking";
import { withPublicLink } from "../domain/clientSummary";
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
  product: Product | undefined,
  publicUrl: string | null,
): Promise<boolean> =>
  openChat(
    reservation.phone,
    withPublicLink(
      buildWhatsAppReminder(storeName, reservation, product),
      publicUrl,
    ),
  );

export const openWhatsAppChat = (
  storeName: string,
  clientName: string,
  phone: string,
): Promise<boolean> =>
  openChat(phone, buildWhatsAppGreeting(storeName, clientName));
