import { StyleSheet, Text, View } from "react-native";
import { RollingMoney } from "../../components/RollingMoney";
import { IconButton } from "../../components/ui";
import type { PeriodSummary } from "../../domain/reports";
import { useThemeColors, useThemedStyles } from "../../state/ThemeProvider";
import { cardElevation, FONTS, type ThemeColors } from "../../theme";
import { count, fitFontSize, money } from "../../utils/format";

function formatDelta(delta: number) {
  if (delta > 0) return `${count(delta)}% más que el periodo anterior`;
  if (delta < 0) return `${count(-delta)}% menos que el periodo anterior`;
  return "Igual que el periodo anterior";
}

export function ReportHeroCard({
  summary,
  onShare,
}: {
  summary: PeriodSummary;
  onShare: () => void;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const delta = summary.collectedDeltaPercent;

  return (
    <View style={s.card}>
      <View style={s.top}>
        <Text style={s.label}>Cobrado</Text>
        <IconButton
          icon="share-outline"
          label="Compartir reporte"
          iconSize={18}
          onPress={onShare}
        />
      </View>
      <RollingMoney
        value={summary.collected}
        size={fitFontSize(money(summary.collected), 44, 10, 26)}
        color={colors.dark}
        fractionOpacity={0.42}
      />
      <View style={s.details}>
        {delta !== null && (
          <Text
            style={[
              s.detail,
              delta > 0 && s.positive,
              delta < 0 && s.negative,
            ]}
          >
            {formatDelta(delta)}
          </Text>
        )}
        {summary.reservationsCreated > 0 && (
          <Text style={s.detail}>
            Vendiste {money(summary.soldTotal)} en{" "}
            {count(summary.reservationsCreated)} apartado
            {summary.reservationsCreated !== 1 ? "s" : ""}
          </Text>
        )}
      </View>
    </View>
  );
}

const createStyles = (C: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    card: {
      borderRadius: 22,
      padding: 20,
      backgroundColor: C.surface,
      ...(isDark ? {} : cardElevation),
    },
    top: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
    },
    label: { fontSize: 15, fontFamily: FONTS.medium, color: C.secondary },
    details: { gap: 4, marginTop: 8 },
    detail: {
      fontSize: 14,
      fontFamily: FONTS.medium,
      color: C.secondary,
      fontVariant: ["tabular-nums"],
    },
    positive: { color: C.green },
    negative: { color: C.danger },
  });
