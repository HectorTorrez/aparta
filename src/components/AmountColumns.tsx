import { Fragment, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useThemedStyles } from "../state/ThemeProvider";
import type { ThemeColors } from "../theme";
import { amountsFitColumns } from "../utils/format";

const VALUE_SIZE = 18;

export type AmountItem = { label: string; value: string; color?: string };

export function AmountColumns({ items }: { items: readonly AmountItem[] }) {
  const s = useThemedStyles(createStyles);
  const [width, setWidth] = useState(0);
  const stacked = !amountsFitColumns(
    items.map((item) => item.value),
    width,
    VALUE_SIZE,
  );
  return (
    <View
      style={stacked ? s.stack : s.row}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      {items.map((item, index) => (
        <Fragment key={item.label}>
          {index > 0 && <View style={stacked ? s.rule : s.divider} />}
          <View style={stacked ? s.line : s.column}>
            <Text style={s.label} numberOfLines={1}>
              {item.label}
            </Text>
            <Text style={[s.value, item.color ? { color: item.color } : null]}>
              {item.value}
            </Text>
          </View>
        </Fragment>
      ))}
    </View>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", gap: 8 },
    stack: { gap: 10 },
    column: { flex: 1, gap: 4, minWidth: 0 },
    line: {
      flexDirection: "row",
      alignItems: "baseline",
      justifyContent: "space-between",
      gap: 12,
    },
    divider: { width: 1, height: 32, backgroundColor: C.border },
    rule: { height: StyleSheet.hairlineWidth, backgroundColor: C.border },
    label: { fontSize: 12, color: C.secondary, lineHeight: 18, flexShrink: 1 },
    value: {
      fontSize: VALUE_SIZE,
      fontWeight: "700",
      color: C.dark,
      fontVariant: ["tabular-nums"],
    },
  });
