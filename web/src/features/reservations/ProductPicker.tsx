import { availableProducts, filterProducts, stockLabel } from "@domain/products";
import type { Product } from "@domain/types";
import { useVirtualizer } from "@tanstack/react-virtual";
import { money } from "@utils/format";
import { useDeferredValue, useMemo, useState } from "react";
import { Modal } from "@/components/Modal";
import { ProductThumb } from "@/components/ui";

const ROW_HEIGHT = 68;

export function ProductPicker({
  products,
  onPick,
  onClose,
}: {
  products: readonly Product[];
  onPick: (product: Product) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const needle = useDeferredValue(query);
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null);
  const matches = useMemo(
    () => filterProducts(availableProducts(products), needle),
    [products, needle],
  );
  const virtualizer = useVirtualizer({
    count: matches.length,
    getScrollElement: () => scroller,
    estimateSize: () => ROW_HEIGHT,
    getItemKey: (index) => matches[index].id,
    overscan: 6,
  });
  return (
    <Modal title="Elige un producto" onClose={onClose}>
      <input
        type="search"
        aria-label="Buscar producto o categoría"
        placeholder="Buscar producto o categoría"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="mb-3 h-11 w-full rounded-xl border border-control bg-surface px-3.5 text-base placeholder:text-ink-muted"
      />
      {matches.length === 0 && (
        <p className="py-8 text-center text-ink-soft">
          No hay productos disponibles con ese nombre.
        </p>
      )}
      <div ref={setScroller} className="max-h-96 overflow-y-auto">
        <ul className="relative" style={{ height: virtualizer.getTotalSize() }}>
          {virtualizer.getVirtualItems().map((item) => {
            const product = matches[item.index];
            return (
              <li
                key={item.key}
                className="absolute inset-x-0 top-0"
                style={{
                  height: ROW_HEIGHT,
                  transform: `translateY(${item.start}px)`,
                }}
              >
                <button
                  type="button"
                  onClick={() => onPick(product)}
                  className="flex h-full w-full items-center gap-3 rounded-xl px-2 text-left hover:bg-wash"
                >
                  <ProductThumb src={product.image} />
                  <span className="min-w-0 grow">
                    <span className="block truncate font-semibold">
                      {product.name}
                    </span>
                    <span className="text-sm text-ink-soft">
                      {stockLabel(product.stock)}
                    </span>
                  </span>
                  <span className="font-semibold tabular-nums">
                    {money(product.price)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </Modal>
  );
}
