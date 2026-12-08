import { router } from "expo-router";
import { FormScreen } from "../src/components/native/FormScreen";
import { ProductForm } from "../src/features/products/ProductForm";

const closeProduct = () =>
  router.canGoBack() ? router.back() : router.replace("/productos");

export default function Product() {
  return (
    <FormScreen>
      <ProductForm onComplete={closeProduct} />
    </FormScreen>
  );
}
