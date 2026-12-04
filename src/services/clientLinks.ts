import { Platform, Share } from "react-native";
import type { Reservation, Store } from "../domain/types";
import { createSnapshot, snapshotUrl } from "../domain/clientSnapshot";
import { firstName } from "../utils/format";
export async function shareClientLink(
  store: Store,
  item: Reservation,
  notify: (message: string) => void,
) {
  const base =
    process.env.EXPO_PUBLIC_CLIENT_URL ||
    (Platform.OS === "web" ? window.location.origin : undefined);
  if (!base) {
    notify("La página del cliente aún no está publicada.");
    return;
  }
  try {
    const url = snapshotUrl(base, createSnapshot(store, item));
    const name = firstName(item.client);
    const greeting = name ? `Hola ${name}` : "Hola";
    const message = `${greeting}, aquí puedes consultar tu apartado en ${store.name || "nuestra tienda"}.`;
    if (Platform.OS === "web") {
      if (navigator.share)
        await navigator.share({
          title: `Tu apartado · ${store.name}`,
          text: message,
          url,
        });
      else {
        await navigator.clipboard.writeText(url);
        notify("Enlace copiado. Tu cliente puede abrirlo sin instalar la app.");
      }
      return;
    }
    await Share.share(
      Platform.OS === "ios"
        ? { message, url }
        : { message: `${message}\n${url}` },
    );
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") return;
    notify("No se pudo compartir el enlace. Inténtalo de nuevo.");
  }
}
