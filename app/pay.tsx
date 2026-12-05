import { useLocalSearchParams } from "expo-router";
import { PaymentSheet } from "../src/features/reservations/PaymentSheet";
export default function Pay() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PaymentSheet reservationId={id} />;
}
