import { Platform, Share, type ShareContent } from "react-native";
import { buildReservationSummary, withPublicLink } from "../domain/clientSummary";
import type { Product, Reservation } from "../domain/types";

const isAbort = (error: unknown) =>
  error instanceof Error && error.name === "AbortError";

async function openShareSheet(content: ShareContent): Promise<void> {
  try {
    await Share.share(content);
  } catch (error) {
    if (!isAbort(error)) throw error;
  }
}

export const shareReservationSummary = (
  storeName: string,
  reservation: Reservation,
  product: Product | undefined,
  publicUrl: string | null,
): Promise<void> =>
  openShareSheet({
    message: withPublicLink(
      buildReservationSummary(storeName, reservation, product),
      publicUrl,
    ),
  });

export const sharePublicLink = (publicUrl: string): Promise<void> =>
  openShareSheet(
    Platform.OS === "ios" ? { url: publicUrl } : { message: publicUrl },
  );
