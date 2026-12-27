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
  createCSSAnimatedComponent,
  useReducedMotion,
} from "react-native-reanimated";
import { ActionRow, RowSeparator } from "../components/ActionRow";
import { EASE_OUT_CSS } from "../components/motion";
import {
  QueryErrorState,
  QueryLoadingState,
  QuerySyncBanner,
} from "../components/QueryState";
import { RollingMoney } from "../components/RollingMoney";
import { TiltCard3D } from "../components/TiltCard3D";
import { Btn, Icon } from "../components/ui";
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
import { useThemeColors, useThemedStyles } from "../state/ThemeProvider";
import { useNotify } from "../state/ToastProvider";
import { cardElevation, FONTS, TAB_BAR_CLEARANCE, type ThemeColors } from "../theme";
import { dateLabel, longDateLabel, today } from "../utils/dates";
import { fitFontSize, money } from "../utils/format";

const AnimatedBlock = createCSSAnimatedComponent(View);

const ENTER_KEYFRAMES = {
  "0%": {
    opacity: 0,
    transform: [{ translateY: 12 }, { scale: 0.985 }],
  },
  "100%": {
    opacity: 1,
    transform: [{ translateY: 0 }, { scale: 1 }],
  },
};

const SECTION_LIMIT = 4;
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
    return <QueryLoadingState variant="summary" label="Cargando resumen..." />;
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

      {isNewBusiness ? (
        <FirstSteps hasProducts={store.products.length > 0} />
      ) : (
        <>
          <TiltCard3D
            accessibilityLabel={`Por cobrar ${pendingLabel}. Ver apartados`}
            onPress={openReservations}
            maxTilt={8}
            style={s.heroBlock}
          >
            <View style={s.heroTop}>
              <Text style={s.heroLabel}>Por cobrar</Text>
              <Icon name="chevron-forward" size={18} color={colors.tertiary} />
            </View>
            <RollingMoney
              value={overview.pending}
              size={fitFontSize(pendingLabel, 46, 10, 28)}
              color={colors.dark}
              fractionOpacity={0.42}
            />
            {overview.todayCollected > 0 && (
              <Text style={s.heroToday}>
                Hoy cobraste {money(overview.todayCollected)}
              </Text>
            )}
          </TiltCard3D>

          {overview.ready.length > 0 && (
            <Section
              title="Para entregar"
              onSeeAll={
                overview.ready.length > SECTION_LIMIT ? openReady : undefined
              }
            >
              {overview.ready.slice(0, SECTION_LIMIT).map((item, index) => (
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
              onSeeAll={
                overview.overdue.length > SECTION_LIMIT
                  ? openReservations
                  : undefined
              }
            >
              {overview.overdue.slice(0, SECTION_LIMIT).map((item, index) => (
                <View key={item.id}>
                  {index > 0 && <RowSeparator />}
                  <ActionRow
                    id={item.id}
                    title={item.client}
                    detail={`Debe ${money(balance(item))} desde el ${dateLabel(item.due)}`}
                    image={products.get(item.productId)?.image}
                    actionLabel="Recordar"
                    danger
                    onOpen={openDetail}
                    onAction={handleRemind}
                  />
                </View>
              ))}
            </Section>
          )}

          {overview.nextDeliveries.length > 0 && (
            <Section title="Próximas entregas" onSeeAll={openReservations}>
              {overview.nextDeliveries.map((item, index) => (
                <View key={item.id}>
                  {index > 0 && <RowSeparator />}
                  <ActionRow
                    id={item.id}
                    title={item.client}
                    detail={longDateLabel(item.due)}
                    image={products.get(item.productId)?.image}
                    actionLabel="Abonar"
                    onOpen={openDetail}
                    onAction={openPayment}
                  />
                </View>
              ))}
            </Section>
          )}
        </>
      )}
    </ScrollView>
  );
}

function FirstSteps({ hasProducts }: { hasProducts: boolean }) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const steps = [
    { title: "Agrega un producto", done: hasProducts },
    { title: "Crea un apartado", done: false },
  ];
  return (
    <View style={s.emptyCard}>
      <View style={s.emptyHead}>
        <Text style={s.sectionTitle} accessibilityRole="header">
          Crea tu primer apartado
        </Text>
        <Text style={s.emptyText}>
          Aquí verás cuánto te deben y qué tienes que entregar.
        </Text>
      </View>
      <View style={s.stepsList}>
        {steps.map((step) => (
          <View key={step.title} style={s.stepRow}>
            <Icon
              name={step.done ? "checkmark-circle" : "ellipse-outline"}
              size={22}
              color={step.done ? colors.green : colors.tertiary}
            />
            <Text style={[s.stepTitle, step.done && s.stepDone]}>
              {step.title}
            </Text>
          </View>
        ))}
      </View>
      <Btn
        label={hasProducts ? "Crear apartado" : "Agregar producto"}
        onPress={hasProducts ? openNew : openProductForm}
      />
    </View>
  );
}

function Section({
  title,
  onSeeAll,
  children,
}: {
  title: string;
  onSeeAll?: () => void;
  children: React.ReactNode;
}) {
  const s = useThemedStyles(createStyles);
  const reduced = useReducedMotion();
  return (
    <AnimatedBlock
      style={[
        s.section,
        {
          animationName: reduced ? undefined : ENTER_KEYFRAMES,
          animationDuration: "280ms",
          animationTimingFunction: EASE_OUT_CSS,
          animationFillMode: "backwards",
        },
      ]}
    >
      <View style={s.sectionHead}>
        <Text style={s.sectionTitle} accessibilityRole="header">
          {title}
        </Text>
        {onSeeAll && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Ver todo en ${title}`}
            hitSlop={10}
            onPress={onSeeAll}
            style={({ pressed }) => pressed && s.pressed}
          >
            <Text style={s.seeAll}>Ver todo</Text>
          </Pressable>
        )}
      </View>
      <View style={s.sectionCard}>{children}</View>
    </AnimatedBlock>
  );
}

const createStyles = (C: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
  screen: { backgroundColor: C.bg },
  content: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: TAB_BAR_CLEARANCE,
    gap: 26,
  },
  heroBlock: {
    backgroundColor: C.surface,
    borderRadius: 22,
    padding: 20,
    gap: 6,
    ...(isDark ? {} : cardElevation),
  },
  pressed: { opacity: 0.85 },
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  heroLabel: {
    fontSize: 15,
    fontFamily: FONTS.medium,
    color: C.secondary,
  },
  heroToday: {
    fontSize: 15,
    fontFamily: FONTS.medium,
    color: C.green,
    fontVariant: ["tabular-nums"],
  },
  section: { gap: 8 },
  sectionCard: {
    backgroundColor: C.surface,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 4,
    ...(isDark ? {} : cardElevation),
  },
  sectionHead: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: FONTS.bold,
    fontWeight: "700",
    letterSpacing: -0.5,
    color: C.dark,
  },
  seeAll: { fontSize: 15, fontWeight: "500", color: C.accent },
  emptyCard: {
    backgroundColor: C.surface,
    borderRadius: 22,
    padding: 18,
    gap: 16,
    ...(isDark ? {} : cardElevation),
  },
  emptyHead: { gap: 6 },
  emptyText: { fontSize: 15, lineHeight: 21, color: C.secondary },
  stepsList: { gap: 12 },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  stepTitle: {
    fontSize: 15,
    fontWeight: "600",
    letterSpacing: -0.2,
    color: C.dark,
  },
  stepDone: { color: C.muted, textDecorationLine: "line-through" },
  });
