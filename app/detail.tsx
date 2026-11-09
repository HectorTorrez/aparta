import { useLocalSearchParams } from "expo-router";
import { FormScreen } from "../src/components/native/FormScreen";
import { ReservationDetail } from "../src/features/reservations/ReservationDetail";
export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <FormScreen>
      <ReservationDetail reservationId={id} />
    </FormScreen>
  );
}
