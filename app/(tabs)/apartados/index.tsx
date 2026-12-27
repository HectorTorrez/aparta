import { router, useLocalSearchParams } from "expo-router";
import {
  isReservationFilter,
  type ReservationFilter,
} from "../../../src/domain/reservations";
import { ReservationList } from "../../../src/features/reservations/ReservationList";

const openNew = () => router.push("/new");
const showFilter = (filter: ReservationFilter) => router.setParams({ filter });
const openDetail = (id: string) =>
  router.push({ pathname: "/detail", params: { id } });

export default function Reservations() {
  const { filter } = useLocalSearchParams<{ filter?: string }>();
  return (
    <ReservationList
      openNew={openNew}
      onSelect={openDetail}
      filter={isReservationFilter(filter) ? filter : "En curso"}
      onFilterChange={showFilter}
    />
  );
}
