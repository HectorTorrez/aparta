import { router } from "expo-router";
import { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Btn, Icon } from "../components/ui";
import { getOverview } from "../domain/overview";
import { useProductIndex, useStore } from "../state/StoreProvider";
import { C } from "../theme";
import { dateLabel, today, weekdayLabel } from "../utils/dates";
import { money } from "../utils/format";

const openDetail = (id: string) =>
  router.push({ pathname: "/detail", params: { id } });
const openReservations = () => router.navigate("/apartados");
const openNew = () => router.push("/new");
const openProductForm = () => router.push("/product");
export function SummaryScreen() {
  const store = useStore();
  const products = useProductIndex();
  const day = today();
  const overview = useMemo(() => getOverview(store, day), [store, day]);
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={s.content}
    >
      <View style={s.masthead}>
        <Text style={s.store}>{store.name}</Text>
        <Text style={s.date}>{weekdayLabel(new Date())}</Text>
      </View>
      <View style={s.balanceBlock}>
        <View style={s.cardHeader}>
          <Text style={s.label}>Pendiente de cobrar</Text>
          <View style={s.balanceIcon}>
            <Icon name="wallet-outline" color="#fff" size={20} />
          </View>
        </View>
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
          onPress={openReservations}
          style={({ pressed }) => [
            s.activeLink,
            { opacity: pressed ? 0.5 : 1 },
          ]}
        >
          <Text style={s.linkText}>
            Ver {overview.activeCount} apartados en curso
          </Text>
          <Icon name="arrow-forward" size={16} color="#fff" />
        </Pressable>
      </View>
      <View style={s.metrics}>
        <View style={s.metric}>
          <View style={s.metricIcon}>
            <Icon name="trending-up-outline" color={C.green} size={22} />
          </View>
          <Text style={s.metricLabel}>Recibido hoy</Text>
          <Text
            style={s.metricValue}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
          >
            {money(overview.todayCollected)}
          </Text>
          <Text style={s.metricNote}>Abonos de este día</Text>
        </View>
        <View style={s.metric}>
          <View style={s.metricIcon}>
            <Icon name="bag-check-outline" color={C.accent} size={22} />
          </View>
          <Text style={s.metricLabel}>Listos para entregar</Text>
          <Text style={s.metricValue}>{overview.ready.length}</Text>
          <Text style={s.metricNote}>Pagados por completo</Text>
        </View>
      </View>
      <View style={s.actionCard}>
        <Text style={s.heading}>Reserva un producto para tu cliente</Text>
        <Text style={s.caption}>
          Elige el producto, agrega al cliente y registra su primer abono.
          Después puedes llevar el control de sus pagos en Apartados.
        </Text>
        <Btn label="Crear apartado" icon="add" onPress={openNew} />
        <Btn
          label="Agregar producto al catálogo"
          icon="pricetag-outline"
          secondary
          onPress={openProductForm}
        />
      </View>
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
              onPress={() => openDetail(item.id)}
              style={({ pressed }) => [
                s.delivery,
                { opacity: pressed ? 0.5 : 1 },
              ]}
            >
              <View style={s.deliveryMark} />
              <View style={s.flex}>
                <Text style={s.name}>{item.client}</Text>
                <Text style={s.caption}>
                  {products.get(item.productId)?.name}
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
              onPress={() => openDetail(item.id)}
              style={({ pressed }) => [s.row, { opacity: pressed ? 0.5 : 1 }]}
            >
              <View style={s.flex}>
                <Text style={s.name}>{item.client}</Text>
                <Text style={s.caption}>
                  {products.get(item.productId)?.name}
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
              onPress={() => openDetail(payment.reservationId)}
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
  content: { padding: 20, paddingTop: 18, paddingBottom: 40, gap: 20 },
  masthead: { gap: 5 },
  store: { fontSize: 14, fontWeight: "600", color: C.dark },
  date: { fontSize: 12, color: C.secondary, textTransform: "capitalize" },
  balanceBlock: {
    backgroundColor: C.dark,
    borderRadius: 18,
    padding: 22,
    gap: 16,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  balanceIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#41463A",
    alignItems: "center",
    justifyContent: "center",
  },
  metricIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: C.wash,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  actionCard: {
    backgroundColor: C.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 20,
    gap: 14,
  },
  label: { fontSize: 16, fontWeight: "500", color: "#E1E5D9", flex: 1 },
  balance: {
    fontSize: 48,
    fontWeight: "400",
    letterSpacing: -2,
    color: "#fff",
    fontVariant: ["tabular-nums"],
  },
  activeLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 36,
  },
  linkText: { fontSize: 14, color: "#E1E5D9", flex: 1 },
  metrics: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
  metric: {
    flexGrow: 1,
    flexBasis: 140,
    minWidth: 0,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 18,
    padding: 18,
    gap: 9,
  },
  metricNote: { fontSize: 12, color: C.secondary, lineHeight: 18 },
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
