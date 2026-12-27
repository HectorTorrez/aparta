import { router } from "expo-router";
import { FormScreen } from "../src/components/native/FormScreen";
import { BrandScreen } from "../src/features/brand/BrandScreen";

const closeBrand = () =>
  router.canGoBack() ? router.back() : router.replace("/profile");

export default function Brand() {
  return (
    <FormScreen>
      <BrandScreen onComplete={closeBrand} />
    </FormScreen>
  );
}
