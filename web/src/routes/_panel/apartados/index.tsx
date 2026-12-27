import { cn } from "cn";
import {
  filterReservations,
  balance,
  RESERVATION_FILTERS,
} from "@domain/reservations";
import { describeWalletCard } from "@domain/walletCard";
import type { Reservation } from "@domain/types";
import { createFileRoute, Link } from "@tanstack/react-router";
import { dateLabel, today } from "@utils/dates";
import { money } from "@utils/format";
import { Plus } from "lucide-react";
import { useMemo } from "react";
import { columnsFor, DataTable } from "@/components/DataTable";
import { SearchField } from "@/components/SearchField";
import { ButtonLink } from "@/components/ButtonLink";
import { Segmented } from "@/components/Segmented";
import { EmptyState, PageHeader, ProductThumb } from "@/components/display";
import { ReservationActions } from "@/features/reservations/ReservationActions";
import { reservationSearch } from "@/lib/search";
import { useProductIndex } from "@/queries/products";
import { useReservations } from "@/queries/reservations";

export const Route = createFileRoute("/_panel/apartados/")({
  validateSearch: reservationSearch,
  head: () => ({ meta: [{ title: "Apartados" }] }),
  component: Reservations,
});

type Row = {
  id: string;
  client: string;
  detail: string;
  image?: string;
  due: string;
  overdue: boolean;
  balance: number;
  delivered: boolean;
  reservation: Reservation;
};

const column = columnsFor<Row>();

const columns = column.columns([
  column.accessor("client", {
    header: "Cliente",
    sortFn: "text",
    cell: ({ row: { original: row } }) => (
      <div className="flex min-w-0 items-center gap-3">
        <ProductThumb src={row.image} />
        <div className="min-w-0">
          <Link
            to="/apartados/$id"
            params={{ id: row.id }}
            className="block truncate font-semibold after:absolute after:inset-0"
          >
            {row.client}
          </Link>
          <p
            className={cn(
              "truncate text-sm",
              row.overdue ? "text-destructive" : "text-muted-foreground",
            )}
          >
            {row.detail}
          </p>
        </div>
      </div>
    ),
  }),
  column.accessor("due", {
    header: "Entrega",
    sortFn: "basic",
    cell: ({ getValue }) => {
      const due = getValue();
      return due ? dateLabel(due) : "Por coordinar";
    },
  }),
  column.accessor("balance", {
    header: "Saldo",
    sortFn: "basic",
    cell: ({ row: { original: row } }) =>
      row.balance > 0 ? (
        <span className="font-semibold">{money(row.balance)}</span>
      ) : (
        <span
          className={cn(
            "font-medium",
            row.delivered ? "text-muted-foreground" : "text-success",
          )}
        >
          {row.delivered ? "Entregado" : "Pagado"}
        </span>
      ),
  }),
  column.display({
    id: "actions",
    header: "Acciones",
    cell: ({ row: { original: row } }) => (
      <ReservationActions reservation={row.reservation} compact />
    ),
  }),
]);

const COLUMN_CLASSES = {
  due: "hidden w-32 md:table-cell",
  balance: "w-28 text-right tabular-nums sm:w-32",
  actions: "w-13 pl-0 md:w-44",
};

function Reservations() {
  const reservations = useReservations();
  const products = useProductIndex();
  const { q = "", filtro = "Todos" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const day = today();

  const rows = useMemo(
    () =>
      filterReservations(reservations, products, filtro, q).map((item): Row => {
        const product = products.get(item.productId);
        const view = describeWalletCard(item, product, day);
        return {
          id: item.id,
          client: item.client,
          detail: view.overdue
            ? `Venció el ${dateLabel(item.due)}`
            : view.productName,
          image: product?.image,
          due: item.due,
          overdue: view.overdue,
          balance: balance(item),
          delivered: Boolean(item.delivered),
          reservation: item,
        };
      }),
    [reservations, products, filtro, q, day],
  );

  return (
    <>
      <PageHeader title="Apartados">
        <ButtonLink to="/apartados/nuevo">
          <Plus aria-hidden /> Crear apartado
        </ButtonLink>
      </PageHeader>
      {reservations.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-3">
          <SearchField
            label="Buscar cliente, producto o folio"
            value={q}
            onSearch={(next) =>
              void navigate({
                search: (previous) => ({ ...previous, q: next }),
                replace: true,
              })
            }
          />
          <Segmented
            label="Estado"
            options={RESERVATION_FILTERS}
            value={filtro}
            onChange={(next) =>
              void navigate({
                search: (previous) => ({
                  ...previous,
                  filtro: next === "Todos" ? undefined : next,
                }),
                replace: true,
              })
            }
          />
        </div>
      )}
      {rows.length > 0 ? (
        <DataTable
          label="Apartados"
          rows={rows}
          columns={columns}
          columnClasses={COLUMN_CLASSES}
        />
      ) : reservations.length > 0 ? (
        <EmptyState
          title="No hay apartados que coincidan"
          body="Prueba con otra búsqueda u otro estado."
        />
      ) : (
        <EmptyState
          title="Aún no tienes apartados"
          body="Crea uno para llevar los abonos y el saldo de tu cliente."
        >
          <ButtonLink to="/apartados/nuevo">Crear apartado</ButtonLink>
        </EmptyState>
      )}
    </>
  );
}
