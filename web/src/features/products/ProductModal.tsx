import { STOCK_MAX } from "@domain/limits";
import { productImages } from "@domain/products";
import type { Product } from "@domain/types";
import { count, money } from "@utils/format";
import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { Modal } from "@/components/Modal";
import { ButtonLink } from "@/components/ButtonLink";
import { ProductThumb } from "@/components/display";
import { Button } from "@/components/ui/button";
import { notify } from "@/lib/toast";
import { useDeleteProduct, useUpdateStock } from "@/queries/products";

export function ProductModal({
  product,
  onClose,
}: {
  product: Product;
  onClose: () => void;
}) {
  const updateStock = useUpdateStock();
  const remove = useDeleteProduct();
  const [confirming, setConfirming] = useState(false);
  const changeStock = (delta: number) =>
    updateStock.mutate({ id: product.id, stock: product.stock + delta });
  const deleteProduct = async () => {
    try {
      await remove.mutateAsync(product.id);
    } catch {
      return;
    }
    notify("Producto eliminado.");
  };
  if (confirming)
    return (
      <Modal
        title="¿Eliminar producto?"
        description={`"${product.name}" se quitará de tus productos. Los apartados ya creados se conservarán.`}
        onClose={onClose}
      >
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirming(false)}>
            Volver
          </Button>
          <Button
            variant="destructive"
            disabled={remove.isPending}
            onClick={() => void deleteProduct()}
          >
            Eliminar producto
          </Button>
        </div>
      </Modal>
    );
  return (
    <Modal title={product.name} onClose={onClose}>
      <div className="mb-5 flex gap-2 overflow-x-auto">
        {productImages(product).map((image) => (
          <ProductThumb
            key={image}
            src={image}
            width={320}
            className="size-36 rounded-xl"
          />
        ))}
      </div>
      <p className="text-3xl font-bold tracking-tight tabular-nums">
        {money(product.price)}
      </p>
      <p className="text-muted-foreground">{product.category}</p>
      <div className="my-5 flex items-center justify-between gap-4 border-y border-border py-3">
        <span className="font-medium">Disponibles</span>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            aria-label="Quitar uno"
            disabled={product.stock <= 0}
            onClick={() => changeStock(-1)}
            size="icon"
          >
            <Minus />
          </Button>
          <output className="min-w-12 text-center text-lg font-bold tabular-nums">
            {count(product.stock)}
          </output>
          <Button
            variant="secondary"
            aria-label="Agregar uno"
            disabled={product.stock >= STOCK_MAX}
            onClick={() => changeStock(1)}
            size="icon"
          >
            <Plus />
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap justify-between gap-2">
        {product.stock > 0 && (
          <ButtonLink
            to="/apartados/nuevo"
            search={{ producto: product.id }}
          >
            Crear apartado
          </ButtonLink>
        )}
        <Button variant="destructive" onClick={() => setConfirming(true)}>
          Eliminar producto
        </Button>
      </div>
    </Modal>
  );
}
