import type { Product, Reservation, Store } from "./types.ts";
export type Snapshot = {
  reservation: Reservation;
  product: Product;
  store: string;
  generated: string;
};
export const MISSING_PRODUCT_NAME = "Producto apartado";

const missingProduct = (reservation: Reservation): Product => ({
  id: reservation.productId,
  name: MISSING_PRODUCT_NAME,
  category: "",
  price: reservation.total,
  image: "",
  stock: 0,
});

export function createSnapshot(
  store: Store,
  reservation: Reservation,
): Snapshot {
  const product = store.products.find(
    (item) => item.id === reservation.productId,
  ) ?? missingProduct(reservation);
  const { images: _ignoredImages, ...restProduct } = product;
  const remoteImages = (product.images ?? []).filter((uri) =>
    /^https?:\/\//.test(uri),
  );
  const primaryImage = /^https?:\/\//.test(product.image) ? product.image : "";
  return {
    reservation,
    product: {
      ...restProduct,
      image: primaryImage,
      ...(remoteImages.length > 0 ? { images: remoteImages } : {}),
    },
    store: store.name,
    generated: new Date().toISOString(),
  };
}
export function snapshotUrl(base: string, snapshot: Snapshot) {
  const url = new URL("/apartado", base);
  if (!["http:", "https:"].includes(url.protocol))
    throw new Error("La consulta necesita una dirección web.");
  url.hash = `apartado=${encodeURIComponent(JSON.stringify(snapshot))}`;
  return url.toString();
}
export function parseSnapshot(hash: string): Snapshot | null {
  if (!hash.startsWith("#apartado=")) return null;
  try {
    const value = JSON.parse(decodeURIComponent(hash.slice(10)));
    if (
      typeof value.store !== "string" ||
      !Number.isFinite(Date.parse(value.generated))
    )
      return null;
    const r = value.reservation,
      p = value.product;
    if (
      !r ||
      !p ||
      typeof r.id !== "string" ||
      typeof r.client !== "string" ||
      typeof p.name !== "string" ||
      typeof p.image !== "string" ||
      typeof r.total !== "number" ||
      !Number.isFinite(r.total) ||
      r.total <= 0 ||
      !Array.isArray(r.payments)
    )
      return null;
    if (
      !r.payments.every(
        (payment: Record<string, unknown>) =>
          typeof payment.id === "string" &&
          typeof payment.amount === "number" &&
          Number.isFinite(payment.amount) &&
          payment.amount > 0 &&
          typeof payment.date === "string" &&
          Number.isFinite(Date.parse(payment.date)),
      )
    )
      return null;
    return value;
  } catch {
    return null;
  }
}
