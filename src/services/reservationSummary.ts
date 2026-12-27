import { Share } from "react-native";
import { buildReservationSummary, withPublicLink } from "../domain/clientSummary";
import type { Product, Reservation } from "../domain/types";

const isAbort = (error: unknown) =>
  error instanceof Error && error.name === "AbortError";

export async function shareReservationSummary(
  storeName: string,
  reservation: Reservation,
  product: Product | undefined,
  publicUrl: string | null,
): Promise<void> {
  const summary = buildReservationSummary(storeName, reservation, product);
  try {
    await Share.share({ message: withPublicLink(summary, publicUrl) });
  } catch (error) {
    if (!isAbort(error)) throw error;
  }
}
