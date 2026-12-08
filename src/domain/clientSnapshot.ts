import { isIsoDate } from "../utils/dates.ts";
import type { Product, Reservation, Store } from "./types.ts";
export type Snapshot = {
  reservation: Reservation;
  product: Product;
  store: string;
  generated: string;
};
export const MISSING_PRODUCT_NAME = "Producto apartado";
const MAX_HASH_LENGTH = 16_384;
const MAX_SNAPSHOT_PAYMENTS = 200;
const HTTP_URI = /^https?:\/\//;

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
    HTTP_URI.test(uri),
  );
  const primaryImage = HTTP_URI.test(product.image) ? product.image : "";
  return {
    reservation: {
      ...reservation,
      phone: "",
    },
    product: {
      ...restProduct,
      stock: 0,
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
  if (!hash.startsWith("#apartado=") || hash.length > MAX_HASH_LENGTH) return null;
  try {
    const value = JSON.parse(decodeURIComponent(hash.slice(10)));
    if (
      !value ||
      typeof value !== "object" ||
      typeof value.store !== "string" ||
      !Number.isFinite(Date.parse(value.generated))
    )
      return null;
    const r = value.reservation,
      p = value.product;
    if (
      !r ||
      typeof r !== "object" ||
      !p ||
      typeof p !== "object" ||
      typeof r.id !== "string" ||
      typeof r.client !== "string" ||
      typeof r.date !== "string" ||
      !isIsoDate(r.date) ||
      (r.due !== undefined &&
        (typeof r.due !== "string" || (r.due !== "" && !isIsoDate(r.due)))) ||
      (r.deliveredAt !== undefined &&
        (typeof r.deliveredAt !== "string" || !isIsoDate(r.deliveredAt))) ||
      typeof p.name !== "string" ||
      typeof p.image !== "string" ||
      (p.image !== "" && !HTTP_URI.test(p.image)) ||
      typeof r.total !== "number" ||
      !Number.isFinite(r.total) ||
      r.total <= 0 ||
      !Array.isArray(r.payments) ||
      r.payments.length > MAX_SNAPSHOT_PAYMENTS
    )
      return null;
    if (
      !r.payments.every(
        (payment: unknown) =>
          Boolean(payment) &&
          typeof payment === "object" &&
          typeof (payment as Record<string, unknown>).id === "string" &&
          typeof (payment as Record<string, unknown>).amount === "number" &&
          Number.isFinite((payment as Record<string, unknown>).amount) &&
          ((payment as Record<string, unknown>).amount as number) > 0 &&
          typeof (payment as Record<string, unknown>).date === "string" &&
          isIsoDate((payment as Record<string, unknown>).date as string),
      )
    )
      return null;
    return value;
  } catch {
    return null;
  }
}
