import { balance, isOverdue } from "@domain/reservations";
import type { Product, Reservation } from "@domain/types";
import { dateLabel } from "@utils/dates";
import { money } from "@utils/format";
import { cn } from "cn";
import { ProductThumb } from "@/components/display";
import { CommandItem } from "@/components/ui/command";

function amountLabel(reservation: Reservation) {
  if (reservation.delivered) return "Entregado";
  const owed = balance(reservation);
  return owed > 0 ? money(owed) : "Pagado";
}

export function ReservationOption({
  reservation,
  product,
  day,
  onSelect,
}: {
  reservation: Reservation;
  product: Product | undefined;
  day: string;
  onSelect: () => void;
}) {
  const overdue = isOverdue(reservation, day);
  return (
    <CommandItem value={`apartado-${reservation.id}`} onSelect={onSelect}>
      <ProductThumb src={product?.image} className="size-10" />
      <span className="min-w-0 grow">
        <span className="block truncate font-semibold">
          {reservation.client}
        </span>
        <span
          className={cn(
            "block truncate text-sm",
            overdue ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {overdue
            ? `Venció el ${dateLabel(reservation.due)}`
            : (product?.name ?? "Producto no disponible")}
        </span>
      </span>
      <span className="shrink-0 font-semibold tabular-nums">
        {amountLabel(reservation)}
      </span>
    </CommandItem>
  );
}
