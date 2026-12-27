import { buildReservationSummary } from "@domain/clientSummary";
import type { Product, Reservation } from "@domain/types";
import { whatsAppUrl } from "@domain/whatsapp";
import { Modal } from "@/components/Modal";
import { ExternalButton } from "@/components/ButtonLink";
import { Spinner } from "@/components/ui/spinner";
import { Button } from "@/components/ui/button";
import { copyText } from "@/lib/browser";
import { errorMessage } from "@/lib/errors";
import { usePublicLink } from "@/queries/reservations";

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
  const link = usePublicLink(reservation.id);
  const summary = buildReservationSummary(storeName, reservation, product);
  const message = link.data
    ? `${summary}\n\nConsulta tu saldo actualizado aquí:\n${link.data.url}`
    : summary;
  const whatsApp = whatsAppUrl(reservation.phone, message);

  return (
    <Modal title="Compartir apartado" onClose={onClose}>
      {link.isPending ? (
        <p
          role="status"
          className="flex items-center gap-2 text-muted-foreground"
        >
          <Spinner aria-hidden />
          Preparando el enlace…
        </p>
      ) : (
        <div className="grid gap-4">
          {link.isError && (
            <p className="text-sm text-destructive">
              {errorMessage(link.error, "No pudimos generar el enlace.")} El
              mensaje irá sin enlace.
            </p>
          )}
          <p className="max-h-72 overflow-y-auto rounded-xl bg-background p-4 text-sm break-words whitespace-pre-wrap">
            {message}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => void copyText(message, "Mensaje copiado.")}>
              Copiar mensaje
            </Button>
            {whatsApp && (
              <ExternalButton href={whatsApp} variant="secondary">
                Abrir WhatsApp
              </ExternalButton>
            )}
            {link.data && (
              <ExternalButton href={link.data.url} variant="ghost">
                Ver página
              </ExternalButton>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
