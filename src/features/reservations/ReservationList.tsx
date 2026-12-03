import { useCallback, useDeferredValue, useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Btn, Icon } from "../../components/ui";
import {
  RESERVATION_FILTERS,
  filterReservations,
  type ReservationFilter,
} from "../../domain/reservations";
import type { Reservation } from "../../domain/types";
import { selectionFeedback } from "../../services/feedback";
import { useProductIndex, useStore } from "../../state/StoreProvider";
import { C } from "../../theme";
import { ReservationRow } from "./ReservationRow";
const keyExtractor = (item: Reservation) => item.id;
export function ReservationList({
  openNew,
  onSelect,
}: {
  openNew: () => void;
  onSelect: (id: string) => void;
}) {
  const { reservations } = useStore();
  const products = useProductIndex();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ReservationFilter>("En curso");
  const deferredQuery = useDeferredValue(query);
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
      contentInsetAdjustmentBehavior="automatic"
      keyboardDismissMode="interactive"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={s.content}
      initialNumToRender={12}
      maxToRenderPerBatch={12}
      windowSize={7}
      ListHeaderComponent={
        <View style={s.header}>
          <Text style={s.emptyText}>
            Consulta un apartado para registrar abonos, ver el saldo o confirmar
            la entrega.
          </Text>
          <Btn label="Crear apartado" icon="add" onPress={openNew} />
          <View style={s.search}>
            <Icon name="search" size={19} />
            <TextInput
              accessibilityLabel="Buscar apartados"
              value={query}
              onChangeText={setQuery}
              placeholder="Cliente o producto"
              placeholderTextColor="#96998D"
              style={s.input}
              returnKeyType="search"
              clearButtonMode="while-editing"
            />
            {query.length > 0 && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Limpiar búsqueda"
                hitSlop={12}
                onPress={() => setQuery("")}
              >
                <Icon name="close-circle" size={18} />
              </Pressable>
            )}
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.filters}
          >
            {RESERVATION_FILTERS.map((value) => (
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: filter === value }}
                key={value}
                onPress={() => {
                  if (filter !== value) {
                    selectionFeedback();
                    setFilter(value);
                  }
                }}
                style={[s.filter, filter === value && s.selected]}
              >
                <Text
                  style={[s.filterText, filter === value && s.selectedText]}
                >
                  {value}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          <Text style={s.count}>
            {filtered.length} apartado{filtered.length !== 1 ? "s" : ""}
          </Text>
        </View>
      }
      renderItem={renderReservation}
      ListEmptyComponent={
        <View style={s.empty}>
          <Text style={s.emptyTitle}>Nada por aquí todavía</Text>
          <Text style={s.emptyText}>
            Prueba otro filtro o crea un apartado.
          </Text>
          <Btn label="Nuevo apartado" icon="add" onPress={openNew} />
        </View>
      }
    />
  );
}
const s = StyleSheet.create({
  content: { padding: 24, paddingTop: 12, paddingBottom: 32 },
  header: { gap: 16, paddingBottom: 4 },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: C.wash,
    borderRadius: 6,
    paddingHorizontal: 12,
    minHeight: 46,
  },
  input: { flex: 1, fontSize: 17, color: C.dark, paddingVertical: 10 },
  filters: { gap: 24, borderBottomWidth: 1, borderColor: C.border },
  filter: {
    paddingHorizontal: 0,
    paddingVertical: 12,
    minHeight: 44,
    justifyContent: "center",
    borderBottomWidth: 2,
    borderColor: "transparent",
  },
  selected: { borderColor: C.dark },
  filterText: { fontSize: 14, color: C.secondary, fontWeight: "500" },
  selectedText: { color: C.dark, fontWeight: "600" },
  count: { fontSize: 13, color: C.secondary },
  empty: { paddingVertical: 48, gap: 18, alignItems: "center" },
  emptyTitle: { fontSize: 19, fontWeight: "600", color: C.dark },
  emptyText: { fontSize: 15, color: C.secondary, textAlign: "center" },
});
