import { memo, useCallback, useDeferredValue, useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Icon, PressableScale } from "../components/ui";
import {
  filterClients,
  summarizeClients,
  type ClientSummary,
} from "../domain/clients";
import { useStore, useStoreActions } from "../state/StoreProvider";
import { C, cardElevation } from "../theme";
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
  const hasBalance = client.pending > 0;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`Ver apartado de ${client.name}`}
      onPress={() => onSelect(client.reservationId)}
      scale={0.985}
      style={s.card}
    >
      <View style={[s.avatar, hasBalance && s.avatarActive]}>
        <Text style={[s.initials, hasBalance && s.initialsActive]}>
          {initials(client.name)}
        </Text>
      </View>
      <View style={s.info}>
        <Text style={s.name} numberOfLines={1}>
          {client.name}
        </Text>
        <Text style={s.phone} numberOfLines={1}>
          {client.phone
            ? `+503 ${formatSalvadorPhone(client.phone)}`
            : "Sin teléfono"}
        </Text>
      </View>
      <View style={s.amount}>
        <Text style={[s.money, hasBalance ? s.pending : s.paid]}>
          {money(client.pending)}
        </Text>
        <Text style={s.note}>{hasBalance ? "por cobrar" : "al día"}</Text>
      </View>
      <Icon name="chevron-forward" size={16} color={C.muted} />
    </PressableScale>
  );
});

export function ClientsScreen({
  onSelect,
}: {
  onSelect: (id: string) => void;
}) {
  const { reservations } = useStore();
  const actions = useStoreActions();
  const [query, setQuery] = useState("");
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
  const clients = useMemo(
    () => summarizeClients(reservations),
    [reservations],
  );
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
      contentInsetAdjustmentBehavior="never"
      keyboardDismissMode="interactive"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={s.content}
      initialNumToRender={14}
      maxToRenderPerBatch={14}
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
          <View style={s.search}>
            <Icon name="search-outline" size={18} color={C.muted} />
            <TextInput
              accessibilityLabel="Buscar clientes"
              style={s.input}
              placeholder="Buscar por nombre…"
              placeholderTextColor="#96998D"
              value={query}
              onChangeText={setQuery}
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
          <Text style={s.count}>
            {visible.length} cliente{visible.length !== 1 ? "s" : ""}
          </Text>
        </View>
      }
      ListEmptyComponent={
        <View style={s.empty}>
          <View style={s.emptyIcon}>
            <Icon name="people-outline" size={26} color={C.accent} />
          </View>
          <Text style={s.emptyTitle}>Sin clientes encontrados</Text>
          <Text style={s.emptyText}>
            {clients.length === 0
              ? "Cuando crees un apartado, tus clientes aparecerán aquí."
              : "Prueba con otro nombre."}
          </Text>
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
    paddingHorizontal: 14,
    minHeight: 46,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: C.dark,
    paddingVertical: 10,
    outlineWidth: 0,
  },
  count: { fontSize: 12, fontWeight: "600", color: C.secondary },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    marginBottom: 10,
    backgroundColor: C.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    ...cardElevation,
  },
  pressed: { opacity: 0.7 },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: C.greenSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarActive: { backgroundColor: C.accentSoft },
  initials: { fontSize: 13, color: C.green, fontWeight: "700" },
  initialsActive: { color: C.accent },
  info: { flex: 1, gap: 3, minWidth: 0 },
  name: { fontSize: 15, color: C.dark, fontWeight: "700" },
  phone: { fontSize: 12, color: C.secondary },
  amount: { alignItems: "flex-end", gap: 2 },
  money: {
    fontSize: 16,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  pending: { color: C.dark },
  paid: { color: C.green },
  note: { fontSize: 11, color: C.secondary },
  empty: { paddingVertical: 44, gap: 10, alignItems: "center" },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: C.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: { fontSize: 17, fontWeight: "700", color: C.dark },
  emptyText: { fontSize: 14, color: C.secondary, textAlign: "center" },
});
