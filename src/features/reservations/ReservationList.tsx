import { useCallback, useState } from "react";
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
import { balance, type Reservation } from "../../data";
import { selectionFeedback } from "../../services/feedback";
import { useStore } from "../../state/StoreProvider";
import { C } from "../../theme";
import { ReservationRow } from "./ReservationRow";
const filters = ["Todos", "En curso", "Pagados", "Entregados"];
export function ReservationList({
  openNew,
  onSelect,
}: {
  openNew: () => void;
  onSelect: (id: string) => void;
}) {
  const { store } = useStore();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("En curso");
  const filtered = store.reservations.filter((item) => {
    const matches =
      filter === "Todos" ||
      (filter === "En curso"
        ? balance(item) > 0
        : filter === "Pagados"
          ? balance(item) === 0 && !item.delivered
          : !!item.delivered);
    const product = store.products.find((p) => p.id === item.productId);
    return (
      matches &&
      `${item.client} ${item.id} ${product?.name}`
        .toLowerCase()
        .includes(query.toLowerCase())
    );
  });
  const renderReservation = useCallback(
    ({ item }: { item: Reservation }) => (
      <ReservationRow
        item={item}
        product={store.products.find(
          (product) => product.id === item.productId,
        )}
        onSelect={onSelect}
      />
    ),
    [store.products, onSelect],
  );
  return (
    <FlatList
      data={filtered}
      keyExtractor={(item) => item.id}
      contentInsetAdjustmentBehavior="automatic"
      keyboardDismissMode="interactive"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={s.content}
      ItemSeparatorComponent={Separator}
      ListHeaderComponent={
        <View style={s.header}>
          <View style={s.search}>
            <Icon name="search" size={19} />
            <TextInput
              accessibilityLabel="Buscar apartados"
              value={query}
              onChangeText={setQuery}
              placeholder="Cliente o producto"
              placeholderTextColor="#9b94a5"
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
            {filters.map((value) => (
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
          <Icon name="file-tray-outline" size={40} color="#b1a2ce" />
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
function Separator() {
  return <View style={s.separator} />;
}
const s = StyleSheet.create({
  content: { padding: 20, paddingTop: 8, paddingBottom: 32 },
  header: { gap: 16, paddingBottom: 14 },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#eae8ee",
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 46,
  },
  input: { flex: 1, fontSize: 17, color: C.dark, paddingVertical: 10 },
  filters: { gap: 8 },
  filter: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 44,
    justifyContent: "center",
    borderRadius: 22,
    backgroundColor: "#eeebf4",
  },
  selected: { backgroundColor: C.purple },
  filterText: { fontSize: 14, color: "#80758f", fontWeight: "500" },
  selectedText: { color: "#fff" },
  count: { fontSize: 13, color: "#8b8396" },
  separator: { height: 12 },
  empty: { paddingVertical: 48, gap: 18, alignItems: "center" },
  emptyTitle: { fontSize: 19, fontWeight: "600", color: C.dark },
  emptyText: { fontSize: 15, color: "#8b8396", textAlign: "center" },
});
