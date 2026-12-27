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
  filterReservations,
  type ReservationFilter,
} from "../../domain/reservations";
import type { Reservation } from "../../domain/types";
import { useProductIndex } from "../../queries/productQueries";
import { classifyQueryState } from "../../queries/queryState";
import {
  EMPTY_RESERVATIONS,
  useReservationsQuery,
} from "../../queries/reservationQueries";
import { useThemeColors, useThemedStyles } from "../../state/ThemeProvider";
import { TAB_BAR_CLEARANCE, type ThemeColors } from "../../theme";
import { today } from "../../utils/dates";
import { WalletCard } from "./WalletCard";

const keyExtractor = (item: Reservation) => item.id;

export function ReservationList({
  openNew,
  onSelect,
  filter,
  onFilterChange,
}: {
  openNew: () => void;
  onSelect: (id: string) => void;
  filter: ReservationFilter;
  onFilterChange: (filter: ReservationFilter) => void;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const reservationsQuery = useReservationsQuery();
  const reservations = reservationsQuery.data ?? EMPTY_RESERVATIONS;
  const products = useProductIndex();
  const [query, setQuery] = useState("");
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
  });

  if (queryState.view === "loading") {
    return (
      <QueryLoadingState
        variant="reservations"
        label="Cargando apartados..."
      />
    );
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
          {reservations.length > 0 && (
            <>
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
                onSelect={onFilterChange}
                contentContainerStyle={s.filters}
              />
            </>
          )}
        </View>
      }
      renderItem={renderReservation}
      ListEmptyComponent={
        <View style={s.empty}>
          <Text style={s.emptyTitle}>
            {reservations.length === 0
              ? "Aún no tienes apartados"
              : "Sin resultados"}
          </Text>
          <Text style={s.emptyText}>
            {reservations.length === 0
              ? "Lleva la cuenta de cada abono y comparte el saldo con tu cliente."
              : "Prueba otro filtro u otra búsqueda."}
          </Text>
          {reservations.length === 0 && (
            <View style={s.emptyButton}>
              <Btn label="Crear apartado" onPress={openNew} />
            </View>
          )}
        </View>
      }
    />
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
  screen: { backgroundColor: C.bg },
  content: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: TAB_BAR_CLEARANCE,
  },
  header: { gap: 12, paddingBottom: 16, paddingHorizontal: 4 },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 42,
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
  empty: { paddingTop: 40, gap: 8, alignItems: "center" },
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
