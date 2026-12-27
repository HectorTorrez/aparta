import { reservationsToCollect } from "@domain/quickSearch";
import { today } from "@utils/dates";
import { count } from "@utils/format";
import { useMemo, useState } from "react";
import { CommandEmpty, CommandGroup } from "@/components/ui/command";
import { useProductIndex } from "@/queries/products";
import { useReservations } from "@/queries/reservations";
import { CommandDialog } from "./CommandDialog";
import { usePanelActions } from "./panelActions";
import { ReservationOption } from "./ReservationOption";

const VISIBLE_LIMIT = 30;

export function CollectDialog({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState("");
  const reservations = useReservations();
  const products = useProductIndex();
  const { open } = usePanelActions();
  const day = today();
  const pending = useMemo(
    () => reservationsToCollect(reservations, products, query, day),
    [reservations, products, query, day],
  );
  return (
    <CommandDialog
      title="Registrar abono"
      description="Elige el apartado que recibe el pago."
      placeholder="Cliente, producto o folio"
      query={query}
      onQueryChange={setQuery}
      onClose={onClose}
    >
      <CommandEmpty>
        {query
          ? "Ningún apartado con saldo coincide."
          : "Nadie te debe por ahora."}
      </CommandEmpty>
      {pending.length > 0 && (
        <CommandGroup>
          {pending.slice(0, VISIBLE_LIMIT).map((item) => (
            <ReservationOption
              key={item.id}
              reservation={item}
              product={products.get(item.productId)}
              day={day}
              onSelect={() => open({ kind: "payment", id: item.id })}
            />
          ))}
        </CommandGroup>
      )}
      {pending.length > VISIBLE_LIMIT && (
        <p className="px-3 py-2 text-sm text-muted-foreground">
          Hay {count(pending.length - VISIBLE_LIMIT)} más. Escribe para
          encontrarlos.
        </p>
      )}
    </CommandDialog>
  );
}
