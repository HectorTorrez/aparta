import { router, useLocalSearchParams } from "expo-router";
import { ReservationList } from "../../../src/features/reservations/ReservationList";
export default function Reservations() {
  const { refresh } = useLocalSearchParams<{ refresh?: string }>();
  return (
    <ReservationList
      key={refresh}
      openNew={() => router.push("/new")}
      onSelect={(id) => router.push({ pathname: "/detail", params: { id } })}
    />
  );
}
