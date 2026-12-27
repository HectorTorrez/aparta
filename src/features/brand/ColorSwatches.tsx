import { BRAND_COLORS, receiptColor } from "@/domain/brand";
import { Icon } from "@/components/ui";
import { selectionFeedback } from "@/services/feedback";
import { useThemedStyles } from "@/state/ThemeProvider";
import type { ThemeColors } from "@/theme";
import { Pressable, StyleSheet, View } from "react-native";

export function ColorSwatches({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const s = useThemedStyles(createStyles);
  const choose = (color: string) => {
    selectionFeedback();
    onChange(color);
  };
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="Color"
      style={s.row}
    >
      {BRAND_COLORS.map((color) => {
        const checked = color.value === value;
        return (
          <Pressable
            key={color.label}
            accessibilityRole="radio"
            accessibilityLabel={color.label}
            accessibilityState={{ checked }}
            onPress={() => choose(color.value)}
            style={[s.ring, checked && s.ringChecked]}
          >
            <View
              style={[s.swatch, { backgroundColor: receiptColor(color.value) }]}
            >
              {checked && <Icon name="checkmark" size={18} color="#fff" />}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    row: { flexDirection: "row", flexWrap: "wrap", gap: 8, padding: 12 },
    ring: {
      width: 48,
      height: 48,
      borderRadius: 24,
      borderWidth: 2,
      borderColor: C.border,
      alignItems: "center",
      justifyContent: "center",
    },
    ringChecked: { borderColor: C.dark },
    swatch: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: "center",
      justifyContent: "center",
    },
  });
