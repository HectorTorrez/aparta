import { STOCK_MAX } from "@domain/limits";
import { productImages } from "@domain/products";
import type { Product } from "@domain/types";
import { count, money } from "@utils/format";
import { Minus, Plus } from "lucide-react";
import { ConfirmButton } from "@/components/ConfirmButton";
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
  const changeStock = (delta: number) =>
    updateStock.mutate({ id: product.id, stock: product.stock + delta });
  const deleteProduct = async () => {
    await remove.mutateAsync(product.id);
    notify("Producto eliminado del catálogo.");
  };
  return (
    <Modal title={product.name} onClose={onClose}>
      <div className="mb-5 flex gap-2 overflow-x-auto">
        {productImages(product).map((image) => (
          <ProductThumb key={image} src={image} className="size-36 rounded-xl" />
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
            Apartar este producto
          </ButtonLink>
        )}
        <ConfirmButton
          label="Eliminar"
          title="¿Eliminar producto?"
          body={`"${product.name}" se quitará de tu catálogo. Los apartados ya creados se conservarán.`}
          confirmLabel="Eliminar producto"
          onConfirm={deleteProduct}
        />
      </div>
    </Modal>
  );
}
