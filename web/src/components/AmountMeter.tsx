import { cn } from "cn";
import type { AmountCheck } from "@domain/amountLimit";

export function AmountMeter({ check }: { check: AmountCheck }) {
  const over = check.status === "over";
  return (
    <div
      aria-hidden
      className={cn(
        "h-2 overflow-hidden rounded-full transition-colors duration-200 motion-reduce:transition-none",
        over ? "bg-destructive" : "bg-muted",
      )}
    >
      <div
        className={cn(
          "h-full transition-[width,background-color] duration-200 ease-out motion-reduce:transition-none",
          check.status === "exact" ? "bg-success" : "bg-primary",
          over && "border-r-2 border-card",
        )}
        style={{ width: `${check.coveredShare * 100}%` }}
      />
    </div>
  );
}
