import { Platform, Share } from "react-native";
import type { Reservation, Store } from "../data";
import { createSnapshot, snapshotUrl } from "../domain/clientSnapshot";
export async function shareClientLink(
  store: Store,
  item: Reservation,
  notify: (message: string) => void,
) {
  const base =
    Platform.OS === "web"
      ? window.location.href.split("#")[0]
      : process.env.EXPO_PUBLIC_CLIENT_URL;
  if (!base) {
    notify(
      "Configura EXPO_PUBLIC_CLIENT_URL con la URL de tu web para compartir enlaces.",
    );
    return;
  }
  try {
    const url = snapshotUrl(base, createSnapshot(store, item));
    if (Platform.OS === "web" && navigator.clipboard) {
      await navigator.clipboard.writeText(url);
      notify("Enlace copiado. Compártelo por WhatsApp.");
    } else
      await Share.share({
        message: `Tu apartado en ${store.name}: ${url}`,
        url,
      });
  } catch {
    notify("No se pudo compartir el enlace. Inténtalo de nuevo.");
  }
}
