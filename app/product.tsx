import { router } from "expo-router";
import { FormScreen } from "../src/components/native/FormScreen";
import { ProductForm } from "../src/features/products/ProductForm";
export default function Product() {
  return (
    <FormScreen>
      <ProductForm onComplete={() => router.back()} />
    </FormScreen>
  );
}
