import { cn } from "cn";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  labels,
  className,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  labels?: Record<T, string>;
  className?: string;
}) {
  return (
    <ToggleGroup
      type="single"
      aria-label={label}
      value={value}
      spacing={1}
      onValueChange={(next) => {
        if (next) onChange(next as T);
      }}
      className={cn(
        "no-scrollbar max-w-full overflow-x-auto rounded-xl bg-secondary p-1",
        className,
      )}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option}
          value={option}
          className="grow font-semibold text-muted-foreground hover:bg-transparent data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-xs"
        >
          {labels?.[option] ?? option}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
