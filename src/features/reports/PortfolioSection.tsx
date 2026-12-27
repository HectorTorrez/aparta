import { router } from "expo-router";
import { GroupedRow, GroupedSection } from "../../components/grouped";
import type { PortfolioHealth } from "../../domain/reports";
import type { ReservationFilter } from "../../domain/reservations";
import { count, money } from "../../utils/format";
import { ReportSection } from "./ReportSection";

const openFilteredReservations = (filter: ReservationFilter) =>
  router.navigate({ pathname: "/apartados", params: { filter } });

const openActive = () => openFilteredReservations("En curso");
const openPaid = () => openFilteredReservations("Pagados");

export function PortfolioSection({
  portfolio,
}: {
  portfolio: PortfolioHealth;
}) {
  const hasPending = portfolio.totalPending > 0;
  const hasOverdue = portfolio.overdueCount > 0;
  const hasReady = portfolio.readyCount > 0;
  if (!hasPending && !hasReady) return null;

  return (
    <ReportSection title="Pendiente hoy">
      <GroupedSection>
        {hasPending && (
          <GroupedRow
            label="Por cobrar"
            value={money(portfolio.totalPending)}
            onPress={openActive}
          />
        )}
        {hasOverdue && (
          <GroupedRow
            label="Vencido"
            value={money(portfolio.overduePending)}
            danger
            onPress={openActive}
          />
        )}
        {hasReady && (
          <GroupedRow
            label="Para entregar"
            value={count(portfolio.readyCount)}
            onPress={openPaid}
          />
        )}
      </GroupedSection>
    </ReportSection>
  );
}
