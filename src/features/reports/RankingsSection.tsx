import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Segmented } from "../../components/Segmented";
import { Icon, ProductImage, ProgressFill } from "../../components/ui";
import type {
  CategoryStat,
  ClientStat,
  ProductStat,
} from "../../domain/reports";
import { avatarColor } from "../../screens/avatarColor";
import { useThemeColors, useThemedStyles } from "../../state/ThemeProvider";
import type { ThemeColors } from "../../theme";
import { count, initials, money } from "../../utils/format";

const CLIENT_TABS = ["top", "debtors"] as const;
type ClientTab = (typeof CLIENT_TABS)[number];

const CLIENT_TAB_LABELS: Record<ClientTab, string> = {
  top: "Mejores",
  debtors: "Con saldo",
};

const openClient = (key: string) =>
  router.push({ pathname: "/clientes/clienta", params: { key } });

export function TopProductsSection({
  products,
}: {
  products: readonly ProductStat[];
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  return (
    <View style={s.section}>
      <Text style={s.sectionTitle} accessibilityRole="header">
        Productos más apartados
      </Text>
      {products.length === 0 ? (
        <View style={s.emptyCard}>
          <Text style={s.emptyText}>
            Sin productos apartados en este periodo.
          </Text>
        </View>
      ) : (
        <View style={s.card}>
          {products.map((item, index) => (
            <View key={item.productId}>
              {index > 0 && <View style={s.separator} />}
              <View style={s.productRow}>
                <ProductImage uri={item.image} style={s.photo} iconSize={18} />
                <View style={s.info}>
                  <View style={s.topLine}>
                    <Text style={s.name} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={s.amount}>{money(item.totalSold)}</Text>
                  </View>
                  <View style={s.metaLine}>
                    <View style={s.metaLeft}>
                      <Text style={s.meta} numberOfLines={1}>
                        {item.category}
                      </Text>
                      <Text style={s.metaCount}>
                        · {count(item.reservationsCount)} apartado
                        {item.reservationsCount !== 1 ? "s" : ""}
                      </Text>
                    </View>
                    {item.exists && item.stock === 0 && (
                      <Text style={s.outOfStock}>Sin stock</Text>
                    )}
                  </View>
                  <View style={s.barTrack}>
                    <ProgressFill ratio={item.barRatio} color={colors.accent} />
                  </View>
                </View>
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

export function CategoriesSection({
  categories,
}: {
  categories: readonly CategoryStat[];
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  if (categories.length === 0) return null;
  return (
    <View style={s.section}>
      <Text style={s.sectionTitle} accessibilityRole="header">
        Por categoría
      </Text>
      <View style={s.card}>
        {categories.map((item, index) => {
          const percent = Math.round(item.share * 100);
          return (
            <View key={item.category}>
              {index > 0 && <View style={s.separatorPlain} />}
              <View style={s.categoryRow}>
                <View style={s.topLine}>
                  <Text style={s.name} numberOfLines={1}>
                    {item.category}
                  </Text>
                  <Text style={s.amount}>{money(item.totalSold)}</Text>
                </View>
                <View style={s.metaLine}>
                  <Text style={s.meta}>
                    {count(item.reservationsCount)} apartado
                    {item.reservationsCount !== 1 ? "s" : ""}
                  </Text>
                  <Text style={s.percent}>{percent}%</Text>
                </View>
                <View style={s.barTrack}>
                  <ProgressFill ratio={item.share} color={colors.accent} />
                </View>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

export function ClientsRankingSection({
  topClients,
  topDebtors,
}: {
  topClients: readonly ClientStat[];
  topDebtors: readonly ClientStat[];
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const [tab, setTab] = useState<ClientTab>("top");
  const rows = tab === "top" ? topClients : topDebtors;

  return (
    <View style={s.section}>
      <View style={s.sectionHead}>
        <Text style={s.sectionTitle} accessibilityRole="header">
          Clientes
        </Text>
        <Segmented
          options={CLIENT_TABS}
          value={tab}
          onChange={setTab}
          labels={CLIENT_TAB_LABELS}
          compact
        />
      </View>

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
                  style={({ pressed }) => [s.clientRow, pressed && s.pressed]}
                >
                  <View
                    style={[
                      s.avatar,
                      { backgroundColor: avatarColor(client.key) },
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
                  <View style={s.clientRight}>
                    <Text
                      style={[
                        s.amount,
                        tab === "top" && s.amountAccent,
                        showDanger && s.danger,
                      ]}
                    >
                      {amountValue}
                    </Text>
                    <Text style={s.amountCaption}>
                      {tab === "top" ? "abonado" : "por cobrar"}
                    </Text>
                  </View>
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
    </View>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
  section: { gap: 10 },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.6,
    color: C.dark,
  },
  card: {
    backgroundColor: C.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.borderSubtle,
    overflow: "hidden",
  },
  emptyCard: {
    backgroundColor: C.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.borderSubtle,
    padding: 16,
  },
  emptyText: { fontSize: 14, color: C.secondary },
  productRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
  },
  categoryRow: {
    padding: 14,
    gap: 4,
  },
  clientRow: {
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
  topLine: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 8,
  },
  metaLine: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  name: {
    flex: 1,
    fontSize: 16,
    fontWeight: "500",
    letterSpacing: -0.3,
    color: C.dark,
  },
  metaLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  meta: {
    flexShrink: 1,
    fontSize: 13,
    color: C.secondary,
  },
  metaCount: {
    flexShrink: 0,
    fontSize: 13,
    color: C.secondary,
    fontVariant: ["tabular-nums"],
  },
  percent: {
    fontSize: 12,
    fontWeight: "600",
    color: C.secondary,
    fontVariant: ["tabular-nums"],
  },
  outOfStock: {
    flexShrink: 0,
    fontSize: 11,
    fontWeight: "600",
    color: C.danger,
  },
  amount: {
    fontSize: 15,
    fontWeight: "700",
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  amountAccent: { color: C.accent },
  amountCaption: { fontSize: 11, color: C.muted },
  clientRight: { alignItems: "flex-end", gap: 1 },
  barTrack: {
    height: 4,
    borderRadius: 999,
    backgroundColor: C.wash,
    overflow: "hidden",
    marginTop: 4,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: C.border,
    marginLeft: 64,
  },
  separatorPlain: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: C.border,
    marginLeft: 14,
  },
  danger: { color: C.danger },
  pressed: { backgroundColor: C.wash },
  });
