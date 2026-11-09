import { Icon } from "@/components/ui";
import { balance, initials, money } from "@/data";
import { useStore } from "@/state/StoreProvider";
import { C, colors, commonStyles, textColors } from "@/theme";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

export function ClientsScreen({
  onSelect,
}: {
  onSelect: (id: string) => void;
}) {
  const { store } = useStore();
  const [query, setQuery] = useState("");
  return (
    <View style={s.listPanel}>
      <View style={s.panelHeader}>
        <Text style={s.sectionHeading}>Tus clientes</Text>
        <Text style={s.smallLabel}>
          {new Set(store.reservations.map((item) => item.client)).size} personas
        </Text>
      </View>
      <View style={[s.search, { margin: 20, maxWidth: 400 }]}>
        <Icon name="search-outline" size={17} />
        <TextInput
          style={s.searchInput}
          placeholder="Buscar por nombre..."
          value={query}
          onChangeText={setQuery}
        />
      </View>
      {[...new Set(store.reservations.map((item) => item.client))]
        .filter((name) => name.toLowerCase().includes(query.toLowerCase()))
        .map((name, i) => {
          const items = store.reservations.filter(
            (item) => item.client === name,
          );
          return (
            <View key={name} style={s.clientRow}>
              <View style={[s.avatar, { backgroundColor: colors[i % 6] }]}>
                <Text style={{ color: textColors[i % 6], fontSize: 12 }}>
                  {initials(name)}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.itemTitle}>{name}</Text>
                <Text style={s.smallLabel}>
                  {items.length} apartado
                  {items.length > 1 ? "s" : ""} ·{" "}
                  {items[0].phone || "Sin teléfono"}
                </Text>
              </View>
              <View style={{ alignItems: "flex-end", gap: 5 }}>
                <Text style={s.itemTitle}>
                  {money(items.reduce((sum, item) => sum + balance(item), 0))}
                </Text>
                <Text style={s.smallLabel}>Por pagar</Text>
              </View>
              <Pressable
                accessibilityLabel={`Ver apartado de ${name}`}
                onPress={() => onSelect(items[0].id)}
                style={s.iconButton}
              >
                <Icon name="chevron-forward" size={18} />
              </Pressable>
            </View>
          );
        })}
    </View>
  );
}
const s = StyleSheet.create({
  ...commonStyles,
  clientRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 15,
    borderTopWidth: 1,
    borderColor: C.border,
    padding: 20,
  },
});
