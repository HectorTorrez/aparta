import { router } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  Btn,
  Icon,
  ProductImage,
  StatusPill,
} from "../components/ui";
import { getOverview } from "../domain/overview";
import { isOverdue } from "../domain/reservations";
import {
  useProductIndex,
  useStore,
  useStoreActions,
} from "../state/StoreProvider";
import { C, cardElevation } from "../theme";
import { dateLabel, today, weekdayLabel } from "../utils/dates";
import { count, fitFontSize, money } from "../utils/format";

const openDetail = (id: string) =>
  router.push({ pathname: "/detail", params: { id } });
const openReservations = () => router.navigate("/apartados");
const openReady = () =>
  router.navigate({ pathname: "/apartados", params: { filter: "Pagados" } });
const READY_PREVIEW = 3;
const MISSING_PRODUCT = "Producto no disponible";
const openNew = () => router.push("/new");
const openProductForm = () => router.push("/product");

export function SummaryScreen() {
  const store = useStore();
  const products = useProductIndex();
  const actions = useStoreActions();
  const [refreshing, setRefreshing] = useState(false);
  const day = today();
  const overview = useMemo(() => getOverview(store, day), [store, day]);
  const isNewBusiness = store.reservations.length === 0;
  const hasProducts = store.products.length > 0;
  const readyPreview = overview.ready.slice(0, READY_PREVIEW);
  const hiddenReady = overview.ready.length - readyPreview.length;
  const pendingLabel = money(overview.pending);
  const collectedLabel = money(overview.todayCollected);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await actions.refresh();
    } finally {
      setRefreshing(false);
    }
  }, [actions]);

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={s.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void handleRefresh()}
          tintColor={C.accent}
        />
      }
    >
      <View style={s.masthead}>
        <Text style={s.store}>{store.name || "Mi negocio"}</Text>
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
          style={[
            s.balance,
            { fontSize: fitFontSize(pendingLabel, 44, 11, 26) },
          ]}
        >
          {pendingLabel}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={openReservations}
          style={({ pressed }) => [
            s.activeLink,
            { opacity: pressed ? 0.6 : 1 },
          ]}
        >
          <Text style={s.linkText}>
            Ver {count(overview.activeCount)} apartado
            {overview.activeCount !== 1 ? "s" : ""} en curso
          </Text>
          <Icon name="arrow-forward" size={16} color="#DCE3CF" />
        </Pressable>
      </View>

      <View style={s.quickActions}>
        <View style={s.flex}>
          <Btn
            label="Nuevo apartado"
            icon="add"
            tone="accent"
            onPress={openNew}
          />
        </View>
        <View style={s.flex}>
          <Btn
            label="Producto"
            icon="pricetag-outline"
            secondary
            onPress={openProductForm}
          />
        </View>
      </View>

      {isNewBusiness && (
        <View style={s.onboardingCard}>
          <Text style={s.heading}>Empieza en 2 pasos</Text>
          <Text style={s.caption}>
            Lleva el control de tus ventas por apartado sin cuadernos ni
            enredos.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={openProductForm}
            style={({ pressed }) => [s.stepRow, pressed && s.pressed]}
          >
            <View style={[s.stepDot, hasProducts && s.stepDotDone]}>
              <Icon
                name={hasProducts ? "checkmark" : "pricetag-outline"}
                size={15}
                color={hasProducts ? "#fff" : C.accent}
              />
            </View>
            <View style={s.flex}>
              <Text style={s.name}>1. Agrega tu primer producto</Text>
              <Text style={s.caption}>
                {hasProducts
                  ? `Listo · ${count(store.products.length)} producto${store.products.length !== 1 ? "s" : ""} en catálogo`
                  : "Sube una foto, precio y si es pieza única o con stock"}
              </Text>
            </View>
            <Icon name="chevron-forward" size={16} color={C.muted} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={hasProducts ? openNew : openProductForm}
            style={({ pressed }) => [s.stepRow, pressed && s.pressed]}
          >
            <View style={s.stepDot}>
              <Icon name="wallet-outline" size={15} color={C.accent} />
            </View>
            <View style={s.flex}>
              <Text style={s.name}>2. Crea tu primer apartado</Text>
              <Text style={s.caption}>
                Registra al cliente, su abono inicial y compártele el enlace
              </Text>
            </View>
            <Icon name="chevron-forward" size={16} color={C.muted} />
          </Pressable>
        </View>
      )}

      <View style={s.metrics}>
        <View style={s.metric}>
          <View style={[s.metricIcon, { backgroundColor: C.greenSoft }]}>
            <Icon name="trending-up-outline" color={C.green} size={20} />
          </View>
          <Text style={s.metricLabel}>Recibido hoy</Text>
          <Text
            style={[
              s.metricValue,
              { fontSize: fitFontSize(collectedLabel, 24, 9, 16) },
            ]}
          >
            {collectedLabel}
          </Text>
          <Text style={s.metricNote}>Abonos de este día</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={openReady}
          style={({ pressed }) => [s.metric, pressed && s.pressed]}
        >
          <View style={[s.metricIcon, { backgroundColor: C.accentSoft }]}>
            <Icon name="bag-check-outline" color={C.accent} size={20} />
          </View>
          <Text style={s.metricLabel}>Listos para entregar</Text>
          <Text style={s.metricValue}>{count(overview.ready.length)}</Text>
          <Text style={s.metricNote}>Pagados por completo</Text>
        </Pressable>
      </View>

      {overview.ready.length > 0 && (
        <View style={s.panel}>
          <View style={s.panelHead}>
            <Text style={s.heading}>Listos para entregar</Text>
            <StatusPill label={count(overview.ready.length)} tone="green" />
          </View>
          {readyPreview.map((item, idx) => {
            const product = products.get(item.productId);
            return (
              <Pressable
                accessibilityRole="button"
                key={item.id}
                onPress={() => openDetail(item.id)}
                style={({ pressed }) => [
                  s.row,
                  idx === readyPreview.length - 1 &&
                    hiddenReady === 0 &&
                    s.rowLast,
                  pressed && s.pressed,
                ]}
              >
                <ProductImage uri={product?.image} style={s.thumb} />
                <View style={s.flex}>
                  <Text style={s.name} numberOfLines={2}>
                    {item.client}
                  </Text>
                  <Text style={s.caption} numberOfLines={1}>
                    {product?.name ?? MISSING_PRODUCT}
                  </Text>
                </View>
                <StatusPill label="Pagado" tone="green" />
                <Icon name="chevron-forward" size={15} color={C.muted} />
              </Pressable>
            );
          })}
          {hiddenReady > 0 && (
            <Pressable
              accessibilityRole="button"
              onPress={openReady}
              style={({ pressed }) => [s.moreLink, pressed && s.pressed]}
            >
              <Text style={s.moreText}>
                Ver todos ({count(overview.ready.length)})
              </Text>
              <Icon name="arrow-forward" size={15} color={C.accent} />
            </Pressable>
          )}
        </View>
      )}

      {!isNewBusiness && (
        <>
          <View style={s.panel}>
            <View style={s.panelHead}>
              <Text style={s.heading}>Próximas entregas</Text>
              <Text style={s.sectionNote}>AGENDA</Text>
            </View>
            {overview.upcoming.length === 0 ? (
              <Text style={s.empty}>Sin entregas programadas.</Text>
            ) : (
              overview.upcoming.map((item, idx) => {
                const product = products.get(item.productId);
                const overdue = isOverdue(item, day);
                return (
                  <Pressable
                    accessibilityRole="button"
                    key={item.id}
                    onPress={() => openDetail(item.id)}
                    style={({ pressed }) => [
                      s.row,
                      idx === overview.upcoming.length - 1 && s.rowLast,
                      pressed && s.pressed,
                    ]}
                  >
                    <ProductImage uri={product?.image} style={s.thumb} />
                    <View style={s.flex}>
                      <Text style={s.name} numberOfLines={2}>
                        {item.client}
                      </Text>
                      <Text
                        style={[s.caption, overdue && s.dueOverdue]}
                        numberOfLines={1}
                      >
                        {overdue
                          ? `Vencido · ${product?.name ?? MISSING_PRODUCT}`
                          : (product?.name ?? MISSING_PRODUCT)}
                      </Text>
                    </View>
                    <Text style={[s.due, overdue && s.dueOverdue]}>
                      {dateLabel(item.due)}
                    </Text>
                    <Icon name="chevron-forward" size={15} color={C.muted} />
                  </Pressable>
                );
              })
            )}
          </View>

          <View style={s.panel}>
            <View style={s.panelHead}>
              <Text style={s.heading}>Últimos abonos</Text>
              <Text style={s.sectionNote}>MOVIMIENTOS</Text>
            </View>
            {overview.recentPayments.length === 0 ? (
              <Text style={s.empty}>Aún no hay abonos registrados.</Text>
            ) : (
              overview.recentPayments.map((payment, idx) => (
                <Pressable
                  accessibilityRole="button"
                  key={`${payment.reservationId}-${payment.id}`}
                  onPress={() => openDetail(payment.reservationId)}
                  style={({ pressed }) => [
                    s.row,
                    idx === overview.recentPayments.length - 1 && s.rowLast,
                    pressed && s.pressed,
                  ]}
                >
                  <View style={s.paymentDot}>
                    <Icon name="arrow-down" size={14} color={C.green} />
                  </View>
                  <View style={s.flex}>
                    <Text style={s.name} numberOfLines={2}>
                      {payment.client}
                    </Text>
                    <Text style={s.caption}>{dateLabel(payment.date)}</Text>
                  </View>
                  <Text style={s.payment}>+{money(payment.amount)}</Text>
                </Pressable>
              ))
            )}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40, gap: 18 },
  masthead: { gap: 4 },
  store: { fontSize: 16, fontWeight: "700", color: C.dark },
  date: { fontSize: 13, color: C.secondary },
  balanceBlock: {
    backgroundColor: C.dark,
    borderRadius: 20,
    padding: 22,
    gap: 14,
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
    backgroundColor: C.darkSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  label: { fontSize: 15, fontWeight: "500", color: "#DCE3CF", flex: 1 },
  balance: {
    fontSize: 44,
    fontWeight: "600",
    letterSpacing: -1.8,
    color: "#fff",
    fontVariant: ["tabular-nums"],
  },
  activeLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderColor: C.darkSoft,
    minHeight: 36,
  },
  linkText: { fontSize: 14, fontWeight: "500", color: "#DCE3CF", flex: 1 },
  quickActions: { flexDirection: "row", gap: 10 },
  onboardingCard: {
    backgroundColor: C.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 18,
    gap: 12,
    ...cardElevation,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 14,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.borderSubtle,
  },
  stepDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: C.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  stepDotDone: { backgroundColor: C.green },
  metrics: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  metric: {
    flexGrow: 1,
    flexBasis: 140,
    minWidth: 0,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 18,
    padding: 16,
    gap: 6,
    ...cardElevation,
  },
  metricIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  metricLabel: { fontSize: 12, fontWeight: "600", color: C.secondary },
  metricValue: {
    fontSize: 24,
    fontWeight: "700",
    letterSpacing: -0.6,
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  metricNote: { fontSize: 12, color: C.secondary },
  panel: {
    backgroundColor: C.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 6,
    ...cardElevation,
  },
  panelHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderColor: C.borderSubtle,
    gap: 10,
  },
  heading: {
    fontSize: 16,
    fontWeight: "700",
    color: C.dark,
    letterSpacing: -0.2,
  },
  sectionNote: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
    color: C.muted,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: C.borderSubtle,
  },
  rowLast: { borderBottomWidth: 0 },
  pressed: { opacity: 0.65 },
  thumb: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: C.wash,
  },
  paymentDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: C.greenSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  flex: { flex: 1, gap: 3, minWidth: 0 },
  name: { fontSize: 15, fontWeight: "600", color: C.dark },
  caption: { fontSize: 12, color: C.secondary },
  due: { fontSize: 13, fontWeight: "600", color: C.dark },
  dueOverdue: { color: C.danger },
  moreLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 14,
    minHeight: 44,
  },
  moreText: { fontSize: 14, fontWeight: "600", color: C.accent },
  payment: {
    fontSize: 15,
    fontWeight: "700",
    color: C.green,
    fontVariant: ["tabular-nums"],
  },
  empty: {
    paddingVertical: 18,
    fontSize: 14,
    color: C.secondary,
  },
});
