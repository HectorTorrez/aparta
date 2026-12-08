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
import { ActionRow, RowSeparator } from "../components/ActionRow";
import {
  QueryErrorState,
  QueryLoadingState,
  QuerySyncBanner,
} from "../components/QueryState";
import { Btn, Icon, ProgressFill } from "../components/ui";
import { getOverview } from "../domain/overview";
import { balance } from "../domain/reservations";
import type { ProductIndex, Reservation, Store } from "../domain/types";
import { EMPTY_CLIENTS } from "../queries/clientQueries";
import {
  EMPTY_PRODUCTS,
  useProductIndex,
  useProductsQuery,
} from "../queries/productQueries";
import { EMPTY_PROFILE, useProfileQuery } from "../queries/profileQueries";
import {
  classifyQueryState,
  combineQueryStates,
} from "../queries/queryState";
import {
  EMPTY_RESERVATIONS,
  useMarkDeliveredMutation,
  useReservationsQuery,
} from "../queries/reservationQueries";
import { successFeedback } from "../services/feedback";
import { openWhatsAppReminder } from "../services/whatsapp";
import { useFixture } from "../state/fixtureMode";
import { useThemeColors, useThemedStyles } from "../state/ThemeProvider";
import { useNotify } from "../state/ToastProvider";
import { TAB_BAR_CLEARANCE, type ThemeColors } from "../theme";
import { dateLabel, today, weekdayLabel } from "../utils/dates";
import { count, fitFontSize, money } from "../utils/format";

const MISSING_PRODUCT = "Producto no disponible";

const openDetail = (id: string) =>
  router.push({ pathname: "/detail", params: { id } });
const openPayment = (id: string) =>
  router.push({ pathname: "/pay", params: { id } });
const openReservations = () => router.navigate("/apartados");
const openReady = () =>
  router.navigate({ pathname: "/apartados", params: { filter: "Pagados" } });
const openNew = () => router.push("/new");
const openProductForm = () => router.push("/product");

const productName = (products: ProductIndex, item: Reservation) =>
  products.get(item.productId)?.name ?? MISSING_PRODUCT;

export function SummaryScreen() {
  const fixture = useFixture();
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const profileQuery = useProfileQuery();
  const productsQuery = useProductsQuery();
  const reservationsQuery = useReservationsQuery();
  const products = useProductIndex();
  const markDeliveredMutation = useMarkDeliveredMutation();
  const notify = useNotify();
  const [refreshing, setRefreshing] = useState(false);
  const day = today();

  const profile = profileQuery.data ?? EMPTY_PROFILE;
  const productList = productsQuery.data ?? EMPTY_PRODUCTS;
  const reservationList = reservationsQuery.data ?? EMPTY_RESERVATIONS;

  const store = useMemo<Store>(
    () => ({
      name: profile.name,
      owner: profile.owner,
      clients: EMPTY_CLIENTS,
      products: productList,
      reservations: reservationList,
    }),
    [profile.name, profile.owner, productList, reservationList],
  );

  const overview = useMemo(() => getOverview(store, day), [store, day]);
  const isNewBusiness = store.reservations.length === 0;
  const pendingLabel = money(overview.pending);
  const totalExpected = overview.pending + overview.collected;
  const collectedRatio =
    totalExpected > 0 ? overview.collected / totalExpected : 0;
  const byId = useMemo(
    () => new Map(store.reservations.map((item) => [item.id, item])),
    [store.reservations],
  );

  const combined = combineQueryStates([
    profileQuery,
    productsQuery,
    reservationsQuery,
  ]);
  const hasData =
    profileQuery.data !== undefined &&
    productsQuery.data !== undefined &&
    reservationsQuery.data !== undefined;
  const queryState = classifyQueryState(combined, {
    hasData,
    isEmpty: isNewBusiness,
    fallbackError: "No pudimos cargar el resumen de tu negocio.",
    ignoreStale: fixture !== "real",
  });

  const refetchAll = useCallback(async () => {
    await Promise.all([
      profileQuery.refetch(),
      productsQuery.refetch(),
      reservationsQuery.refetch(),
    ]);
  }, [profileQuery, productsQuery, reservationsQuery]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetchAll();
    } finally {
      setRefreshing(false);
    }
  }, [refetchAll]);

  const deliver = useCallback(
    (id: string) => {
      markDeliveredMutation.mutate({ reservationId: id });
      successFeedback();
      notify("Entrega registrada.");
    },
    [markDeliveredMutation, notify],
  );

  const remind = useCallback(
    async (id: string) => {
      const reservation = byId.get(id);
      if (!reservation) return;
      try {
        const opened = await openWhatsAppReminder(
          store.name || "Mi negocio",
          reservation,
          products.get(reservation.productId),
        );
        if (!opened) {
          notify("Este apartado no tiene WhatsApp registrado.", "error");
          openDetail(id);
        }
      } catch {
        notify("No pudimos abrir WhatsApp en este dispositivo.", "error");
      }
    },
    [byId, notify, products, store.name],
  );

  const handleRemind = useCallback(
    (id: string) => void remind(id),
    [remind],
  );

  if (queryState.view === "loading") {
    return <QueryLoadingState label="Cargando resumen..." />;
  }

  if (queryState.view === "error") {
    return (
      <QueryErrorState
        message={
          queryState.errorMessage ??
          "No pudimos cargar el resumen de tu negocio."
        }
        onRetry={() => void refetchAll()}
      />
    );
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={s.content}
      style={s.screen}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void handleRefresh()}
          tintColor={colors.accent}
        />
      }
    >
      <QuerySyncBanner
        banner={queryState.banner}
        onRefresh={() => void refetchAll()}
      />
      <Text style={s.date}>{weekdayLabel(new Date())}</Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Por cobrar ${pendingLabel}. Ver apartados`}
        onPress={openReservations}
        style={({ pressed }) => [s.cashCard, pressed && s.cardPressed]}
      >
        <View style={s.cashTop}>
          <Text style={s.cashMeta} numberOfLines={1}>
            {store.name || "Mi negocio"}
          </Text>
          <Text style={s.cashCount} numberOfLines={1}>
            {count(overview.activeCount)} activo
            {overview.activeCount !== 1 ? "s" : ""}
          </Text>
        </View>
        <View style={s.cashBottom}>
          <Text style={s.cashLabel}>Por cobrar</Text>
          <View style={s.cashRow}>
            <Text
              style={[
                s.cashAmount,
                { fontSize: fitFontSize(pendingLabel, 40, 10, 24) },
              ]}
            >
              {pendingLabel}
            </Text>
            {overview.todayCollected > 0 && (
              <Text style={s.cashToday}>
                +{money(overview.todayCollected)} hoy
              </Text>
            )}
          </View>
          <View style={s.cashTrack}>
            <ProgressFill ratio={collectedRatio} color="#fff" />
          </View>
        </View>
      </Pressable>

      {isNewBusiness ? (
        <View style={s.empty}>
          <Text style={s.sectionTitle}>Empieza en 2 pasos</Text>
          <Text style={s.emptyText}>
            Agrega tu primer producto y luego crea un apartado con el anticipo
            de tu cliente.
          </Text>
          <View style={s.emptyButtons}>
            <Btn
              label={
                store.products.length > 0
                  ? "Crear primer apartado"
                  : "Agregar un producto"
              }
              onPress={store.products.length > 0 ? openNew : openProductForm}
            />
          </View>
        </View>
      ) : (
        <>
          {overview.ready.length > 0 && (
            <Section
              title="Para entregar"
              note={`${count(overview.ready.length)} pagado${overview.ready.length !== 1 ? "s" : ""}`}
              onNote={openReady}
            >
              {overview.ready.slice(0, 4).map((item, index) => (
                <View key={item.id}>
                  {index > 0 && <RowSeparator />}
                  <ActionRow
                    id={item.id}
                    title={item.client}
                    detail={productName(products, item)}
                    image={products.get(item.productId)?.image}
                    actionLabel="Entregar"
                    onOpen={openDetail}
                    onAction={deliver}
                  />
                </View>
              ))}
            </Section>
          )}

          {overview.overdue.length > 0 && (
            <Section
              title="Cobros vencidos"
              note={count(overview.overdue.length)}
            >
              {overview.overdue.slice(0, 4).map((item, index) => (
                <View key={item.id}>
                  {index > 0 && <RowSeparator />}
                  <ActionRow
                    id={item.id}
                    title={item.client}
                    detail={`Debe ${money(balance(item))} · venció el ${dateLabel(item.due)}`}
                    image={products.get(item.productId)?.image}
                    actionLabel="Cobrar"
                    danger
                    onOpen={openDetail}
                    onAction={handleRemind}
                  />
                </View>
              ))}
            </Section>
          )}

          <Section
            title="Próximas entregas"
            note="Ver todo"
            onNote={openReservations}
          >
            {overview.nextDeliveries.length === 0 ? (
              <Text style={s.emptyText}>Sin entregas programadas.</Text>
            ) : (
              overview.nextDeliveries.map((item, index) => (
                <View key={item.id}>
                  {index > 0 && <RowSeparator />}
                  <ActionRow
                    id={item.id}
                    title={item.client}
                    detail={`${productName(products, item)} · ${dateLabel(item.due)}`}
                    image={products.get(item.productId)?.image}
                    actionLabel="Abonar"
                    onOpen={openDetail}
                    onAction={openPayment}
                  />
                </View>
              ))
            )}
          </Section>
        </>
      )}
    </ScrollView>
  );
}

function Section({
  title,
  note,
  onNote,
  children,
}: {
  title: string;
  note?: string;
  onNote?: () => void;
  children: React.ReactNode;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  return (
    <View style={s.section}>
      <View style={s.sectionHead}>
        <Text style={s.sectionTitle} accessibilityRole="header">
          {title}
        </Text>
        {note &&
          (onNote ? (
            <Pressable
              accessibilityRole="button"
              hitSlop={10}
              onPress={onNote}
              style={({ pressed }) => [s.noteRow, pressed && s.cardPressed]}
            >
              <Text style={[s.note, s.noteLink]}>{note}</Text>
              <Icon name="chevron-forward" size={14} color={colors.accent} />
            </Pressable>
          ) : (
            <Text style={s.note}>{note}</Text>
          ))}
      </View>
      {children}
    </View>
  );
}

const createStyles = (C: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
  screen: { backgroundColor: C.surface },
  content: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: TAB_BAR_CLEARANCE,
    gap: 24,
  },
  date: {
    fontSize: 15,
    fontWeight: "500",
    letterSpacing: -0.2,
    color: C.secondary,
    marginBottom: -8,
  },
  cashCard: {
    minHeight: 196,
    borderRadius: 22,
    padding: 20,
    backgroundColor: C.accentSolid,
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.2)",
    boxShadow: isDark
      ? "0 10px 24px rgba(3, 105, 161, 0.32)"
      : "0 10px 24px rgba(10, 124, 110, 0.25)",
  },
  cardPressed: { opacity: 0.85 },
  cashTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  cashMeta: {
    fontSize: 15,
    fontWeight: "600",
    color: "rgba(255, 255, 255, 0.8)",
    flexShrink: 1,
    minWidth: 0,
  },
  cashCount: {
    fontSize: 15,
    fontWeight: "600",
    color: "rgba(255, 255, 255, 0.8)",
    flexShrink: 0,
    fontVariant: ["tabular-nums"],
  },
  cashBottom: { gap: 2 },
  cashLabel: {
    fontSize: 13,
    fontWeight: "500",
    color: "rgba(255, 255, 255, 0.7)",
  },
  cashRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 8,
  },
  cashAmount: {
    flexShrink: 1,
    fontWeight: "700",
    letterSpacing: -1.4,
    color: "#fff",
    fontVariant: ["tabular-nums"],
  },
  cashToday: {
    fontSize: 15,
    fontWeight: "600",
    color: "#fff",
    paddingBottom: 6,
    fontVariant: ["tabular-nums"],
  },
  cashTrack: {
    height: 5,
    borderRadius: 3,
    marginTop: 12,
    backgroundColor: "rgba(255, 255, 255, 0.25)",
    overflow: "hidden",
  },
  section: { gap: 2 },
  sectionHead: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 12,
    paddingBottom: 6,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.6,
    color: C.dark,
  },
  noteRow: { flexDirection: "row", alignItems: "center", gap: 2 },
  note: { fontSize: 15, fontWeight: "500", color: C.secondary },
  noteLink: { color: C.accent },
  empty: { gap: 10 },
  emptyText: { fontSize: 15, lineHeight: 21, color: C.secondary },
  emptyButtons: { paddingTop: 6 },
  });
