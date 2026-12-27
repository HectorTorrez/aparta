import { cn } from "cn";
import { filterReservations, balance, countByFilter, isOverdue, RESERVATION_FILTERS, status, type ReservationFilter } from "@domain/reservations";
import { describeWalletCard } from "@domain/walletCard";
import type { Reservation } from "@domain/types";
import { createFileRoute, Link } from "@tanstack/react-router";
import { dateLabel, today } from "@utils/dates";
import { count, money } from "@utils/format";
import { Plus, ReceiptText } from "lucide-react";
import { useMemo } from "react";
import { columnsFor, DataTable } from "@/components/DataTable";
import { SearchField } from "@/components/SearchField";
import { ButtonLink } from "@/components/ButtonLink";
import { Segmented } from "@/components/Segmented";
import { EmptyState, PageHeader, ProductThumb, ProgressBar } from "@/components/display";
import { Badge } from "@/components/ui/badge";
import { ReservationActions } from "@/features/reservations/ReservationActions";
import { reservationSearch } from "@/lib/search";
import { useProductIndex } from "@/queries/products";
import { useReservations } from "@/queries/reservations";

export const Route = createFileRoute("/_panel/apartados/")({
  validateSearch: reservationSearch,
  head: () => ({ meta: [{ title: "Apartados · Aparta" }] }),
  component: Reservations,
});

type Row = {
  id: string;
  client: string;
  detail: string;
  image?: string;
  due: string;
  overdue: boolean;
  progress: number;
  balance: number;
  status: string;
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
          <p className={cn("truncate text-sm", row.overdue ? "text-destructive" : "text-muted-foreground")}>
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
  column.accessor("progress", {
    header: "Avance",
    sortFn: "basic",
    cell: ({ getValue }) => <ProgressBar ratio={getValue()} />,
  }),
  column.accessor("balance", {
    header: "Saldo",
    sortFn: "basic",
    cell: ({ row: { original: row } }) =>
      row.balance > 0 ? (
        <span className="font-semibold">{money(row.balance)}</span>
      ) : (
        <Badge
          variant="secondary"
          className={cn(
            row.status !== "Entregado" && "bg-success/12 text-success",
          )}
        >
          {row.status === "Entregado" ? "Entregado" : "Pagado"}
        </Badge>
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
  progress: "hidden w-36 xl:table-cell",
  balance: "w-28 text-right tabular-nums sm:w-32",
  actions: "w-13 pl-0 md:w-44",
};

function Reservations() {
  const reservations = useReservations();
  const products = useProductIndex();
  const { q = "", filtro = "Todos" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const day = today();

  const filterLabels = useMemo(() => {
    const counts = countByFilter(reservations);
    return Object.fromEntries(
      RESERVATION_FILTERS.map((filter) => [
        filter,
        counts[filter] > 0 ? `${filter} ${count(counts[filter])}` : filter,
      ]),
    ) as Record<ReservationFilter, string>;
  }, [reservations]);

  const rows = useMemo(
    () =>
      filterReservations(reservations, products, filtro, q).map((item): Row => {
        const product = products.get(item.productId);
        const view = describeWalletCard(item, product, day);
        return {
          id: item.id,
          client: item.client,
          detail: view.productLine,
          image: product?.image,
          due: item.due,
          overdue: isOverdue(item, day),
          progress: view.progress,
          balance: balance(item),
          status: status(item),
          reservation: item,
        };
      }),
    [reservations, products, filtro, q, day],
  );

  return (
    <>
      <PageHeader title="Apartados">
        <ButtonLink to="/apartados/nuevo">
          <Plus aria-hidden /> Nuevo apartado
        </ButtonLink>
      </PageHeader>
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
          labels={filterLabels}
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
          icon={ReceiptText}
          title="Aún no tienes apartados"
          body="Crea uno para llevar los abonos y el saldo de tu cliente."
        >
          <ButtonLink to="/apartados/nuevo">Crear apartado</ButtonLink>
        </EmptyState>
      )}
    </>
  );
}
