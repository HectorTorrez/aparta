import { BRAND_COLORS, receiptColor } from "@domain/billing";
import { FieldLegend, FieldSet } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

const NO_COLOR = "tinta";

export function ColorSwatches({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <FieldSet className="gap-2">
      <FieldLegend variant="label">Color</FieldLegend>
      <RadioGroup
        aria-label="Color"
        value={value || NO_COLOR}
        onValueChange={(next) => onChange(next === NO_COLOR ? "" : next)}
        className="flex flex-wrap gap-2.5"
      >
        {BRAND_COLORS.map((color) => (
          <RadioGroupItem
            key={color.label}
            value={color.value || NO_COLOR}
            aria-label={color.label}
            title={color.label}
            className="size-10 border-2 border-background ring-1 ring-input after:hidden data-checked:border-background data-checked:ring-2 data-checked:ring-foreground [&_[data-slot=radio-group-indicator]]:hidden"
            style={{ backgroundColor: receiptColor(color.value) }}
          />
        ))}
      </RadioGroup>
    </FieldSet>
  );
}
