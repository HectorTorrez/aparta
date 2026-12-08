import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { AmountColumns, type AmountItem } from "../../components/AmountColumns";
import { ProgressFill } from "../../components/ui";
import type { ClientStats } from "../../domain/clientStats";
import { useThemeColors, useThemedStyles } from "../../state/ThemeProvider";
import type { ThemeColors } from "../../theme";
import { dateLabel } from "../../utils/dates";
import { count, money } from "../../utils/format";

type StatusPill = {
  key: string;
  label: string;
  color: string;
  danger?: boolean;
};

function plural(value: number, singular: string, many: string) {
  return `${count(value)} ${value === 1 ? singular : many}`;
}

function buildStatusPills(
  stats: ClientStats,
  colors: ThemeColors,
): StatusPill[] {
  const pills: StatusPill[] = [];
  if (stats.overdueCount > 0) {
    pills.push({
      key: "overdue",
      label: plural(stats.overdueCount, "vencido", "vencidos"),
      color: colors.danger,
      danger: true,
    });
  }
  if (stats.onTrackCount > 0) {
    pills.push({
      key: "onTrack",
      label: `${count(stats.onTrackCount)} al día`,
      color: colors.accent,
    });
  }
  if (stats.readyCount > 0) {
    pills.push({
      key: "ready",
      label: `${count(stats.readyCount)} por entregar`,
      color: colors.warning,
    });
  }
  if (stats.deliveredCount > 0) {
    pills.push({
      key: "delivered",
      label: plural(stats.deliveredCount, "entregado", "entregados"),
      color: colors.delivered,
    });
  }
  return pills;
}

function DetailLine({ label, value }: { label: string; value: string }) {
  const s = useThemedStyles(createStyles);
  return (
    <View style={s.detailRow}>
      <Text style={s.detailLabel}>{label}</Text>
      <Text style={s.detailValue}>{value}</Text>
    </View>
  );
}

export function ClientStatsSection({
  stats,
  currentYear,
}: {
  stats: ClientStats;
  currentYear: number;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const columns = useMemo<AmountItem[]>(
    () => [
      { label: "Total", value: money(stats.totalReserved) },
      { label: "Ticket prom.", value: money(stats.averageTicket) },
      {
        label: "Abonos",
        value: count(stats.paymentCount),
        color: stats.paymentCount > 0 ? colors.accent : undefined,
      },
    ],
    [stats.totalReserved, stats.averageTicket, stats.paymentCount, colors.accent],
  );

  if (!stats.hasReservations) return null;

  const ratePercent = Math.round(stats.paymentRate * 100);
  const pills = buildStatusPills(stats, colors);
  const details: { key: string; label: string; value: string }[] = [];

  if (stats.lastPayment) {
    details.push({
      key: "lastPayment",
      label: "Último abono",
      value: `${dateLabel(stats.lastPayment.date, currentYear)} · ${money(stats.lastPayment.amount)}`,
    });
  }
  if (stats.paymentCount > 0) {
    details.push({
      key: "averagePayment",
      label: "Abono promedio",
      value: money(stats.averagePayment),
    });
  }
  if (stats.favoriteCategory) {
    details.push({
      key: "favoriteCategory",
      label: "Categoría favorita",
      value: stats.favoriteCategory,
    });
  }

  return (
    <View style={s.section}>
      <View style={s.sectionHead}>
        <Text style={s.sectionTitle} accessibilityRole="header">
          Estadísticas
        </Text>
        <Text style={s.sectionMeta}>
          {plural(stats.reservationsCount, "apartado", "apartados")}
        </Text>
      </View>

      <View style={s.card}>
        <View style={s.progressBlock}>
          <View style={s.progressHead}>
            <Text style={s.progressLabel}>Avance de pagos</Text>
            <Text style={s.progressValue}>{ratePercent}%</Text>
          </View>
          <View style={s.track}>
            <ProgressFill ratio={stats.paymentRate} color={colors.accent} />
          </View>
          <Text style={s.progressCaption}>
            {money(stats.totalPaid)} de {money(stats.totalReserved)}
          </Text>
        </View>

        <View style={s.divider} />

        <AmountColumns items={columns} />

        {pills.length > 0 && (
          <View style={s.pills}>
            {pills.map((pill) => (
              <View
                key={pill.key}
                style={[s.pill, pill.danger && s.pillDanger]}
              >
                <View style={[s.dot, { backgroundColor: pill.color }]} />
                <Text
                  style={[s.pillText, pill.danger && s.pillDangerText]}
                  numberOfLines={1}
                >
                  {pill.label}
                </Text>
              </View>
            ))}
          </View>
        )}

        {details.length > 0 && (
          <>
            <View style={s.divider} />
            <View style={s.details}>
              {details.map((item) => (
                <DetailLine
                  key={item.key}
                  label={item.label}
                  value={item.value}
                />
              ))}
            </View>
          </>
        )}
      </View>
    </View>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
  section: { gap: 10 },
  sectionHead: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingHorizontal: 4,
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
  card: {
    backgroundColor: C.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: C.borderSubtle,
    gap: 14,
  },
  progressBlock: { gap: 6 },
  progressHead: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 12,
  },
  progressLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: C.dark,
  },
  progressValue: {
    fontSize: 20,
    fontWeight: "700",
    letterSpacing: -0.5,
    color: C.accent,
    fontVariant: ["tabular-nums"],
  },
  track: {
    height: 7,
    borderRadius: 999,
    backgroundColor: C.wash,
    overflow: "hidden",
  },
  progressCaption: {
    fontSize: 13,
    color: C.secondary,
    fontVariant: ["tabular-nums"],
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: C.border,
  },
  pills: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: C.wash,
  },
  pillDanger: {
    backgroundColor: C.dangerSoft,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  pillText: {
    fontSize: 12,
    fontWeight: "600",
    color: C.darkSoft,
    fontVariant: ["tabular-nums"],
  },
  pillDangerText: {
    color: C.danger,
  },
  details: { gap: 8 },
  detailRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 6,
  },
  detailLabel: {
    fontSize: 14,
    color: C.secondary,
  },
  detailValue: {
    flexShrink: 1,
    fontSize: 14,
    fontWeight: "600",
    color: C.dark,
    textAlign: "right",
    fontVariant: ["tabular-nums"],
  },
  });
