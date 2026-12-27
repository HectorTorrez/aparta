import { filterReservations, balance, isOverdue, RESERVATION_FILTERS, status } from "@domain/reservations";
import { describeWalletCard } from "@domain/walletCard";
import { createFileRoute, Link } from "@tanstack/react-router";
import { dateLabel, today } from "@utils/dates";
import { money } from "@utils/format";
import { Plus } from "lucide-react";
import { useMemo } from "react";
import { columnsFor, DataTable } from "@/components/DataTable";
import { SearchField } from "@/components/SearchField";
import { ButtonLink, cx, EmptyState, PageHeader, ProductThumb, ProgressBar, Segmented } from "@/components/ui";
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
          <p className={cx("truncate text-sm", row.overdue ? "text-bad" : "text-ink-soft")}>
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
        <span className="text-good">
          {row.status === "Entregado" ? "Entregado" : "Pagado"}
        </span>
      ),
  }),
]);

const COLUMN_CLASSES = {
  due: "hidden w-36 md:table-cell",
  progress: "hidden w-40 lg:table-cell",
  balance: "w-30 text-right tabular-nums sm:w-36",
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
          detail: view.productLine,
          image: product?.image,
          due: item.due,
          overdue: isOverdue(item, day),
          progress: view.progress,
          balance: balance(item),
          status: status(item),
        };
      }),
    [reservations, products, filtro, q, day],
  );

  return (
    <>
      <PageHeader title="Apartados">
        <ButtonLink to="/apartados/nuevo">
          <Plus size={18} aria-hidden /> Nuevo apartado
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
          title="Aún no tienes apartados"
          body="Crea uno para llevar los abonos y el saldo de tu cliente."
        >
          <ButtonLink to="/apartados/nuevo">Crear apartado</ButtonLink>
        </EmptyState>
      )}
    </>
  );
}
