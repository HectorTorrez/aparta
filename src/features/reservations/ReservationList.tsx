import { Btn, Icon } from "@/components/ui";
import { balance, initials, money, paid, Reservation, status } from "@/data";
import { useStore } from "@/state/StoreProvider";
import { C, colors, commonStyles, textColors } from "@/theme";
import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

export function ReservationList({
  desktop,
  openNew,
  onSelect,
}: {
  desktop: boolean;
  openNew: () => void;
  onSelect: (id: string) => void;
}) {
  const { store } = useStore();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("Todos");
  const productFor = (item: Reservation) =>
    store.products.find((p) => p.id === item.productId);
  const filtered = store.reservations.filter(
    (item) =>
      (filter === "Todos" ||
        (filter === "En curso"
          ? balance(item) > 0
          : filter === "Completados"
            ? balance(item) === 0 && !item.delivered
            : !!item.delivered)) &&
      `${item.client} ${item.id} ${productFor(item)?.name}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <View style={[s.listPanel, { flex: 1 }]}>
      <View style={s.panelHeader}>
        <View style={s.row}>
          <Text style={s.sectionHeading}>Todos los apartados</Text>
          <View style={s.countBadge}>
            <Text style={s.countText}>{store.reservations.length}</Text>
          </View>
        </View>
        <Pressable
          onPress={() => {
            setFilter(filter === "En curso" ? "Todos" : "En curso");
          }}
          style={s.iconButton}
          accessibilityLabel="Filtrar apartados en curso"
        >
          <Icon name="options-outline" size={20} color="#85818f" />
        </Pressable>
      </View>
      <View
        style={[
          s.tableToolbar,
          !desktop && {
            flexDirection: "column",
            alignItems: "stretch",
          },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.tabs}
        >
          {["Todos", "En curso", "Completados", "Entregados"].map((tab) => (
            <Pressable
              key={tab}
              onPress={() => setFilter(tab)}
              style={[s.tab, filter === tab && s.tabActive]}
            >
              <Text
                style={[
                  s.tabText,
                  filter === tab && {
                    color: C.purple,
                    fontWeight: "600",
                  },
                ]}
              >
                {tab}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
        <View style={s.search}>
          <Icon name="search-outline" size={16} color="#aaa5b5" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar apartado..."
            placeholderTextColor="#a7a4b0"
            style={s.searchInput}
          />
        </View>
      </View>
      {desktop && (
        <View style={s.tableHead}>
          <Text style={[s.tableLabel, { flex: 1.4 }]}>CLIENTE / PRODUCTO</Text>
          <Text style={[s.tableLabel, { width: 79 }]}>TOTAL</Text>
          <Text style={[s.tableLabel, { width: 105 }]}>ABONADO</Text>
          <Text style={[s.tableLabel, { width: 103 }]}>ESTADO</Text>
          <View style={{ width: 25 }} />
        </View>
      )}
      {filtered.length === 0 && (
        <View style={s.empty}>
          <Icon name="search-outline" size={30} color="#b7add2" />
          <Text style={s.itemTitle}>No hay apartados por aquí</Text>
          <Text style={s.body}>
            Prueba otra búsqueda o crea tu primer apartado.
          </Text>
          <Btn label="Nuevo apartado" secondary onPress={() => openNew()} />
        </View>
      )}
      {filtered.map((item, i) => (
        <Pressable
          key={item.id}
          onPress={() => onSelect(item.id)}
          style={({ pressed }) => [
            s.tableRow,
            pressed && { backgroundColor: "#faf8ff" },
          ]}
        >
          <View style={[s.customerCell, { flex: 1.4 }]}>
            <View
              style={[s.avatar, { backgroundColor: colors[i % colors.length] }]}
            >
              <Text
                style={{
                  color: textColors[i % colors.length],
                  fontSize: 12,
                  fontWeight: "600",
                }}
              >
                {initials(item.client)}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={s.customerName}>
                {item.client}
              </Text>
              <Text numberOfLines={1} style={s.productSub}>
                {productFor(item)?.name}{" "}
                <Text style={{ color: "#c5c1cd" }}>·</Text> {item.id}
              </Text>
              {!desktop && (
                <Text style={[s.smallLabel, { marginTop: 5 }]}>
                  {money(paid(item))} de {money(item.total)}
                </Text>
              )}
            </View>
          </View>
          {desktop && (
            <>
              <Text style={[s.tableMoney, { width: 79 }]}>
                {money(item.total)}
              </Text>
              <View style={{ width: 105, paddingRight: 24 }}>
                <Text style={s.tableMoney}>{money(paid(item))}</Text>
                <View style={s.miniProgress}>
                  <View
                    style={[
                      s.miniFill,
                      {
                        width: `${Math.min(100, (paid(item) / item.total) * 100)}%`,
                        backgroundColor:
                          balance(item) === 0 ? "#82b6a0" : "#a897df",
                      },
                    ]}
                  />
                </View>
              </View>
            </>
          )}
          <View style={{ width: desktop ? 103 : 95 }}>
            <View
              style={[
                s.statusBadge,
                {
                  backgroundColor: item.delivered
                    ? "#eff1f5"
                    : balance(item) === 0
                      ? "#edf7f1"
                      : "#fcf5e9",
                },
              ]}
            >
              <View
                style={[
                  s.statusDot,
                  {
                    backgroundColor: item.delivered
                      ? "#929aa8"
                      : balance(item) === 0
                        ? "#64a788"
                        : "#d1aa63",
                  },
                ]}
              />
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: "500",
                  color: item.delivered
                    ? "#8b93a1"
                    : balance(item) === 0
                      ? "#559472"
                      : "#b58c42",
                }}
              >
                {status(item)}
              </Text>
            </View>
          </View>
          <Icon name="chevron-forward" size={14} color="#b4b0be" />
        </Pressable>
      ))}
      <View style={s.tableFooter}>
        <Text style={s.smallLabel}>
          Mostrando {filtered.length} de {store.reservations.length} apartados
        </Text>
        <View style={s.row}>
          <Text style={[s.smallLabel, { color: "#b8b2c7" }]}>
            Hecho para crecer contigo
          </Text>
          <Icon name="flower-outline" size={14} color="#b8b2c7" />
        </View>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  ...commonStyles,
  countBadge: {
    paddingVertical: 3,
    paddingHorizontal: 7,
    borderRadius: 5,
    backgroundColor: "#f2eef9",
  },
  countText: { color: "#a18bc9", fontSize: 9 },
  tableToolbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 15,
    gap: 12,
  },
  tabs: { flexDirection: "row", gap: 3, alignItems: "center" },
  tab: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 5 },
  tabActive: { backgroundColor: "#f1edfa" },
  tabText: { fontSize: 9.5, color: "#aaa2b3" },
  tableHead: {
    backgroundColor: "#faf9fc",
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#f2eff6",
    flexDirection: "row",
    paddingVertical: 12,
    paddingHorizontal: 21,
  },
  tableLabel: {
    color: "#a8a1b2",
    fontSize: 7.5,
    letterSpacing: 0.7,
    fontWeight: "500",
  },
  empty: {
    paddingVertical: 50,
    alignItems: "center",
    gap: 15,
    paddingHorizontal: 20,
  },
  tableRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 21,
    paddingVertical: 17,
    borderBottomWidth: 1,
    borderColor: "#f3f1f7",
    minHeight: 77,
  },
  customerCell: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingRight: 10,
  },
  customerName: {
    fontSize: 10.5,
    color: "#62576e",
    fontWeight: "500",
    marginBottom: 5,
  },
  productSub: { fontSize: 8.2, color: "#aaa2b3" },
  tableMoney: { fontSize: 10, color: "#6a6079", fontWeight: "500" },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    alignSelf: "flex-start",
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 5,
  },
  tableFooter: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 21,
    paddingVertical: 16,
  },
});
