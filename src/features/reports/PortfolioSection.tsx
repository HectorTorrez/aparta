import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Icon, ProgressFill } from "../../components/ui";
import type { PortfolioHealth } from "../../domain/reports";
import type { ReservationFilter } from "../../domain/reservations";
import { useThemeColors, useThemedStyles } from "../../state/ThemeProvider";
import type { ThemeColors } from "../../theme";
import { count, fitFontSize, money } from "../../utils/format";

const openFilteredReservations = (filter: ReservationFilter) =>
  router.navigate({ pathname: "/apartados", params: { filter } });

const openActive = () => openFilteredReservations("En curso");
const openPaid = () => openFilteredReservations("Pagados");
const openDelivered = () => openFilteredReservations("Entregados");

function MetricTile({
  label,
  amount,
  detail,
  danger = false,
  onPress,
}: {
  label: string;
  amount: string;
  detail: string;
  danger?: boolean;
  onPress: () => void;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${amount}. ${detail}`}
      onPress={onPress}
      style={({ pressed }) => [
        s.tile,
        danger && s.tileDanger,
        pressed && s.pressed,
      ]}
    >
      <View style={s.tileTop}>
        <Text style={[s.tileLabel, danger && s.dangerText]} numberOfLines={1}>
          {label}
        </Text>
        <Icon
          name="chevron-forward"
          size={13}
          color={danger ? colors.danger : colors.tertiary}
        />
      </View>
      <Text
        style={[
          s.tileAmount,
          danger && s.dangerText,
          { fontSize: fitFontSize(amount, 22, 9, 15) },
        ]}
      >
        {amount}
      </Text>
      <Text style={s.tileDetail}>{detail}</Text>
    </Pressable>
  );
}

export function PortfolioSection({
  portfolio,
}: {
  portfolio: PortfolioHealth;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const { width } = useWindowDimensions();
  const stacked = width < 360;
  const ratePercent = Math.round(portfolio.collectionRate * 100);
  const segments = [
    {
      key: "onTrack",
      label: "Al día",
      count: portfolio.onTrackCount,
      color: colors.accent,
    },
    {
      key: "overdue",
      label: "Vencidos",
      count: portfolio.overdueCount,
      color: colors.danger,
    },
    {
      key: "ready",
      label: "Por entregar",
      count: portfolio.readyCount,
      color: colors.warning,
    },
    {
      key: "delivered",
      label: "Entregados",
      count: portfolio.deliveredCount,
      color: colors.delivered,
    },
  ];
  const visibleSegments = segments.filter((segment) => segment.count > 0);

  return (
    <View style={s.section}>
      <View style={s.sectionHead}>
        <Text style={s.sectionTitle} accessibilityRole="header">
          Cartera actual
        </Text>
        <Text style={s.sectionMeta}>
          {count(portfolio.totalReservations)} apartado
          {portfolio.totalReservations !== 1 ? "s" : ""}
        </Text>
      </View>

      <View style={s.rateCard}>
        <View style={s.rateHead}>
          <Text style={s.rateLabel}>Tasa de cobro acumulada</Text>
          <Text style={s.rateValue}>{ratePercent}%</Text>
        </View>
        <View style={s.track}>
          <ProgressFill ratio={portfolio.collectionRate} color={colors.accent} />
        </View>
        <Text style={s.rateDetail}>
          {money(portfolio.totalCollected)} cobrado de{" "}
          {money(portfolio.totalReserved)} reservados
        </Text>
      </View>

      <View style={s.grid}>
        <View style={stacked ? s.gridStack : s.gridRow}>
          <MetricTile
            label="Por cobrar"
            amount={money(portfolio.totalPending)}
            detail={`${count(portfolio.activeCount)} activo${portfolio.activeCount !== 1 ? "s" : ""}`}
            onPress={openActive}
          />
          <MetricTile
            label="Vencido"
            amount={money(portfolio.overduePending)}
            detail={
              portfolio.overdueCount > 0
                ? `${count(portfolio.overdueCount)} vencido${portfolio.overdueCount !== 1 ? "s" : ""}`
                : "Sin retrasos"
            }
            danger={portfolio.overdueCount > 0}
            onPress={openActive}
          />
        </View>
        <View style={stacked ? s.gridStack : s.gridRow}>
          <MetricTile
            label="Por entregar"
            amount={count(portfolio.readyCount)}
            detail={money(portfolio.readyTotal)}
            onPress={openPaid}
          />
          <MetricTile
            label="Entregados"
            amount={count(portfolio.deliveredCount)}
            detail={money(portfolio.deliveredTotal)}
            onPress={openDelivered}
          />
        </View>
      </View>

      {visibleSegments.length > 0 && (
        <View style={s.pipelineCard}>
          <Text style={s.pipelineTitle}>Estado de los apartados</Text>
          <View style={s.stackedBar}>
            {visibleSegments.map((segment) => (
              <View
                key={segment.key}
                style={[
                  s.stackedSegment,
                  {
                    flex: segment.count,
                    backgroundColor: segment.color,
                  },
                ]}
              />
            ))}
          </View>
          <View style={s.legend}>
            {segments.map((segment) => (
              <View key={segment.key} style={s.legendItem}>
                <View
                  style={[s.legendDot, { backgroundColor: segment.color }]}
                />
                <Text style={s.legendLabel}>{segment.label}</Text>
                <Text style={s.legendCount}>{count(segment.count)}</Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
  section: { gap: 12 },
  sectionHead: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 12,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.6,
    color: C.dark,
  },
  sectionMeta: {
    fontSize: 14,
    fontWeight: "500",
    color: C.secondary,
    fontVariant: ["tabular-nums"],
  },
  rateCard: {
    backgroundColor: C.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: C.borderSubtle,
    gap: 8,
  },
  rateHead: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 12,
  },
  rateLabel: { fontSize: 15, fontWeight: "600", color: C.dark },
  rateValue: {
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.5,
    color: C.accent,
    fontVariant: ["tabular-nums"],
  },
  track: {
    height: 8,
    borderRadius: 999,
    backgroundColor: C.wash,
    overflow: "hidden",
  },
  rateDetail: {
    fontSize: 13,
    color: C.secondary,
    fontVariant: ["tabular-nums"],
  },
  grid: { gap: 10 },
  gridRow: { flexDirection: "row", gap: 10 },
  gridStack: { gap: 10 },
  tile: {
    flex: 1,
    minWidth: 0,
    backgroundColor: C.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: C.borderSubtle,
    gap: 4,
  },
  tileDanger: {
    backgroundColor: C.dangerSoft,
    borderColor: "rgba(215, 0, 21, 0.14)",
  },
  tileTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  tileLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: "500",
    color: C.secondary,
  },
  tileAmount: {
    fontWeight: "700",
    letterSpacing: -0.5,
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  tileDetail: {
    fontSize: 12,
    color: C.secondary,
    fontVariant: ["tabular-nums"],
  },
  dangerText: { color: C.danger },
  pipelineCard: {
    backgroundColor: C.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: C.borderSubtle,
    gap: 12,
  },
  pipelineTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: C.dark,
  },
  stackedBar: {
    flexDirection: "row",
    height: 10,
    borderRadius: 999,
    overflow: "hidden",
    gap: 2,
    backgroundColor: C.wash,
  },
  stackedSegment: { height: "100%" },
  legend: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendLabel: { fontSize: 12, color: C.secondary },
  legendCount: {
    fontSize: 12,
    fontWeight: "600",
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  pressed: { opacity: 0.72 },
  });
