import { GroupedRow, GroupedSection } from "@/components/grouped";
import { subscriptionLabel } from "@/domain/subscription";
import { useBillingStatusQuery } from "@/queries/billingQueries";

export function SubscriptionSection() {
  const { data: status } = useBillingStatusQuery();
  if (!status) return null;

  return (
    <GroupedSection>
      <GroupedRow label="Suscripción" value={subscriptionLabel(status)} />
    </GroupedSection>
  );
}
