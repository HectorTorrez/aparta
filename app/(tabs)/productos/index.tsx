import { router, useLocalSearchParams } from "expo-router";
import {
  isAvailabilityFilter,
  type AvailabilityFilter,
} from "../../../src/domain/products";
import { ProductCatalog } from "../../../src/features/products/ProductCatalog";

const openReservation = (productId: string) =>
  router.push({ pathname: "/new", params: { productId } });
const showAvailability = (disponibilidad: AvailabilityFilter) =>
  router.setParams({ disponibilidad });
const openProductForm = () => router.push("/product");

export default function Products() {
  const { disponibilidad } = useLocalSearchParams<{ disponibilidad?: string }>();
  return (
    <ProductCatalog
      availability={
        isAvailabilityFilter(disponibilidad) ? disponibilidad : "Todos"
      }
      onAvailabilityChange={showAvailability}
      openNew={openReservation}
      openProductForm={openProductForm}
    />
  );
}
