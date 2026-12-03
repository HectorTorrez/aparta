import { memo, useCallback, useDeferredValue, useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Icon } from "../components/ui";
import {
  filterClients,
  summarizeClients,
  type ClientSummary,
} from "../domain/clients";
import { useStore } from "../state/StoreProvider";
import { C } from "../theme";
import { initials, money } from "../utils/format";
import { formatSalvadorPhone } from "../utils/phone";

const keyExtractor = (client: ClientSummary) => client.name;

const ClientRow = memo(function ClientRow({
  client,
  onSelect,
}: {
  client: ClientSummary;
  onSelect: (id: string) => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Ver apartado de ${client.name}`}
      onPress={() => onSelect(client.reservationId)}
      style={({ pressed }) => [s.row, pressed && s.pressed]}
    >
      <View style={s.avatar}>
        <Text style={s.initials}>{initials(client.name)}</Text>
      </View>
      <View style={s.info}>
        <Text style={s.name}>{client.name}</Text>
        <Text style={s.phone}>
          {client.phone
            ? `+503 ${formatSalvadorPhone(client.phone)}`
            : "Sin teléfono"}
        </Text>
      </View>
      <View style={s.amount}>
        <Text style={s.money}>{money(client.pending)}</Text>
        <Text style={s.note}>
          {client.pending > 0 ? "por cobrar" : "al día"}
        </Text>
      </View>
      <Icon name="chevron-forward" size={14} />
    </Pressable>
  );
});

export function ClientsScreen({
  onSelect,
}: {
  onSelect: (id: string) => void;
}) {
  const { reservations } = useStore();
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const clients = useMemo(() => summarizeClients(reservations), [reservations]);
  const visible = useMemo(
    () => filterClients(clients, deferredQuery),
    [clients, deferredQuery],
  );
  const renderClient = useCallback(
    ({ item }: { item: ClientSummary }) => (
      <ClientRow client={item} onSelect={onSelect} />
    ),
    [onSelect],
  );
  return (
    <FlatList
      data={visible}
      keyExtractor={keyExtractor}
      renderItem={renderClient}
      contentInsetAdjustmentBehavior="automatic"
      keyboardDismissMode="interactive"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={s.content}
      initialNumToRender={14}
      maxToRenderPerBatch={14}
      windowSize={7}
      ListHeaderComponent={
        <>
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
          <Text style={s.count}>{clients.length} clientes registrados</Text>
        </>
      }
    />
  );
}
const s = StyleSheet.create({
  content: { padding: 20, paddingBottom: 32 },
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
  pressed: { opacity: 0.5 },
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
