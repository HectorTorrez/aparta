import {
  annualSavingsPercent,
  BILLING_CYCLE_LABELS,
  BILLING_CYCLE_OPTIONS,
  effectiveMonthlyPrice,
  PRO_PRICING,
  type BillingCycle,
} from "@domain/plans";
import { money } from "@utils/format";
import { MoneyAmount, Segmented } from "@/components/ui";

const SAVINGS = annualSavingsPercent(
  PRO_PRICING.monthlyUsd,
  PRO_PRICING.annualUsd,
);

export function PlanPrice({
  cycle,
  onChange,
}: {
  cycle: BillingCycle;
  onChange: (cycle: BillingCycle) => void;
}) {
  return (
    <div className="grid gap-3">
      <Segmented
        label="Duración del plan"
        options={BILLING_CYCLE_OPTIONS}
        value={cycle}
        onChange={onChange}
        labels={BILLING_CYCLE_LABELS}
      />
      <p className="mt-1 flex items-baseline gap-2">
        <MoneyAmount
          value={effectiveMonthlyPrice(cycle)}
          className="text-4xl"
        />
        <span className="font-medium text-ink-soft">al mes</span>
      </p>
      <p className="text-[0.9375rem] text-ink-soft">
        {cycle === "annual"
          ? `Pagas ${money(PRO_PRICING.annualUsd)} por un año y ahorras ${SAVINGS}%.`
          : `Pagas ${money(PRO_PRICING.monthlyUsd)} por un mes.`}
      </p>
    </div>
  );
}
