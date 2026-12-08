import { router, useLocalSearchParams } from "expo-router";
import { FormScreen } from "../src/components/native/FormScreen";
import { NewReservationForm } from "../src/features/reservations/NewReservationForm";

const finishNewReservation = () => router.dismissTo("/apartados");

export default function NewReservation() {
  const { productId, client, phone } = useLocalSearchParams<{
    productId?: string;
    client?: string;
    phone?: string;
  }>();
  return (
    <FormScreen>
      <NewReservationForm
        initialProductId={productId}
        initialClient={client}
        initialPhone={phone}
        onComplete={finishNewReservation}
      />
    </FormScreen>
  );
}
