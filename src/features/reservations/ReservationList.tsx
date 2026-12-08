import { useCallback, useDeferredValue, useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { ChipList } from "../../components/ChipList";
import {
  QueryErrorState,
  QueryLoadingState,
  QuerySyncBanner,
} from "../../components/QueryState";
import { Btn, Icon } from "../../components/ui";
import {
  RESERVATION_FILTERS,
  countReservationsByFilter,
  filterReservations,
  isReservationFilter,
  totalBalance,
  type ReservationFilter,
} from "../../domain/reservations";
import type { Reservation } from "../../domain/types";
import { useProductIndex } from "../../queries/productQueries";
import { classifyQueryState } from "../../queries/queryState";
import {
  EMPTY_RESERVATIONS,
  useReservationsQuery,
} from "../../queries/reservationQueries";
import { useFixture } from "../../state/fixtureMode";
import { useThemeColors, useThemedStyles } from "../../state/ThemeProvider";
import { TAB_BAR_CLEARANCE, type ThemeColors } from "../../theme";
import { today } from "../../utils/dates";
import { count, money } from "../../utils/format";
import { WalletCard } from "./WalletCard";

const keyExtractor = (item: Reservation) => item.id;

export function ReservationList({
  openNew,
  onSelect,
  requestedFilter,
}: {
  openNew: () => void;
  onSelect: (id: string) => void;
  requestedFilter?: string;
}) {
  const fixture = useFixture();
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const reservationsQuery = useReservationsQuery();
  const reservations = reservationsQuery.data ?? EMPTY_RESERVATIONS;
  const products = useProductIndex();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ReservationFilter>(
    isReservationFilter(requestedFilter) ? requestedFilter : "En curso",
  );
  const [appliedRequest, setAppliedRequest] = useState(requestedFilter);
  if (requestedFilter !== appliedRequest) {
    setAppliedRequest(requestedFilter);
    if (isReservationFilter(requestedFilter)) setFilter(requestedFilter);
  }
  const [refreshing, setRefreshing] = useState(false);
  const deferredQuery = useDeferredValue(query);
  const day = today();

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await reservationsQuery.refetch();
    } finally {
      setRefreshing(false);
    }
  }, [reservationsQuery]);

  const counts = useMemo(
    () => countReservationsByFilter(reservations),
    [reservations],
  );
  const filterLabel = useCallback(
    (value: ReservationFilter) => `${value} ${count(counts[value])}`,
    [counts],
  );
  const owed = useMemo(() => totalBalance(reservations), [reservations]);
  const filtered = useMemo(
    () => filterReservations(reservations, products, filter, deferredQuery),
    [reservations, products, filter, deferredQuery],
  );
  const lastIndex = filtered.length - 1;
  const renderReservation = useCallback(
    ({ item, index }: { item: Reservation; index: number }) => (
      <WalletCard
        item={item}
        product={products.get(item.productId)}
        today={day}
        stacked={index < lastIndex}
        onSelect={onSelect}
      />
    ),
    [products, onSelect, day, lastIndex],
  );

  const queryState = classifyQueryState(reservationsQuery, {
    hasData: reservationsQuery.data !== undefined,
    isEmpty: filtered.length === 0,
    fallbackError: "No pudimos cargar tus apartados.",
    ignoreStale: fixture !== "real",
  });

  if (queryState.view === "loading") {
    return <QueryLoadingState label="Cargando apartados..." />;
  }

  if (queryState.view === "error") {
    return (
      <QueryErrorState
        message={
          queryState.errorMessage ?? "No pudimos cargar tus apartados."
        }
        onRetry={() => void reservationsQuery.refetch()}
      />
    );
  }

  return (
    <FlatList
      data={filtered}
      keyExtractor={keyExtractor}
      style={s.screen}
      contentInsetAdjustmentBehavior="automatic"
      keyboardDismissMode="interactive"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={s.content}
      initialNumToRender={14}
      maxToRenderPerBatch={14}
      windowSize={9}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void handleRefresh()}
          tintColor={colors.accent}
        />
      }
      ListHeaderComponent={
        <View style={s.header}>
          <QuerySyncBanner
            banner={queryState.banner}
            onRefresh={() => void reservationsQuery.refetch()}
          />
          <Text style={s.summary}>
            {count(counts["En curso"])} activo
            {counts["En curso"] !== 1 ? "s" : ""} · te deben {money(owed)}
          </Text>
          <View style={s.search}>
            <Icon name="search" size={17} color={colors.muted} />
            <TextInput
              accessibilityLabel="Buscar apartados"
              value={query}
              onChangeText={setQuery}
              placeholder="Buscar cliente, producto o folio"
              placeholderTextColor={colors.muted}
              style={s.input}
              returnKeyType="search"
            />
            {query.length > 0 && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Limpiar búsqueda"
                hitSlop={12}
                onPress={() => setQuery("")}
              >
                <Icon name="close-circle" size={17} color={colors.muted} />
              </Pressable>
            )}
          </View>
          <ChipList
            options={RESERVATION_FILTERS}
            selected={filter}
            onSelect={setFilter}
            labelFor={filterLabel}
            contentContainerStyle={s.filters}
          />
        </View>
      }
      renderItem={renderReservation}
      ListEmptyComponent={
        <View style={s.empty}>
          <View style={s.ghostStack}>
            <View style={[s.ghost, s.ghostBack]} />
            <View style={[s.ghost, s.ghostMiddle]} />
            <View style={[s.ghost, s.ghostFront]}>
              <View style={s.ghostPlus}>
                <Icon name="add" size={24} color={colors.accent} />
              </View>
            </View>
          </View>
          <Text style={s.emptyTitle}>
            {reservations.length === 0
              ? "Aún no tienes apartados"
              : "Nada por aquí"}
          </Text>
          <Text style={s.emptyText}>
            {reservations.length === 0
              ? "Cada apartado aparece aquí como una tarjeta. Registra el anticipo y comparte el resumen con tu cliente."
              : "Prueba otro filtro o busca con otras palabras."}
          </Text>
          <View style={s.emptyButton}>
            <Btn label="Crear apartado" onPress={openNew} />
          </View>
        </View>
      }
    />
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
  screen: { backgroundColor: C.surface },
  content: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: TAB_BAR_CLEARANCE,
  },
  header: { gap: 12, paddingBottom: 16, paddingHorizontal: 4 },
  summary: {
    fontSize: 15,
    fontWeight: "500",
    letterSpacing: -0.2,
    color: C.secondary,
  },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: C.fill,
    borderRadius: 10,
    paddingHorizontal: 10,
    minHeight: 38,
  },
  input: {
    flex: 1,
    fontSize: 17,
    letterSpacing: -0.4,
    color: C.dark,
    paddingVertical: 8,
    outlineWidth: 0,
  },
  filters: { gap: 8 },
  empty: { paddingTop: 8, gap: 8, alignItems: "center" },
  ghostStack: { width: "100%", height: 220 },
  ghost: {
    position: "absolute",
    height: 130,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: C.tertiary,
  },
  ghostBack: { top: 10, left: 12, right: 12 },
  ghostMiddle: { top: 50, left: 24, right: 24 },
  ghostFront: {
    top: 90,
    left: 36,
    right: 36,
    backgroundColor: C.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  ghostPlus: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: C.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.6,
    color: C.dark,
  },
  emptyText: {
    fontSize: 17,
    lineHeight: 23,
    letterSpacing: -0.3,
    color: C.secondary,
    textAlign: "center",
    paddingHorizontal: 12,
  },
  emptyButton: { alignSelf: "stretch", paddingTop: 16 },
  });
