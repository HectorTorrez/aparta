import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Icon } from "../components/ui";
import { balance, initials, money } from "../data";
import { useStore } from "../state/StoreProvider";
import { C } from "../theme";
import { formatSalvadorPhone } from "../utils/phone";
export function ClientsScreen({
  onSelect,
}: {
  onSelect: (id: string) => void;
}) {
  const { store } = useStore();
  const [query, setQuery] = useState("");
  const names = [...new Set(store.reservations.map((item) => item.client))];
  return (
    <View>
      <View style={s.search}>
        <Icon name="search-outline" size={18} />
        <TextInput
          accessibilityLabel="Buscar clientes"
          style={s.input}
          placeholder="Buscar cliente"
          placeholderTextColor={C.muted}
          value={query}
          onChangeText={setQuery}
          clearButtonMode="while-editing"
        />
      </View>
      <Text style={s.count}>{names.length} clientes registrados</Text>
      {names
        .filter((name) => name.toLowerCase().includes(query.toLowerCase()))
        .map((name) => {
          const items = store.reservations.filter(
            (item) => item.client === name,
          );
          const pending = items.reduce((sum, item) => sum + balance(item), 0);
          return (
            <Pressable
              key={name}
              accessibilityRole="button"
              accessibilityLabel={`Ver apartado de ${name}`}
              onPress={() => onSelect(items[0].id)}
              style={({ pressed }) => [s.row, { opacity: pressed ? 0.5 : 1 }]}
            >
              <View style={s.avatar}>
                <Text style={s.initials}>{initials(name)}</Text>
              </View>
              <View style={s.info}>
                <Text style={s.name}>{name}</Text>
                <Text style={s.phone}>
                  {items[0].phone
                    ? `+503 ${formatSalvadorPhone(items[0].phone)}`
                    : "Sin teléfono"}
                </Text>
              </View>
              <View style={s.amount}>
                <Text style={s.money}>{money(pending)}</Text>
                <Text style={s.note}>
                  {pending > 0 ? "por cobrar" : "al día"}
                </Text>
              </View>
              <Icon name="chevron-forward" size={14} />
            </Pressable>
          );
        })}
    </View>
  );
}
const s = StyleSheet.create({
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    minHeight: 48,
    backgroundColor: C.wash,
    borderRadius: 6,
  },
  input: { flex: 1, fontSize: 16, color: C.dark, paddingVertical: 12 },
  count: { fontSize: 11, color: C.secondary, marginTop: 22, marginBottom: 4 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 22,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: C.border,
  },
  avatar: {
    width: 36,
    height: 36,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  initials: { fontSize: 11, color: C.secondary, fontWeight: "500" },
  info: { flex: 1, gap: 6 },
  name: { fontSize: 15, color: C.dark, fontWeight: "500" },
  phone: { fontSize: 12, color: C.secondary },
  amount: { alignItems: "flex-end", gap: 5 },
  money: {
    fontSize: 16,
    fontWeight: "500",
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  note: { fontSize: 11, color: C.secondary },
});
