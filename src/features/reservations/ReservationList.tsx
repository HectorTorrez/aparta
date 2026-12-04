import { useCallback, useDeferredValue, useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Btn, Chip, Icon } from "../../components/ui";
import {
  RESERVATION_FILTERS,
  countReservationsByFilter,
  filterReservations,
  isReservationFilter,
  type ReservationFilter,
} from "../../domain/reservations";
import type { Reservation } from "../../domain/types";
import { selectionFeedback } from "../../services/feedback";
import {
  useProductIndex,
  useStore,
  useStoreActions,
} from "../../state/StoreProvider";
import { C } from "../../theme";
import { count } from "../../utils/format";
import { ReservationRow } from "./ReservationRow";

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
  const { reservations } = useStore();
  const products = useProductIndex();
  const actions = useStoreActions();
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

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await actions.refresh();
    } finally {
      setRefreshing(false);
    }
  }, [actions]);

  const counts = useMemo(
    () => countReservationsByFilter(reservations),
    [reservations],
  );
  const filtered = useMemo(
    () => filterReservations(reservations, products, filter, deferredQuery),
    [reservations, products, filter, deferredQuery],
  );
  const renderReservation = useCallback(
    ({ item }: { item: Reservation }) => (
      <ReservationRow
        item={item}
        product={products.get(item.productId)}
        onSelect={onSelect}
      />
    ),
    [products, onSelect],
  );

  return (
    <FlatList
      data={filtered}
      keyExtractor={keyExtractor}
      contentInsetAdjustmentBehavior="never"
      keyboardDismissMode="interactive"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={s.content}
      initialNumToRender={12}
      maxToRenderPerBatch={12}
      windowSize={7}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void handleRefresh()}
          tintColor={C.accent}
        />
      }
      ListHeaderComponent={
        <View style={s.header}>
          <Btn
            label="Crear apartado"
            icon="add"
            tone="accent"
            onPress={openNew}
          />
          <View style={s.search}>
            <Icon name="search-outline" size={18} color={C.muted} />
            <TextInput
              accessibilityLabel="Buscar apartados"
              value={query}
              onChangeText={setQuery}
              placeholder="Buscar por cliente, producto o folio…"
              placeholderTextColor="#96998D"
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
                <Icon name="close-circle" size={18} color={C.muted} />
              </Pressable>
            )}
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.filters}
          >
            {RESERVATION_FILTERS.map((value) => (
              <Chip
                key={value}
                label={`${value} (${count(counts[value])})`}
                selected={filter === value}
                onPress={() => {
                  if (filter !== value) {
                    selectionFeedback();
                    setFilter(value);
                  }
                }}
              />
            ))}
          </ScrollView>
          <Text style={s.count}>
            Mostrando {count(filtered.length)} apartado
            {filtered.length !== 1 ? "s" : ""}
          </Text>
        </View>
      }
      renderItem={renderReservation}
      ListEmptyComponent={
        <View style={s.empty}>
          <View style={s.emptyIcon}>
            <Icon name="wallet-outline" size={26} color={C.accent} />
          </View>
          <Text style={s.emptyTitle}>Nada por aquí todavía</Text>
          <Text style={s.emptyText}>
            Prueba otro filtro o crea un apartado nuevo.
          </Text>
          <Btn label="Nuevo apartado" icon="add" onPress={openNew} />
        </View>
      }
    />
  );
}

const s = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 36 },
  header: { gap: 14, paddingBottom: 12 },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 46,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: C.dark,
    paddingVertical: 10,
    outlineWidth: 0,
  },
  filters: { gap: 8 },
  count: { fontSize: 12, fontWeight: "600", color: C.secondary },
  empty: { paddingVertical: 44, gap: 12, alignItems: "center" },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: C.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: C.dark },
  emptyText: { fontSize: 14, color: C.secondary, textAlign: "center" },
});
