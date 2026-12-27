import type { Product, Reservation } from "@/domain/types";
import { usePublicLinkLoader } from "@/queries/publicLinkQueries";
import { errorFeedback, selectionFeedback } from "@/services/feedback";
import {
  sharePublicLink,
  shareReservationSummary,
} from "@/services/reservationSummary";
import { openWhatsAppReminder } from "@/services/whatsapp";
import { useNotify } from "@/state/ToastProvider";
import { sanitizePhoneForLink } from "@/utils/phone";
import { useCallback, useRef, useState } from "react";

const MISSING_LINK = "No pudimos generar el enlace. El mensaje va sin él.";

export function useReservationSharing(storeName: string) {
  const loadPublicLink = usePublicLinkLoader();
  const notify = useNotify();
  const busy = useRef(false);
  const [preparing, setPreparing] = useState(false);

  const fail = useCallback(
    (message: string) => {
      errorFeedback();
      notify(message, "error");
    },
    [notify],
  );

  const send = useCallback(
    async (
      reservationId: string,
      failure: string,
      deliver: (publicUrl: string | null) => Promise<unknown>,
    ) => {
      if (busy.current) return;
      busy.current = true;
      setPreparing(true);
      selectionFeedback();
      try {
        const publicUrl = await loadPublicLink(reservationId);
        setPreparing(false);
        await deliver(publicUrl);
        if (!publicUrl) fail(MISSING_LINK);
      } catch {
        fail(failure);
      } finally {
        busy.current = false;
        setPreparing(false);
      }
    },
    [fail, loadPublicLink],
  );

  const share = useCallback(
    (reservation: Reservation, product: Product | undefined) =>
      void send(
        reservation.id,
        "No pudimos compartir el apartado. Intenta de nuevo.",
        (publicUrl) =>
          shareReservationSummary(storeName, reservation, product, publicUrl),
      ),
    [send, storeName],
  );

  const shareLink = useCallback(
    (reservation: Reservation) =>
      void send(
        reservation.id,
        "No pudimos generar el enlace. Intenta de nuevo.",
        async (publicUrl) => {
          if (!publicUrl) throw new Error("missing public link");
          await sharePublicLink(publicUrl);
        },
      ),
    [send],
  );

  const sendWhatsApp = useCallback(
    (reservation: Reservation, product: Product | undefined): boolean => {
      if (!sanitizePhoneForLink(reservation.phone)) {
        fail("Este apartado no tiene WhatsApp registrado.");
        return false;
      }
      void send(
        reservation.id,
        "No pudimos abrir WhatsApp en este dispositivo.",
        (publicUrl) =>
          openWhatsAppReminder(storeName, reservation, product, publicUrl),
      );
      return true;
    },
    [fail, send, storeName],
  );

  return { preparing, share, shareLink, sendWhatsApp };
}
