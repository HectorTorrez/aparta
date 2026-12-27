import { cn } from "cn";
import {
  clientProfiles,
  clientStatusLine,
  filterProfiles,
} from "@domain/clients";
import { createFileRoute, Link } from "@tanstack/react-router";
import { today } from "@utils/dates";
import { initials, money } from "@utils/format";
import { formatStoredPhone } from "@utils/phone";
import { ChevronRight, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { columnsFor, DataTable } from "@/components/DataTable";
import { SearchField } from "@/components/SearchField";
import { EmptyState, PageHeader } from "@/components/display";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ClientModal } from "@/features/clients/ClientModal";
import { clientSearch } from "@/lib/search";
import { useClients } from "@/queries/clients";
import { useReservations } from "@/queries/reservations";

export const Route = createFileRoute("/_panel/clientes/")({
  validateSearch: clientSearch,
  head: () => ({ meta: [{ title: "Clientes" }] }),
  component: Clients,
});

type Row = {
  id: string;
  name: string;
  phone: string;
  status: string;
  overdue: boolean;
  owed: number;
};

const column = columnsFor<Row>();

const columns = column.columns([
  column.accessor("name", {
    header: "Cliente",
    sortFn: "text",
    cell: ({ row: { original: row } }) => (
      <div className="flex min-w-0 items-center gap-3">
        <Avatar aria-hidden size="lg">
          <AvatarFallback className="font-bold text-foreground">
            {initials(row.name)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <Link
            to="/clientes/$key"
            params={{ key: row.id }}
            className="block truncate font-semibold after:absolute after:inset-0"
          >
            {row.name}
          </Link>
          <p
            className={cn(
              "truncate text-sm",
              row.overdue ? "text-destructive" : "text-muted-foreground",
            )}
          >
            {row.status}
          </p>
        </div>
      </div>
    ),
  }),
  column.accessor("phone", {
    header: "WhatsApp",
    enableSorting: true,
    sortFn: "basic",
    cell: ({ getValue }) => formatStoredPhone(getValue()) || "Sin número",
  }),
  column.accessor("owed", {
    header: "Saldo",
    sortFn: "basic",
    cell: ({ getValue }) => (
      <span className="inline-flex items-center gap-2">
        {getValue() > 0 ? (
          <span className="font-semibold">{money(getValue())}</span>
        ) : (
          <span className="text-muted-foreground">Al corriente</span>
        )}
        <ChevronRight size={16} aria-hidden className="text-muted-foreground" />
      </span>
    ),
  }),
]);

const COLUMN_CLASSES = {
  phone: "hidden w-48 tabular-nums md:table-cell",
  owed: "w-32 text-right tabular-nums sm:w-36",
};

function Clients() {
  const clients = useClients();
  const reservations = useReservations();
  const { q = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [adding, setAdding] = useState(false);
  const day = today();
  const profiles = useMemo(
    () => clientProfiles(reservations, day, clients),
    [reservations, day, clients],
  );
  const rows = useMemo(
    () =>
      filterProfiles(profiles, q).map((profile): Row => {
        const line = clientStatusLine(profile);
        return {
          id: profile.key,
          name: profile.name,
          phone: profile.phone,
          status: line.text,
          overdue: line.overdue,
          owed: profile.owed,
        };
      }),
    [profiles, q],
  );
  return (
    <>
      <PageHeader title="Clientes">
        <Button onClick={() => setAdding(true)}>
          <Plus aria-hidden /> Agregar cliente
        </Button>
      </PageHeader>
      {profiles.length > 0 && (
        <div className="mb-4 flex">
          <SearchField
            label="Buscar por nombre o teléfono"
            value={q}
            onSearch={(next) =>
              void navigate({ search: { q: next }, replace: true })
            }
          />
        </div>
      )}
      {rows.length > 0 ? (
        <DataTable
          label="Clientes"
          rows={rows}
          columns={columns}
          columnClasses={COLUMN_CLASSES}
        />
      ) : profiles.length > 0 ? (
        <EmptyState
          title="No hay clientes que coincidan"
          body="Prueba con otro nombre o teléfono."
        />
      ) : (
        <EmptyState
          title="Aún no tienes clientes"
          body="Se agregan solos al crear un apartado, o puedes agregarlos aquí."
        >
          <Button onClick={() => setAdding(true)}>Agregar cliente</Button>
        </EmptyState>
      )}
      {adding && (
        <ClientModal
          onClose={() => setAdding(false)}
          onSaved={() => setAdding(false)}
        />
      )}
    </>
  );
}
