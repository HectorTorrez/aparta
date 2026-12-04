import { router } from "expo-router";
import { ProductCatalog } from "../../../src/features/products/ProductCatalog";

const openReservation = (productId: string) =>
  router.push({ pathname: "/new", params: { productId } });
const openProductForm = () => router.push("/product");

export default function Products() {
  return (
    <ProductCatalog
      openNew={openReservation}
      openProductForm={openProductForm}
    />
  );
}
