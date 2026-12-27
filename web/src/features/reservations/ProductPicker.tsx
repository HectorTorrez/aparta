import { availableProducts, filterProducts, stockLabel } from "@domain/products";
import type { Product } from "@domain/types";
import { useVirtualizer } from "@tanstack/react-virtual";
import { money } from "@utils/format";
import { useDeferredValue, useMemo, useState } from "react";
import { Modal } from "@/components/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProductThumb } from "@/components/display";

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
      <Input
        type="search"
        aria-label="Buscar producto o categoría"
        placeholder="Buscar producto o categoría"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="mb-3"
      />
      {matches.length === 0 && (
        <p className="py-8 text-center text-muted-foreground">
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
                <Button
                  variant="ghost"
                  onClick={() => onPick(product)}
                  className="size-full justify-start gap-3 px-2 text-left text-base"
                >
                  <ProductThumb src={product.image} />
                  <span className="min-w-0 grow">
                    <span className="block truncate font-semibold">
                      {product.name}
                    </span>
                    <span className="text-sm font-normal text-muted-foreground">
                      {stockLabel(product.stock)}
                    </span>
                  </span>
                  <span className="font-semibold tabular-nums">
                    {money(product.price)}
                  </span>
                </Button>
              </li>
            );
          })}
        </ul>
      </div>
    </Modal>
  );
}
