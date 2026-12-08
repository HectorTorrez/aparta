import { Pressable, StyleSheet, Text, View } from "react-native";
import { selectionFeedback } from "../services/feedback";
import { useThemedStyles } from "../state/ThemeProvider";
import type { ThemeColors } from "../theme";

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  labels,
  compact = false,
}: {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  labels?: Partial<Record<T, string>>;
  compact?: boolean;
}) {
  const s = useThemedStyles(createStyles);
  return (
    <View style={[s.track, compact && s.trackCompact]} accessibilityRole="tablist">
      {options.map((option) => {
        const selected = option === value;
        return (
          <Pressable
            key={option}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => {
              if (selected) return;
              selectionFeedback();
              onChange(option);
            }}
            style={[s.item, compact && s.itemCompact, selected && s.selected]}
          >
            <Text
              style={[s.label, selected && s.labelSelected]}
              numberOfLines={1}
            >
              {labels?.[option] ?? option}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = (C: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    track: {
      flexDirection: "row",
      minHeight: 34,
      padding: 2,
      borderRadius: 9,
      backgroundColor: C.fill,
    },
    trackCompact: { minHeight: 30, borderRadius: 8 },
    item: {
      flexGrow: 1,
      flexShrink: 1,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 7,
      paddingHorizontal: 8,
      paddingVertical: 6,
    },
    itemCompact: {
      flexGrow: 0,
      flexShrink: 0,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 6,
    },
    selected: {
      backgroundColor: isDark ? C.wash : C.surface,
      boxShadow: "0 2px 6px rgba(0, 0, 0, 0.14)",
    },
    label: { fontSize: 13, fontWeight: "500", color: C.dark },
    labelSelected: { fontWeight: "600" },
  });
