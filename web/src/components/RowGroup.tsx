import { cn } from "cn";
import type { ComponentProps } from "react";
import { ItemGroup } from "@/components/ui/item";

export function RowGroup({
  className,
  ...props
}: ComponentProps<typeof ItemGroup>) {
  return (
    <ItemGroup
      className={cn(
        "gap-0 overflow-hidden rounded-xl bg-card ring-1 ring-foreground/8 *:border-0 *:border-b *:border-border *:last:border-b-0",
        className,
      )}
      {...props}
    />
  );
}
