import { Platform, Share } from "react-native";
import { buildReservationSummary } from "../domain/clientSummary";
import type { Product, Reservation } from "../domain/types";

const isAbort = (error: unknown) =>
  error instanceof Error && error.name === "AbortError";

export async function shareReservationSummary(
  storeName: string,
  reservation: Reservation,
  product: Product | undefined,
  notify: (message: string) => void,
) {
  const message = buildReservationSummary(storeName, reservation, product);
  try {
    if (Platform.OS === "web") {
      if (navigator.share) {
        await navigator.share({ title: "Tu apartado", text: message });
        return;
      }
      await navigator.clipboard.writeText(message);
      notify("Resumen copiado. Pégalo en WhatsApp para tu cliente.");
      return;
    }
    await Share.share({ message });
  } catch (error) {
    if (isAbort(error)) return;
    notify("No se pudo compartir el resumen. Inténtalo de nuevo.");
  }
}
