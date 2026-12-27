import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Segmented } from "../../components/Segmented";
import { GroupedRow, GroupedSection } from "../../components/grouped";
import { Icon, ProductImage } from "../../components/ui";
import type {
  CategoryStat,
  ClientStat,
  ProductStat,
} from "../../domain/reports";
import { avatarColor } from "../../screens/avatarColor";
import { useThemeColors, useThemedStyles } from "../../state/ThemeProvider";
import { cardElevation, type ThemeColors } from "../../theme";
import { count, initials, money } from "../../utils/format";
import { ReportSection } from "./ReportSection";

const CLIENT_TABS = ["top", "debtors"] as const;
export type ClientTab = (typeof CLIENT_TABS)[number];

export const clientTabFrom = (value: string | undefined): ClientTab =>
  CLIENT_TABS.find((tab) => tab === value) ?? "top";

const CLIENT_TAB_LABELS: Record<ClientTab, string> = {
  top: "Más abonan",
  debtors: "Con saldo",
};

const openClient = (key: string) =>
  router.push({ pathname: "/clientes/clienta", params: { key } });

export function TopProductsSection({
  products,
}: {
  products: readonly ProductStat[];
}) {
  const s = useThemedStyles(createStyles);
  if (products.length === 0) return null;
  return (
    <ReportSection title="Productos más apartados">
      <View style={s.card}>
        {products.map((item, index) => (
          <View key={item.productId}>
            {index > 0 && <View style={s.separator} />}
            <View style={s.row}>
              <ProductImage uri={item.image} style={s.photo} iconSize={18} />
              <View style={s.info}>
                <Text style={s.name} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={s.meta} numberOfLines={1}>
                  {count(item.reservationsCount)} apartado
                  {item.reservationsCount !== 1 ? "s" : ""}
                </Text>
              </View>
              <View style={s.trailing}>
                <Text style={s.amount}>{money(item.totalSold)}</Text>
                {item.exists && item.stock === 0 && (
                  <Text style={[s.meta, s.danger]}>Agotado</Text>
                )}
              </View>
            </View>
          </View>
        ))}
      </View>
    </ReportSection>
  );
}

export function CategoriesSection({
  categories,
}: {
  categories: readonly CategoryStat[];
}) {
  if (categories.length === 0) return null;
  return (
    <ReportSection title="Ventas por categoría">
      <GroupedSection>
        {categories.map((item) => (
          <GroupedRow
            key={item.category}
            label={item.category}
            value={money(item.totalSold)}
          />
        ))}
      </GroupedSection>
    </ReportSection>
  );
}

export function ClientsRankingSection({
  topClients,
  topDebtors,
  tab,
  onTabChange,
}: {
  topClients: readonly ClientStat[];
  topDebtors: readonly ClientStat[];
  tab: ClientTab;
  onTabChange: (tab: ClientTab) => void;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  if (topClients.length === 0 && topDebtors.length === 0) return null;
  const rows = tab === "top" ? topClients : topDebtors;

  return (
    <ReportSection
      title="Clientes"
      control={
        <Segmented
          options={CLIENT_TABS}
          value={tab}
          onChange={onTabChange}
          labels={CLIENT_TAB_LABELS}
          compact
        />
      }
    >

      {rows.length === 0 ? (
        <View style={s.emptyCard}>
          <Text style={s.emptyText}>
            {tab === "top"
              ? "Sin actividad de clientes en este periodo."
              : "Todos tus clientes están al corriente."}
          </Text>
        </View>
      ) : (
        <View style={s.card}>
          {rows.map((client, index) => {
            const detail =
              tab === "top"
                ? `${count(client.reservationsCount)} apartado${client.reservationsCount !== 1 ? "s" : ""}`
                : client.overdueCount > 0
                  ? `${count(client.overdueCount)} vencido${client.overdueCount !== 1 ? "s" : ""}`
                  : `${count(client.reservationsCount)} apartado${client.reservationsCount !== 1 ? "s" : ""}`;
            const showDanger = tab === "debtors" && client.overdueCount > 0;
            const amountValue =
              tab === "top" ? money(client.paid) : money(client.pending);

            return (
              <View key={client.key}>
                {index > 0 && <View style={s.separator} />}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Ver perfil de ${client.name}`}
                  onPress={() => openClient(client.key)}
                  style={({ pressed }) => [s.row, pressed && s.pressed]}
                >
                  <View
                    style={[
                      s.avatar,
                      { backgroundColor: avatarColor(client.key, colors) },
                    ]}
                  >
                    <Text style={s.initials}>{initials(client.name)}</Text>
                  </View>
                  <View style={s.info}>
                    <Text style={s.name} numberOfLines={1}>
                      {client.name}
                    </Text>
                    <Text
                      style={[s.meta, showDanger && s.danger]}
                      numberOfLines={1}
                    >
                      {detail}
                    </Text>
                  </View>
                  <Text style={s.amount}>{amountValue}</Text>
                  <Icon
                    name="chevron-forward"
                    size={16}
                    color={colors.tertiary}
                  />
                </Pressable>
              </View>
            );
          })}
        </View>
      )}
    </ReportSection>
  );
}

const createStyles = (C: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
  card: {
    backgroundColor: C.surface,
    borderRadius: 16,
    overflow: "hidden",
    ...(isDark ? {} : cardElevation),
  },
  emptyCard: {
    backgroundColor: C.surface,
    borderRadius: 16,
    padding: 16,
  },
  emptyText: { fontSize: 14, color: C.secondary },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  photo: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: C.wash,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  initials: { fontSize: 14, fontWeight: "600", color: "#fff" },
  info: { flex: 1, minWidth: 0, gap: 3 },
  name: {
    fontSize: 16,
    fontWeight: "500",
    letterSpacing: -0.3,
    color: C.dark,
  },
  meta: {
    flexShrink: 1,
    fontSize: 13,
    color: C.secondary,
  },
  amount: {
    fontSize: 15,
    fontWeight: "700",
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  trailing: { alignItems: "flex-end", gap: 3 },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: C.border,
    marginLeft: 64,
  },
  danger: { color: C.danger },
  pressed: { backgroundColor: C.wash },
  });
