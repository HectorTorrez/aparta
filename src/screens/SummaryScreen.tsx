import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Btn, Icon } from "../components/ui";
import { money } from "../data";
import { getOverview } from "../domain/overview";
import { useStore } from "../state/StoreProvider";
import { C } from "../theme";
import { dateLabel, today } from "../utils/dates";
const dateFormatter = new Intl.DateTimeFormat("es-SV", {
  day: "numeric",
  month: "long",
  weekday: "long",
});
export function SummaryScreen() {
  const { store } = useStore();
  const overview = getOverview(store, today());
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={s.content}
    >
      <View style={s.masthead}>
        <Text style={s.store}>{store.name}</Text>
        <Text style={s.date}>{dateFormatter.format(new Date())}</Text>
      </View>
      <View style={s.balanceBlock}>
        <Text style={s.label}>SALDO POR COBRAR</Text>
        <Text
          style={s.balance}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
        >
          {money(overview.pending)}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.navigate("/apartados")}
          style={({ pressed }) => [
            s.activeLink,
            { opacity: pressed ? 0.5 : 1 },
          ]}
        >
          <View style={s.dot} />
          <Text style={s.linkText}>
            {overview.activeCount} apartados en curso
          </Text>
          <Icon name="arrow-forward" size={16} color={C.dark} />
        </Pressable>
      </View>
      <View style={s.metrics}>
        <View style={s.metric}>
          <Text style={s.metricLabel}>Recibido hoy</Text>
          <Text style={s.metricValue}>{money(overview.todayCollected)}</Text>
        </View>
        <View style={s.metricDivider} />
        <View style={s.metric}>
          <Text style={s.metricLabel}>Por entregar</Text>
          <Text style={s.metricValue}>
            {String(overview.ready.length).padStart(2, "0")}
          </Text>
        </View>
      </View>
      <Btn
        label="Crear apartado"
        icon="add"
        onPress={() => router.push("/new")}
      />
      {overview.ready.length > 0 && (
        <View style={s.section}>
          <View style={s.sectionHead}>
            <Text style={s.heading}>Listos para entregar</Text>
            <Text style={s.sectionCount}>{overview.ready.length}</Text>
          </View>
          {overview.ready.map((item) => (
            <Pressable
              accessibilityRole="button"
              key={item.id}
              onPress={() =>
                router.push({ pathname: "/detail", params: { id: item.id } })
              }
              style={({ pressed }) => [
                s.delivery,
                { opacity: pressed ? 0.5 : 1 },
              ]}
            >
              <View style={s.deliveryMark} />
              <View style={s.flex}>
                <Text style={s.name}>{item.client}</Text>
                <Text style={s.caption}>
                  {store.products.find((p) => p.id === item.productId)?.name}
                </Text>
              </View>
              <Text style={s.paid}>Pagado</Text>
              <Icon name="chevron-forward" size={15} />
            </Pressable>
          ))}
        </View>
      )}
      <View style={s.section}>
        <View style={s.sectionHead}>
          <Text style={s.heading}>Próximas entregas</Text>
          <Text style={s.sectionNote}>AGENDA</Text>
        </View>
        {overview.upcoming.length === 0 ? (
          <Text style={s.empty}>Sin entregas programadas.</Text>
        ) : (
          overview.upcoming.map((item) => (
            <Pressable
              accessibilityRole="button"
              key={item.id}
              onPress={() =>
                router.push({ pathname: "/detail", params: { id: item.id } })
              }
              style={({ pressed }) => [s.row, { opacity: pressed ? 0.5 : 1 }]}
            >
              <View style={s.flex}>
                <Text style={s.name}>{item.client}</Text>
                <Text style={s.caption}>
                  {store.products.find((p) => p.id === item.productId)?.name}
                </Text>
              </View>
              <Text style={s.due}>{dateLabel(item.due)}</Text>
            </Pressable>
          ))
        )}
      </View>
      <View style={s.section}>
        <View style={s.sectionHead}>
          <Text style={s.heading}>Últimos abonos</Text>
          <Text style={s.sectionNote}>MOVIMIENTOS</Text>
        </View>
        {overview.recentPayments.length === 0 ? (
          <Text style={s.empty}>Aún no hay abonos registrados.</Text>
        ) : (
          overview.recentPayments.map((payment) => (
            <Pressable
              accessibilityRole="button"
              key={`${payment.reservationId}-${payment.id}`}
              onPress={() =>
                router.push({
                  pathname: "/detail",
                  params: { id: payment.reservationId },
                })
              }
              style={({ pressed }) => [s.row, { opacity: pressed ? 0.5 : 1 }]}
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
    </ScrollView>
  );
}
const s = StyleSheet.create({
  content: { padding: 24, paddingTop: 18, paddingBottom: 40, gap: 28 },
  masthead: { gap: 5 },
  store: { fontSize: 14, fontWeight: "600", color: C.dark },
  date: { fontSize: 12, color: C.secondary, textTransform: "capitalize" },
  balanceBlock: { paddingTop: 6, paddingBottom: 4, gap: 14 },
  label: {
    fontSize: 10,
    fontWeight: "600",
    letterSpacing: 1.8,
    color: C.secondary,
  },
  balance: {
    fontSize: 58,
    fontWeight: "400",
    letterSpacing: -3,
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  activeLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 36,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.accent },
  linkText: { fontSize: 13, color: C.secondary, flex: 1 },
  metrics: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: C.border,
    paddingVertical: 20,
  },
  metric: { flex: 1, gap: 9 },
  metricDivider: { width: 1, backgroundColor: C.border, marginRight: 24 },
  metricLabel: { fontSize: 12, color: C.secondary },
  metricValue: {
    fontSize: 26,
    fontWeight: "500",
    letterSpacing: -0.8,
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  section: { gap: 0 },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderColor: C.dark,
    gap: 10,
  },
  heading: {
    fontSize: 16,
    fontWeight: "600",
    color: C.dark,
    letterSpacing: -0.3,
  },
  sectionNote: { fontSize: 9, letterSpacing: 1, color: C.secondary },
  sectionCount: { fontSize: 12, color: C.secondary },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 17,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: C.border,
  },
  delivery: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 18,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: C.border,
  },
  deliveryMark: { width: 3, height: 30, backgroundColor: C.accent },
  flex: { flex: 1, gap: 5 },
  name: { fontSize: 15, fontWeight: "500", color: C.dark },
  caption: { fontSize: 12, color: C.secondary, lineHeight: 17 },
  paid: { fontSize: 12, color: C.green },
  due: { fontSize: 13, color: C.secondary },
  payment: {
    fontSize: 16,
    fontWeight: "500",
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  empty: {
    paddingVertical: 20,
    fontSize: 14,
    color: C.secondary,
    lineHeight: 21,
  },
});
