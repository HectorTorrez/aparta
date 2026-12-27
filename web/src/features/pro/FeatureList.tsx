import type { PlanFeature } from "@domain/plans";
import { Check } from "lucide-react";

export function FeatureList({
  features,
}: {
  features: readonly PlanFeature[];
}) {
  return (
    <ul className="grid gap-4">
      {features.map((feature) => (
        <li key={feature.id} className="flex gap-3">
          <Check size={20} aria-hidden className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">{feature.title}</p>
            <p className="text-sm text-muted-foreground">{feature.description}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
