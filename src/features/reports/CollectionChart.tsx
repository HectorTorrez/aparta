import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  createCSSAnimatedComponent,
  useReducedMotion,
} from "react-native-reanimated";
import { EASE_OUT_CSS, STATE_DURATION } from "../../components/motion";
import type { ReportBucket, ReportPeriod } from "../../domain/reports";
import { selectionFeedback } from "../../services/feedback";
import { useThemedStyles } from "../../state/ThemeProvider";
import type { ThemeColors } from "../../theme";
import { count, money } from "../../utils/format";

const AnimatedBar = createCSSAnimatedComponent(View);

const CHART_HEIGHT = 132;
const MIN_BAR_HEIGHT = 6;

export function CollectionChart({
  series,
  peakBucket,
  period,
  hasAnyData,
  onSelectAll,
}: {
  series: readonly ReportBucket[];
  peakBucket: ReportBucket | null;
  period: ReportPeriod;
  hasAnyData: boolean;
  onSelectAll: () => void;
}) {
  const s = useThemedStyles(createStyles);
  const reduced = useReducedMotion();
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const selected =
    series.find((bucket) => bucket.key === selectedKey) ?? null;
  const highlighted = selected ?? peakBucket;
  const maxValue = peakBucket?.collected ?? 0;
  const hasValues = maxValue > 0;

  const toggleBucket = (key: string) => {
    selectionFeedback();
    setSelectedKey((current) => (current === key ? null : key));
  };

  return (
    <View style={s.card}>
      <View style={s.head}>
        <View style={s.headText}>
          <Text style={s.title}>Cobros en el tiempo</Text>
          {highlighted ? (
            <Text style={s.subtitle} numberOfLines={1}>
              {selected ? highlighted.detailLabel : `Pico · ${highlighted.detailLabel}`}
              {" · "}
              {count(highlighted.paymentCount)} abono
              {highlighted.paymentCount !== 1 ? "s" : ""}
            </Text>
          ) : (
            <Text style={s.subtitle}>Sin abonos registrados en este periodo</Text>
          )}
        </View>
        {highlighted && (
          <Text style={s.highlightAmount}>{money(highlighted.collected)}</Text>
        )}
      </View>

      {!hasValues ? (
        <View style={s.empty}>
          <Text style={s.emptyText}>
            No hubo cobros en este rango de fechas.
          </Text>
          {period !== "all" && hasAnyData && (
            <Pressable
              accessibilityRole="button"
              onPress={onSelectAll}
              style={({ pressed }) => [s.allLink, pressed && s.pressed]}
            >
              <Text style={s.allLinkText}>Ver histórico completo</Text>
            </Pressable>
          )}
        </View>
      ) : (
        <View style={s.chartWrap}>
          <View style={s.axis} pointerEvents="none">
            <Text style={s.guideLabel}>{money(maxValue)}</Text>
            <Text style={s.guideLabel}>{money(maxValue / 2)}</Text>
          </View>

          <View style={s.plot}>
            <View style={s.guides} pointerEvents="none">
              <View style={s.guideLine} />
              <View style={s.guideLine} />
            </View>

            <View style={s.bars}>
              {series.map((bucket) => {
                const isSelected = selected?.key === bucket.key;
                const isPeak = !selected && peakBucket?.key === bucket.key;
                const active = isSelected || isPeak;
                const barHeight =
                  bucket.collected > 0
                    ? Math.max(MIN_BAR_HEIGHT, Math.round(bucket.ratio * CHART_HEIGHT))
                    : 3;

                return (
                  <Pressable
                    key={bucket.key}
                    accessibilityRole="button"
                    accessibilityLabel={`${bucket.detailLabel}: ${money(bucket.collected)}, ${count(bucket.paymentCount)} abonos`}
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => toggleBucket(bucket.key)}
                    style={({ pressed }) => [s.col, pressed && s.pressed]}
                  >
                    <View style={s.barSlot}>
                      <AnimatedBar
                        style={[
                          s.bar,
                          bucket.collected === 0 && s.barZero,
                          active && s.barActive,
                          {
                            height: barHeight,
                            transitionProperty: ["height", "backgroundColor"],
                            transitionDuration: reduced ? "0ms" : STATE_DURATION,
                            transitionTimingFunction: EASE_OUT_CSS,
                          },
                        ]}
                      />
                    </View>
                    <Text
                      style={[s.barLabel, active && s.barLabelActive]}
                      numberOfLines={1}
                    >
                      {bucket.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
  card: {
    backgroundColor: C.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: C.borderSubtle,
    gap: 16,
  },
  head: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  headText: { flex: 1, minWidth: 0, gap: 2 },
  title: {
    fontSize: 17,
    fontWeight: "600",
    letterSpacing: -0.3,
    color: C.dark,
  },
  subtitle: { fontSize: 13, color: C.secondary },
  highlightAmount: {
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: -0.3,
    color: C.accent,
    fontVariant: ["tabular-nums"],
  },
  chartWrap: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  axis: {
    height: CHART_HEIGHT,
    justifyContent: "space-between",
    paddingBottom: CHART_HEIGHT / 2 - 6,
    alignItems: "flex-end",
    flexShrink: 0,
  },
  plot: { flex: 1, minWidth: 0 },
  guides: {
    position: "absolute",
    top: 6,
    left: 0,
    right: 0,
    height: CHART_HEIGHT,
    justifyContent: "space-between",
    paddingBottom: CHART_HEIGHT / 2,
  },
  guideLabel: {
    fontSize: 10,
    fontWeight: "500",
    color: C.muted,
    fontVariant: ["tabular-nums"],
  },
  guideLine: {
    width: "100%",
    height: StyleSheet.hairlineWidth,
    backgroundColor: C.borderSubtle,
  },
  bars: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 6,
    paddingTop: 6,
  },
  col: {
    flex: 1,
    alignItems: "center",
    gap: 6,
    minWidth: 0,
  },
  barSlot: {
    width: "100%",
    height: CHART_HEIGHT,
    justifyContent: "flex-end",
    alignItems: "center",
  },
  bar: {
    width: "70%",
    maxWidth: 34,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    backgroundColor: C.accentSoft,
  },
  barZero: {
    backgroundColor: C.borderSubtle,
    borderRadius: 2,
  },
  barActive: {
    backgroundColor: C.accent,
  },
  barLabel: {
    fontSize: 11,
    fontWeight: "500",
    color: C.secondary,
  },
  barLabelActive: {
    color: C.dark,
    fontWeight: "700",
  },
  empty: {
    paddingVertical: 18,
    alignItems: "center",
    gap: 10,
  },
  emptyText: {
    fontSize: 14,
    color: C.secondary,
    textAlign: "center",
  },
  allLink: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: C.accentSoft,
  },
  allLinkText: {
    fontSize: 13,
    fontWeight: "600",
    color: C.accent,
  },
  pressed: { opacity: 0.7 },
  });
