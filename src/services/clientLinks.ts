import { Platform, Share } from "react-native";
import { balance, money, paid, type Reservation, type Store } from "../data";
import { createSnapshot, snapshotUrl } from "../domain/clientSnapshot";
export async function shareClientLink(
  store: Store,
  item: Reservation,
  notify: (message: string) => void,
) {
  const base =
    Platform.OS === "web"
      ? process.env.EXPO_PUBLIC_CLIENT_URL || `${window.location.origin}/`
      : process.env.EXPO_PUBLIC_CLIENT_URL;
  if (!base) {
    const product = store.products.find((p) => p.id === item.productId);
    try {
      await Share.share({
        message: `Tu apartado en ${store.name}\n${item.client} · ${product?.name || "Producto"}\nTotal: ${money(item.total)}\nAbonado: ${money(paid(item))}\nSaldo pendiente: ${money(balance(item))}`,
      });
    } catch {
      notify("No se pudo compartir el apartado.");
    }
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
