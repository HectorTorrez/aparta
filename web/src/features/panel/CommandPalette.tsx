import { clientProfiles } from "@domain/clients";
import { stockLabel } from "@domain/products";
import { quickSearch } from "@domain/quickSearch";
import { useNavigate } from "@tanstack/react-router";
import { today } from "@utils/dates";
import { initials, money } from "@utils/format";
import { containsSearch, normalizeSearch } from "@utils/search";
import {
  CircleUserRound,
  Gem,
  HandCoins,
  LogOut,
  PackagePlus,
  Plus,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { ProductThumb } from "@/components/display";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from "@/components/ui/command";
import { useSignOut } from "@/hooks/useSignOut";
import { useClients } from "@/queries/clients";
import { useProductIndex, useProducts } from "@/queries/products";
import { useReservations } from "@/queries/reservations";
import { CommandDialog } from "./CommandDialog";
import { MAIN_LINKS } from "./links";
import { usePanelActions } from "./panelActions";
import { ReservationOption } from "./ReservationOption";

type PaletteCommand = {
  label: string;
  icon: LucideIcon;
  run: () => void;
};

export function CommandPalette({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState("");
  const reservations = useReservations();
  const registered = useClients();
  const products = useProducts();
  const productIndex = useProductIndex();
  const navigate = useNavigate();
  const signOut = useSignOut();
  const { open } = usePanelActions();
  const day = today();
  const clients = useMemo(
    () => clientProfiles(reservations, day, registered),
    [reservations, day, registered],
  );
  const results = useMemo(
    () =>
      quickSearch({ reservations, clients, products, productIndex }, query),
    [reservations, clients, products, productIndex, query],
  );

  const leaveTo = (action: () => Promise<void>) => {
    onClose();
    void action();
  };
  const needle = normalizeSearch(query);
  const matching = (commands: PaletteCommand[]) =>
    commands.filter(
      ({ label }) => !needle || containsSearch(normalizeSearch(label), needle),
    );
  const create = matching([
    {
      label: "Crear apartado",
      icon: Plus,
      run: () => leaveTo(() => navigate({ to: "/apartados/nuevo" })),
    },
    {
      label: "Registrar abono",
      icon: HandCoins,
      run: () => open({ kind: "collect" }),
    },
    {
      label: "Agregar producto",
      icon: PackagePlus,
      run: () => leaveTo(() => navigate({ to: "/productos/nuevo" })),
    },
    {
      label: "Agregar cliente",
      icon: UserPlus,
      run: () => open({ kind: "client" }),
    },
  ]);
  const places = matching([
    ...MAIN_LINKS.map(({ link, label, icon }) => ({
      label,
      icon,
      run: () => leaveTo(() => navigate(link)),
    })),
    {
      label: "Aparta Pro",
      icon: Gem,
      run: () => leaveTo(() => navigate({ to: "/pro" })),
    },
    {
      label: "Cuenta",
      icon: CircleUserRound,
      run: () => leaveTo(() => navigate({ to: "/cuenta" })),
    },
    { label: "Cerrar sesión", icon: LogOut, run: () => leaveTo(signOut) },
  ]);

  return (
    <CommandDialog
      title="Buscar"
      description="Encuentra un apartado, un cliente o un producto."
      placeholder="Nombre, producto, teléfono o folio"
      query={query}
      onQueryChange={setQuery}
      onClose={onClose}
    >
      <CommandEmpty>No encontramos resultados.</CommandEmpty>
      {results.reservations.length > 0 && (
        <CommandGroup heading="Apartados">
          {results.reservations.map((item) => (
            <ReservationOption
              key={item.id}
              reservation={item}
              product={productIndex.get(item.productId)}
              day={day}
              onSelect={() =>
                leaveTo(() =>
                  navigate({ to: "/apartados/$id", params: { id: item.id } }),
                )
              }
            />
          ))}
        </CommandGroup>
      )}
      {results.clients.length > 0 && (
        <CommandGroup heading="Clientes">
          {results.clients.map((client) => (
            <CommandItem
              key={client.key}
              value={`cliente-${client.key}`}
              onSelect={() =>
                leaveTo(() =>
                  navigate({
                    to: "/clientes/$key",
                    params: { key: client.key },
                  }),
                )
              }
            >
              <Avatar aria-hidden className="size-10">
                <AvatarFallback className="font-bold text-foreground">
                  {initials(client.name)}
                </AvatarFallback>
              </Avatar>
              <span className="min-w-0 grow truncate font-semibold">
                {client.name}
              </span>
              {client.owed > 0 && (
                <span className="shrink-0 text-muted-foreground tabular-nums">
                  Debe {money(client.owed)}
                </span>
              )}
            </CommandItem>
          ))}
        </CommandGroup>
      )}
      {results.products.length > 0 && (
        <CommandGroup heading="Productos">
          {results.products.map((product) => (
            <CommandItem
              key={product.id}
              value={`producto-${product.id}`}
              onSelect={() => open({ kind: "product", id: product.id })}
            >
              <ProductThumb src={product.image} className="size-10" />
              <span className="min-w-0 grow">
                <span className="block truncate font-semibold">
                  {product.name}
                </span>
                <span className="block text-sm text-muted-foreground">
                  {stockLabel(product.stock)}
                </span>
              </span>
              <span className="shrink-0 font-semibold tabular-nums">
                {money(product.price)}
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
      )}
      <PaletteGroup heading="Acciones" commands={create} />
      <PaletteGroup heading="Ir a" commands={places} />
    </CommandDialog>
  );
}

function PaletteGroup({
  heading,
  commands,
}: {
  heading: string;
  commands: PaletteCommand[];
}) {
  if (commands.length === 0) return null;
  return (
    <CommandGroup heading={heading}>
      {commands.map(({ label, icon: Icon, run }) => (
        <CommandItem key={label} value={`accion-${label}`} onSelect={run}>
          <Icon aria-hidden className="size-5 text-muted-foreground" />
          {label}
        </CommandItem>
      ))}
    </CommandGroup>
  );
}
