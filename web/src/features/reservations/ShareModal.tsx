import { buildReservationSummary } from "@domain/clientSummary";
import type { Product, Reservation } from "@domain/types";
import { whatsAppUrl } from "@domain/whatsapp";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Modal } from "@/components/Modal";
import { Button } from "@/components/ui";
import { copyText } from "@/lib/browser";
import { errorMessage } from "@/lib/errors";
import { createPublicLink } from "@/server/store.functions";

export function ShareModal({
  storeName,
  reservation,
  product,
  onClose,
}: {
  storeName: string;
  reservation: Reservation;
  product: Product | undefined;
  onClose: () => void;
}) {
  const createLink = useServerFn(createPublicLink);
  const link = useQuery({
    queryKey: ["public-link", reservation.id],
    queryFn: () => createLink({ data: { id: reservation.id } }),
    staleTime: Infinity,
  });
  const summary = buildReservationSummary(storeName, reservation, product);
  const message = link.data
    ? `${summary}\n\nConsulta tu saldo actualizado aquí:\n${link.data.url}`
    : summary;
  const whatsApp = whatsAppUrl(reservation.phone, message);

  return (
    <Modal title="Compartir apartado" onClose={onClose}>
      {link.isPending ? (
        <p role="status" className="text-ink-soft">
          Preparando el enlace…
        </p>
      ) : (
        <div className="grid gap-4">
          {link.isError && (
            <p className="text-sm text-bad">
              {errorMessage(link.error, "No pudimos generar el enlace.")} El
              mensaje irá sin enlace.
            </p>
          )}
          <p className="max-h-72 overflow-y-auto rounded-xl bg-page p-4 text-sm break-words whitespace-pre-wrap">
            {message}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => void copyText(message, "Mensaje copiado.")}
            >
              Copiar mensaje
            </Button>
            {whatsApp && (
              <a
                href={whatsApp}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center rounded-xl bg-wash px-4 text-[0.9375rem] font-semibold hover:bg-line"
              >
                Abrir WhatsApp
              </a>
            )}
            {link.data && (
              <a
                href={link.data.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center rounded-xl px-4 text-[0.9375rem] font-semibold hover:bg-wash"
              >
                Ver página
              </a>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
