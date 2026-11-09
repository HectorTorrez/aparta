import { router, useLocalSearchParams } from "expo-router";
import { FormScreen } from "../src/components/native/FormScreen";
import { NewReservationForm } from "../src/features/reservations/NewReservationForm";
export default function NewReservation() {
  const { productId } = useLocalSearchParams<{ productId?: string }>();
  return (
    <FormScreen>
      <NewReservationForm
        initialProductId={productId}
        onComplete={() =>
          router.dismissTo({
            pathname: "/apartados",
            params: { refresh: String(Date.now()) },
          })
        }
      />
    </FormScreen>
  );
}
