import { useLocalSearchParams } from "expo-router";
import { ReservationDetail } from "../src/features/reservations/ReservationDetail";
export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ReservationDetail reservationId={id} />;
}
