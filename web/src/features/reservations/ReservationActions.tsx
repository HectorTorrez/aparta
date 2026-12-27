import { balance, isReadyForDelivery } from "@domain/reservations";
import type { Reservation } from "@domain/types";
import { buildWhatsAppReminder, whatsAppUrl } from "@domain/whatsapp";
import { Link } from "@tanstack/react-router";
import {
  Ellipsis,
  Eye,
  HandCoins,
  MessageCircle,
  PackageCheck,
  Share2,
} from "lucide-react";
import { ExternalButton } from "@/components/ButtonLink";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePanelActions } from "@/features/panel/panelActions";
import { useProductIndex } from "@/queries/products";
import { useProfile } from "@/queries/profile";

export function ReservationActions({
  reservation,
  compact = false,
}: {
  reservation: Reservation;
  compact?: boolean;
}) {
  const { open, deliver } = usePanelActions();
  const { id, client } = reservation;
  const payable = !reservation.delivered && balance(reservation) > 0;
  const ready = isReadyForDelivery(reservation);
  const buttonClass = compact ? "max-md:hidden" : undefined;
  return (
    <div className="relative z-10 flex items-center justify-end gap-1">
      {payable && (
        <Button
          variant="secondary"
          size="sm"
          className={buttonClass}
          aria-label={`Abonar al apartado de ${client}`}
          onClick={() => open({ kind: "payment", id })}
        >
          Abonar
        </Button>
      )}
      {ready && (
        <Button
          variant="secondary"
          size="sm"
          className={buttonClass}
          aria-label={`Entregar el apartado de ${client}`}
          onClick={() => deliver(id)}
        >
          Entregar
        </Button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Más acciones para ${client}`}
          >
            <Ellipsis aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {payable && (
            <DropdownMenuItem onSelect={() => open({ kind: "payment", id })}>
              <HandCoins aria-hidden /> Registrar abono
            </DropdownMenuItem>
          )}
          {ready && (
            <DropdownMenuItem onSelect={() => deliver(id)}>
              <PackageCheck aria-hidden /> Marcar como entregado
            </DropdownMenuItem>
          )}
          {!reservation.delivered && (
            <ReminderItem reservation={reservation} />
          )}
          <DropdownMenuItem onSelect={() => open({ kind: "share", id })}>
            <Share2 aria-hidden /> Compartir
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/apartados/$id" params={{ id }}>
              <Eye aria-hidden /> Ver apartado
            </Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function useReminderUrl(reservation: Reservation) {
  const { name } = useProfile();
  const products = useProductIndex();
  return whatsAppUrl(
    reservation.phone,
    buildWhatsAppReminder(
      name,
      reservation,
      products.get(reservation.productId),
    ),
  );
}

export function ReminderButton({ reservation }: { reservation: Reservation }) {
  const href = useReminderUrl(reservation);
  if (!href) return null;
  return (
    <ExternalButton
      href={href}
      variant="ghost"
      size="sm"
      className="max-sm:hidden"
      aria-label={`Recordar a ${reservation.client} por WhatsApp`}
    >
      Recordar
    </ExternalButton>
  );
}

function ReminderItem({ reservation }: { reservation: Reservation }) {
  const href = useReminderUrl(reservation);
  if (!href) return null;
  return (
    <DropdownMenuItem asChild>
      <a href={href} target="_blank" rel="noreferrer">
        <MessageCircle aria-hidden /> Enviar saldo por WhatsApp
      </a>
    </DropdownMenuItem>
  );
}
