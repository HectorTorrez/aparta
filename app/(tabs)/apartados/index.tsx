import { router, useLocalSearchParams } from "expo-router";
import { ReservationList } from "../../../src/features/reservations/ReservationList";

const openNew = () => router.push("/new");
const openDetail = (id: string) =>
  router.push({ pathname: "/detail", params: { id } });

export default function Reservations() {
  const { filter } = useLocalSearchParams<{ filter?: string }>();
  return (
    <ReservationList
      openNew={openNew}
      onSelect={openDetail}
      requestedFilter={filter}
    />
  );
}
