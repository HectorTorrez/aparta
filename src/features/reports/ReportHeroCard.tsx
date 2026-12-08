import { router } from "expo-router";
import { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { AmountColumns, type AmountItem } from "../../components/AmountColumns";
import { GroupedRow, GroupedSection } from "../../components/grouped";
import { Icon } from "../../components/ui";
import type {
  InventorySummary,
  PeriodSummary,
  ReportPeriod,
} from "../../domain/reports";
import { useThemeColors, useThemedStyles } from "../../state/ThemeProvider";
import type { ThemeColors } from "../../theme";
import { count, fitFontSize, money } from "../../utils/format";

const openCatalog = () => router.navigate("/productos");
const openClients = () => router.navigate("/clientes");

function formatDelta(delta: number) {
  if (delta > 0) return `+${count(delta)}% vs anterior`;
  if (delta < 0) return `${count(delta)}% vs anterior`;
  return "Sin cambio vs anterior";
}

function deltaIcon(delta: number) {
  if (delta > 0) return "trending-up" as const;
  if (delta < 0) return "trending-down" as const;
  return "remove" as const;
}

export function ReportHeroCard({
  storeName,
  period,
  periodLabel,
  summary,
  onShare,
}: {
  storeName: string;
  period: ReportPeriod;
  periodLabel: string;
  summary: PeriodSummary;
  onShare: () => void;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const collectedLabel = money(summary.collected);
  const delta = summary.collectedDeltaPercent;
  const periodCaption =
    period === "all" ? "Histórico completo" : `Últimos ${periodLabel}`;
  const deliveredSuffix =
    summary.deliveredCount > 0
      ? ` · ${count(summary.deliveredCount)} entregado${summary.deliveredCount !== 1 ? "s" : ""}`
      : "";

  const periodColumns = useMemo<AmountItem[]>(
    () => [
      { label: "Vendido", value: money(summary.soldTotal) },
      { label: "Abonos", value: count(summary.paymentCount) },
      {
        label: "Ticket prom.",
        value: money(summary.averageTicket),
        color: colors.accent,
      },
    ],
    [summary.soldTotal, summary.paymentCount, summary.averageTicket, colors.accent],
  );

  return (
    <View style={s.heroGroup}>
      <View style={s.heroCard}>
        <View style={s.heroTop}>
          <View style={s.heroTopText}>
            <Text style={s.heroMeta} numberOfLines={1}>
              {storeName || "Mi negocio"}
            </Text>
            <Text style={s.heroPeriod}>{periodCaption}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Compartir reporte"
            hitSlop={8}
            onPress={onShare}
            style={({ pressed }) => [
              s.shareBtn,
              pressed && s.shareBtnPressed,
            ]}
          >
            <Icon name="share-outline" size={18} color="#fff" />
          </Pressable>
        </View>

        <View style={s.heroBottom}>
          <Text style={s.heroLabel}>Cobrado</Text>
          <Text
            style={[
              s.heroAmount,
              { fontSize: fitFontSize(collectedLabel, 40, 10, 26) },
            ]}
            numberOfLines={1}
          >
            {collectedLabel}
          </Text>
          <View style={s.heroBadges}>
            {delta !== null && (
              <View style={[s.deltaPill, delta < 0 && s.deltaPillNegative]}>
                <Icon name={deltaIcon(delta)} size={13} color="#fff" />
                <Text style={s.deltaText}>{formatDelta(delta)}</Text>
              </View>
            )}
            <Text style={s.heroSubMeta}>
              {count(summary.reservationsCreated)} apartado
              {summary.reservationsCreated !== 1 ? "s" : ""}
              {deliveredSuffix}
            </Text>
          </View>
        </View>
      </View>

      <View style={s.columnsCard}>
        <AmountColumns items={periodColumns} />
      </View>
    </View>
  );
}

export function InventorySection({
  inventory,
}: {
  inventory: InventorySummary;
}) {
  const colors = useThemeColors();
  const stockAlerts = inventory.outOfStockCount + inventory.lowStockCount;
  const stockLabel =
    stockAlerts > 0
      ? `${count(inventory.outOfStockCount)} agot. · ${count(inventory.lowStockCount)} bajo`
      : "Todo surtido";

  return (
    <GroupedSection header="Catálogo y clientes" background={colors.surface}>
      <GroupedRow
        icon="bag-outline"
        label="Productos en catálogo"
        value={`${count(inventory.productCount)} · ${count(inventory.totalUnits)} uds.`}
        onPress={openCatalog}
      />
      <GroupedRow
        icon="pricetag-outline"
        iconColor={colors.secondary}
        label="Valor del inventario"
        value={money(inventory.estimatedValue)}
        onPress={openCatalog}
      />
      <GroupedRow
        icon="alert-circle-outline"
        iconColor={stockAlerts > 0 ? colors.danger : colors.accentSolid}
        label="Stock bajo o agotado"
        value={stockLabel}
        danger={inventory.outOfStockCount > 0}
        onPress={openCatalog}
      />
      <GroupedRow
        icon="people-outline"
        label="Clientes con saldo"
        value={`${count(inventory.activeClientCount)} de ${count(inventory.totalClientCount)}`}
        onPress={openClients}
      />
    </GroupedSection>
  );
}

const createStyles = (C: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
  heroGroup: { gap: 10 },
  heroCard: {
    minHeight: 186,
    borderRadius: 22,
    padding: 20,
    backgroundColor: C.accentSolid,
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.2)",
    boxShadow: isDark
      ? "0 10px 24px rgba(3, 105, 161, 0.3)"
      : "0 10px 24px rgba(10, 124, 110, 0.22)",
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  heroTopText: { flex: 1, minWidth: 0, gap: 2 },
  heroMeta: {
    fontSize: 15,
    fontWeight: "600",
    color: "rgba(255, 255, 255, 0.85)",
  },
  heroPeriod: {
    fontSize: 13,
    fontWeight: "500",
    color: "rgba(255, 255, 255, 0.7)",
  },
  shareBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.18)",
  },
  shareBtnPressed: { opacity: 0.7 },
  heroBottom: { gap: 4 },
  heroLabel: {
    fontSize: 13,
    fontWeight: "500",
    color: "rgba(255, 255, 255, 0.72)",
  },
  heroAmount: {
    fontWeight: "700",
    letterSpacing: -1.4,
    color: "#fff",
    fontVariant: ["tabular-nums"],
  },
  heroBadges: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  deltaPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  deltaPillNegative: {
    backgroundColor: "rgba(215, 0, 21, 0.35)",
  },
  deltaText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#fff",
    fontVariant: ["tabular-nums"],
  },
  heroSubMeta: {
    fontSize: 13,
    fontWeight: "500",
    color: "rgba(255, 255, 255, 0.8)",
    fontVariant: ["tabular-nums"],
  },
  columnsCard: {
    backgroundColor: C.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: C.borderSubtle,
  },
  });
