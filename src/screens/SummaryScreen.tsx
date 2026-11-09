import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Btn, Icon } from "../components/ui";
import { money } from "../data";
import { getOverview } from "../domain/overview";
import { useStore } from "../state/StoreProvider";
import { C } from "../theme";
import { dateLabel, today } from "../utils/dates";
export function SummaryScreen() {
  const { store } = useStore();
  const overview = getOverview(store, today());
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={s.content}
    >
      <View>
        <Text style={s.greeting}>Hola, {store.owner} 👋</Text>
        <Text style={s.subtitle}>Así va {store.name}.</Text>
      </View>
      <View style={s.balanceCard}>
        <View style={s.line}>
          <View style={s.balanceIcon}>
            <Icon name="wallet-outline" color="#fff" size={22} />
          </View>
          <Text style={s.balanceLabel}>Por cobrar</Text>
        </View>
        <Text style={s.balance}>{money(overview.pending)}</Text>
        <Text style={s.balanceNote}>
          {overview.activeCount} apartados en curso
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.navigate("/apartados")}
          style={({ pressed }) => [
            s.balanceLink,
            { opacity: pressed ? 0.6 : 1 },
          ]}
        >
          <Text style={s.balanceLinkText}>Ver apartados</Text>
          <Icon name="arrow-forward" color="#fff" size={18} />
        </Pressable>
      </View>
      <View style={s.metrics}>
        <View style={s.metric}>
          <Icon name="arrow-down-circle-outline" color={C.green} size={22} />
          <Text style={s.metricValue}>{money(overview.todayCollected)}</Text>
          <Text style={s.caption}>Recibido hoy</Text>
        </View>
        <View style={s.metric}>
          <Icon name="bag-check-outline" color={C.purple} size={22} />
          <Text style={s.metricValue}>{overview.ready.length}</Text>
          <Text style={s.caption}>Listos para entregar</Text>
        </View>
      </View>
      <Btn
        label="Nuevo apartado"
        icon="add"
        onPress={() => router.push("/new")}
      />
      {overview.ready.length > 0 && (
        <View style={s.section}>
          <Text style={s.heading}>Listos para entregar</Text>
          <View style={s.group}>
            {overview.ready.map((item) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Entregar apartado de ${item.client}`}
                key={item.id}
                onPress={() =>
                  router.push({ pathname: "/detail", params: { id: item.id } })
                }
                style={({ pressed }) => [s.row, { opacity: pressed ? 0.6 : 1 }]}
              >
                <View style={s.readyIcon}>
                  <Icon name="checkmark" color={C.green} />
                </View>
                <View style={s.flex}>
                  <Text style={s.name}>{item.client}</Text>
                  <Text style={s.caption}>
                    {store.products.find((p) => p.id === item.productId)?.name}
                  </Text>
                </View>
                <Icon name="chevron-forward" size={17} />
              </Pressable>
            ))}
          </View>
        </View>
      )}
      <View style={s.section}>
        <Text style={s.heading}>Próximas entregas</Text>
        <View style={s.group}>
          {overview.upcoming.length === 0 ? (
            <Text style={s.empty}>No tienes entregas programadas.</Text>
          ) : (
            overview.upcoming.map((item) => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                onPress={() =>
                  router.push({ pathname: "/detail", params: { id: item.id } })
                }
                style={({ pressed }) => [s.row, { opacity: pressed ? 0.6 : 1 }]}
              >
                <View style={s.flex}>
                  <Text style={s.name}>{item.client}</Text>
                  <Text style={s.caption}>
                    {store.products.find((p) => p.id === item.productId)?.name}
                  </Text>
                </View>
                <Text style={s.date}>{dateLabel(item.due)}</Text>
                <Icon name="chevron-forward" size={16} />
              </Pressable>
            ))
          )}
        </View>
      </View>
      <View style={s.section}>
        <Text style={s.heading}>Últimos abonos</Text>
        <View style={s.group}>
          {overview.recentPayments.length === 0 ? (
            <Text style={s.empty}>
              Los abonos que registres aparecerán aquí.
            </Text>
          ) : (
            overview.recentPayments.map((payment) => (
              <Pressable
                key={`${payment.reservationId}-${payment.id}`}
                accessibilityRole="button"
                onPress={() =>
                  router.push({
                    pathname: "/detail",
                    params: { id: payment.reservationId },
                  })
                }
                style={({ pressed }) => [s.row, { opacity: pressed ? 0.6 : 1 }]}
              >
                <View style={s.flex}>
                  <Text style={s.name}>{payment.client}</Text>
                  <Text style={s.caption}>{dateLabel(payment.date)}</Text>
                </View>
                <Text style={s.payment}>+{money(payment.amount)}</Text>
              </Pressable>
            ))
          )}
        </View>
      </View>
    </ScrollView>
  );
}
const s = StyleSheet.create({
  content: { padding: 20, paddingTop: 12, paddingBottom: 32, gap: 24 },
  greeting: { fontSize: 21, color: C.dark, fontWeight: "600" },
  subtitle: { fontSize: 15, color: "#777583", marginTop: 5 },
  balanceCard: { backgroundColor: C.purple, borderRadius: 24, padding: 24 },
  line: { flexDirection: "row", alignItems: "center", gap: 10 },
  balanceIcon: {
    width: 38,
    height: 38,
    backgroundColor: "#ffffff20",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  balanceLabel: { color: "#f1eaff", fontSize: 16, fontWeight: "500" },
  balance: {
    fontSize: 44,
    color: "#fff",
    fontWeight: "700",
    letterSpacing: -1.5,
    marginTop: 20,
    fontVariant: ["tabular-nums"],
  },
  balanceNote: { fontSize: 15, color: "#e8dfff", marginTop: 8 },
  balanceLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: "#ffffff40",
    marginTop: 22,
    paddingTop: 18,
    minHeight: 44,
  },
  balanceLinkText: { fontSize: 15, color: "#fff", fontWeight: "600" },
  metrics: { flexDirection: "row", gap: 12 },
  metric: {
    flex: 1,
    backgroundColor: "#fff",
    padding: 18,
    borderRadius: 18,
    gap: 10,
  },
  metricValue: {
    fontSize: 25,
    fontWeight: "700",
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  caption: { fontSize: 13, color: "#7d7987", lineHeight: 19 },
  section: { gap: 12 },
  heading: {
    fontSize: 20,
    fontWeight: "600",
    color: C.dark,
    letterSpacing: -0.4,
  },
  group: { borderRadius: 18, backgroundColor: "#fff", overflow: "hidden" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 18,
    minHeight: 78,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: C.border,
  },
  flex: { flex: 1, gap: 4 },
  name: { fontSize: 16, fontWeight: "500", color: C.dark },
  date: { fontSize: 14, color: "#766b86" },
  payment: { fontSize: 16, fontWeight: "600", color: C.green },
  readyIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#edf6f0",
  },
  empty: { fontSize: 15, color: "#7d7987", padding: 20, lineHeight: 22 },
});
