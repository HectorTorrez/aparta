import { router } from "expo-router";
import { GroupedRow, GroupedSection } from "../../components/grouped";
import type { InventorySummary } from "../../domain/reports";
import { count, money } from "../../utils/format";
import { ReportSection } from "./ReportSection";

const openCatalog = () => router.navigate("/productos");
const openSoldOut = () =>
  router.navigate({
    pathname: "/productos",
    params: { disponibilidad: "Agotados" },
  });

export function InventorySection({
  inventory,
}: {
  inventory: InventorySummary;
}) {
  if (inventory.productCount === 0) return null;
  return (
    <ReportSection title="Productos">
      <GroupedSection>
        <GroupedRow
          label="Valor de tus productos"
          value={money(inventory.estimatedValue)}
          onPress={openCatalog}
        />
        {inventory.outOfStockCount > 0 && (
          <GroupedRow
            label="Agotados"
            value={count(inventory.outOfStockCount)}
            onPress={openSoldOut}
          />
        )}
        {inventory.lowStockCount > 0 && (
          <GroupedRow
            label="Por agotarse"
            value={count(inventory.lowStockCount)}
            onPress={openCatalog}
          />
        )}
      </GroupedSection>
    </ReportSection>
  );
}
