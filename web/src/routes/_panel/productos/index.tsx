import { cn } from "cn";
import {
  ALL_CATEGORIES,
  AVAILABILITY_FILTERS,
  filterByAvailability,
  filterProducts,
  productCategories,
  stockLabel,
} from "@domain/products";
import type { Product } from "@domain/types";
import { createFileRoute } from "@tanstack/react-router";
import { count, money } from "@utils/format";
import { ChevronRight, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { columnsFor, DataTable } from "@/components/DataTable";
import { SearchField } from "@/components/SearchField";
import { ButtonLink } from "@/components/ButtonLink";
import { Segmented } from "@/components/Segmented";
import { EmptyState, PageHeader, ProductThumb } from "@/components/display";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ProductModal } from "@/features/products/ProductModal";
import { productSearch, type ProductSearch } from "@/lib/search";
import { useProducts } from "@/queries/products";

export const Route = createFileRoute("/_panel/productos/")({
  validateSearch: productSearch,
  head: () => ({ meta: [{ title: "Productos" }] }),
  component: Products,
});

const column = columnsFor<Product>();

const COLUMN_CLASSES = {
  category: "hidden w-44 md:table-cell",
  stock: "hidden w-40 sm:table-cell",
  price: "w-28 text-right font-semibold tabular-nums sm:w-32",
};

function Products() {
  const products = useProducts();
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
                <Button
                  variant="link"
                  onClick={() => setManagingId(product.id)}
                  className="block h-auto max-w-full truncate p-0 text-left text-[0.9375rem] after:absolute after:inset-0"
                >
                  {product.name}
                </Button>
                <p
                  className={cn(
                    "text-sm sm:hidden",
                    product.stock > 0
                      ? "text-muted-foreground"
                      : "text-destructive",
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
          header: "Disponibles",
          sortFn: "basic",
          cell: ({ getValue }) => (
            <span className={cn(getValue() <= 0 && "text-destructive")}>
              {getValue() > 0 ? count(getValue()) : "Agotado"}
            </span>
          ),
        }),
        column.accessor("price", {
          header: "Precio",
          sortFn: "basic",
          cell: ({ getValue }) => (
            <span className="inline-flex items-center gap-2">
              {money(getValue())}
              <ChevronRight
                size={16}
                aria-hidden
                className="text-muted-foreground"
              />
            </span>
          ),
        }),
      ]),
    [],
  );

  return (
    <>
      <PageHeader title="Productos">
        <ButtonLink to="/productos/nuevo">
          <Plus aria-hidden /> Agregar producto
        </ButtonLink>
      </PageHeader>
      {products.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-3">
          <SearchField
            label="Buscar producto o categoría"
            value={q}
            onSearch={(next) => update({ q: next })}
          />
          <Select
            value={categoria}
            onValueChange={(next) => {
              if (!next) return;
              update({ categoria: next === ALL_CATEGORIES ? undefined : next });
            }}
          >
            <SelectTrigger aria-label="Categoría" className="max-w-full">
              <SelectValue>{categoria}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {[ALL_CATEGORIES, ...categories].map((category) => (
                <SelectItem key={category} value={category}>
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Segmented
            label="Disponibilidad"
            options={AVAILABILITY_FILTERS}
            value={disponibilidad}
            onChange={(next) =>
              update({ disponibilidad: next === "Todos" ? undefined : next })
            }
          />
        </div>
      )}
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
          title="Aún no tienes productos"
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
