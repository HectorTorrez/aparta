import { ALL_CATEGORIES, AVAILABILITY_FILTERS, filterByAvailability, filterProducts, productCategories, stockLabel } from "@domain/products";
import type { Product } from "@domain/types";
import { createFileRoute } from "@tanstack/react-router";
import { money } from "@utils/format";
import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { columnsFor, DataTable } from "@/components/DataTable";
import { SearchField } from "@/components/SearchField";
import { ButtonLink, cx, EmptyState, PageHeader, ProductThumb, Segmented } from "@/components/ui";
import { ProductModal } from "@/features/products/ProductModal";
import { productSearch, type ProductSearch } from "@/lib/search";
import { useStoreData } from "@/queries/store";

export const Route = createFileRoute("/_panel/productos/")({
  validateSearch: productSearch,
  head: () => ({ meta: [{ title: "Productos · Aparta" }] }),
  component: Products,
});

const column = columnsFor<Product>();

const COLUMN_CLASSES = {
  category: "hidden w-44 md:table-cell",
  stock: "hidden w-40 sm:table-cell",
  price: "w-28 text-right font-semibold tabular-nums sm:w-32",
};

function Products() {
  const { products } = useStoreData();
  const {
    q = "",
    categoria = ALL_CATEGORIES,
    disponibilidad = "Todos",
  } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [managingId, setManagingId] = useState<string>();
  const managing = products.find((product) => product.id === managingId);
  const categories = useMemo(() => productCategories(products), [products]);
  const rows = useMemo(
    () =>
      filterByAvailability(
        filterProducts(products, q, categoria),
        disponibilidad,
      ),
    [products, q, categoria, disponibilidad],
  );
  const update = (change: ProductSearch) =>
    void navigate({
      search: (previous) => ({ ...previous, ...change }),
      replace: true,
    });

  const columns = useMemo(
    () =>
      column.columns([
        column.accessor("name", {
          header: "Producto",
          sortFn: "text",
          cell: ({ row: { original: product } }) => (
            <div className="flex min-w-0 items-center gap-3">
              <ProductThumb src={product.image} />
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => setManagingId(product.id)}
                  className="block max-w-full truncate text-left font-semibold after:absolute after:inset-0"
                >
                  {product.name}
                </button>
                <p
                  className={cx(
                    "text-sm sm:hidden",
                    product.stock > 0 ? "text-ink-soft" : "text-bad",
                  )}
                >
                  {stockLabel(product.stock)}
                </p>
              </div>
            </div>
          ),
        }),
        column.accessor("category", { header: "Categoría", sortFn: "text" }),
        column.accessor("stock", {
          header: "Cantidad",
          sortFn: "basic",
          cell: ({ getValue }) => (
            <span className={cx(getValue() <= 0 && "text-bad")}>
              {stockLabel(getValue())}
            </span>
          ),
        }),
        column.accessor("price", {
          header: "Precio",
          sortFn: "basic",
          cell: ({ getValue }) => money(getValue()),
        }),
      ]),
    [],
  );

  return (
    <>
      <PageHeader title="Productos">
        <ButtonLink to="/productos/nuevo">
          <Plus size={18} aria-hidden /> Agregar producto
        </ButtonLink>
      </PageHeader>
      <div className="mb-4 flex flex-wrap gap-3">
        <SearchField
          label="Buscar producto o categoría"
          value={q}
          onSearch={(next) => update({ q: next })}
        />
        <select
          aria-label="Categoría"
          value={categoria}
          onChange={(event) =>
            update({
              categoria:
                event.target.value === ALL_CATEGORIES
                  ? undefined
                  : event.target.value,
            })
          }
          className="h-11 max-w-full rounded-xl border border-control bg-surface px-3 text-base"
        >
          {[ALL_CATEGORIES, ...categories].map((category) => (
            <option key={category}>{category}</option>
          ))}
        </select>
        <Segmented
          label="Disponibilidad"
          options={AVAILABILITY_FILTERS}
          value={disponibilidad}
          onChange={(next) =>
            update({ disponibilidad: next === "Todos" ? undefined : next })
          }
        />
      </div>
      {rows.length > 0 ? (
        <DataTable
          label="Productos"
          rows={rows}
          columns={columns}
          columnClasses={COLUMN_CLASSES}
        />
      ) : products.length > 0 ? (
        <EmptyState
          title="No hay productos que coincidan"
          body="Prueba con otra búsqueda u otro filtro."
        />
      ) : (
        <EmptyState
          title="Tu catálogo está vacío"
          body="Agrega lo que vendes para poder apartarlo."
        >
          <ButtonLink to="/productos/nuevo">Agregar producto</ButtonLink>
        </EmptyState>
      )}
      {managing && (
        <ProductModal
          product={managing}
          onClose={() => setManagingId(undefined)}
        />
      )}
    </>
  );
}
