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
  resolvePublicUrl?: () => Promise<string | null>,
) {
  let publicUrl: string | null = null;
  if (resolvePublicUrl) {
    try {
      publicUrl = await resolvePublicUrl();
    } catch {
      publicUrl = null;
    }
  }
  const baseMessage = buildReservationSummary(storeName, reservation, product);
  const message = publicUrl
    ? `${baseMessage}\n\nConsulta tu saldo actualizado aquí:\n${publicUrl}`
    : baseMessage;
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
