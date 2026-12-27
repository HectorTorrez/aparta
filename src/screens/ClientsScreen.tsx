import { router } from "expo-router";
import { memo, useCallback, useDeferredValue, useMemo, useState } from "react";
import {
  Pressable,
  RefreshControl,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  QueryErrorState,
  QueryLoadingState,
  QuerySyncBanner,
} from "../components/QueryState";
import { Btn, Icon } from "../components/ui";
import {
  clientProfiles,
  clientStatusLine,
  filterProfiles,
  splitByBalance,
  type ClientProfile,
} from "../domain/clients";
import { EMPTY_CLIENTS, useClientsQuery } from "../queries/clientQueries";
import { classifyQueryState, combineQueryStates } from "../queries/queryState";
import {
  EMPTY_RESERVATIONS,
  useReservationsQuery,
} from "../queries/reservationQueries";
import { useThemeColors, useThemedStyles } from "../state/ThemeProvider";
import { TAB_BAR_CLEARANCE, type ThemeColors } from "../theme";
import { today } from "../utils/dates";
import { initials, money } from "../utils/format";
import { avatarColor } from "./avatarColor";

const keyExtractor = (profile: ClientProfile) => profile.key;
const openNewClient = () => router.push("/cliente");

const ClientRow = memo(function ClientRow({
  profile,
  onSelect,
}: {
  profile: ClientProfile;
  onSelect: (key: string) => void;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const line = clientStatusLine(profile);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Ver a ${profile.name}`}
      onPress={() => onSelect(profile.key)}
      style={({ pressed }) => [s.row, pressed && s.pressed]}
    >
      <View style={[s.avatar, { backgroundColor: avatarColor(profile.key, colors) }]}>
        <Text style={s.initials}>{initials(profile.name)}</Text>
      </View>
      <View style={s.info}>
        <Text style={s.name} numberOfLines={1}>
          {profile.name}
        </Text>
        <Text
          style={[s.detail, line.overdue && s.overdue]}
          numberOfLines={1}
        >
          {line.text}
        </Text>
      </View>
      {profile.owed > 0 && (
        <Text style={s.owed}>{money(profile.owed)}</Text>
      )}
      <Icon name="chevron-forward" size={16} color={colors.tertiary} />
    </Pressable>
  );
});

function Separator() {
  const s = useThemedStyles(createStyles);
  return <View style={s.separator} />;
}

export function ClientsScreen({
  onSelect,
}: {
  onSelect: (key: string) => void;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const clientsQuery = useClientsQuery();
  const reservationsQuery = useReservationsQuery();
  const clients = clientsQuery.data ?? EMPTY_CLIENTS;
  const reservations = reservationsQuery.data ?? EMPTY_RESERVATIONS;
  const [query, setQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const deferredQuery = useDeferredValue(query);
  const day = today();

  const refetchAll = useCallback(async () => {
    await Promise.all([clientsQuery.refetch(), reservationsQuery.refetch()]);
  }, [clientsQuery, reservationsQuery]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetchAll();
    } finally {
      setRefreshing(false);
    }
  }, [refetchAll]);

  const profiles = useMemo(
    () => clientProfiles(reservations, day, clients),
    [reservations, day, clients],
  );
  const sections = useMemo(() => {
    const { withBalance, settled } = splitByBalance(
      filterProfiles(profiles, deferredQuery),
    );
    return [
      { title: "Con saldo", data: withBalance },
      { title: "Al corriente", data: settled },
    ].filter((section) => section.data.length > 0);
  }, [profiles, deferredQuery]);

  const renderClient = useCallback(
    ({ item }: { item: ClientProfile }) => (
      <ClientRow profile={item} onSelect={onSelect} />
    ),
    [onSelect],
  );

  const combined = combineQueryStates([clientsQuery, reservationsQuery]);
  const hasData =
    clientsQuery.data !== undefined && reservationsQuery.data !== undefined;
  const queryState = classifyQueryState(combined, {
    hasData,
    isEmpty: sections.length === 0,
    fallbackError: "No pudimos cargar tus clientes.",
  });

  if (queryState.view === "loading") {
    return <QueryLoadingState label="Cargando clientes..." />;
  }

  if (queryState.view === "error") {
    return (
      <QueryErrorState
        message={
          queryState.errorMessage ?? "No pudimos cargar tus clientes."
        }
        onRetry={() => void refetchAll()}
      />
    );
  }

  return (
    <SectionList
      sections={sections}
      keyExtractor={keyExtractor}
      renderItem={renderClient}
      ItemSeparatorComponent={Separator}
      stickySectionHeadersEnabled={false}
      style={s.screen}
      contentInsetAdjustmentBehavior="automatic"
      keyboardDismissMode="interactive"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={s.content}
      initialNumToRender={16}
      maxToRenderPerBatch={16}
      windowSize={7}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void handleRefresh()}
          tintColor={colors.accent}
        />
      }
      renderSectionHeader={({ section }) => (
        <Text style={s.sectionTitle}>{section.title}</Text>
      )}
      ListHeaderComponent={
        <View style={s.header}>
          <QuerySyncBanner
            banner={queryState.banner}
            onRefresh={() => void refetchAll()}
          />
          {profiles.length > 0 && (
            <View style={s.search}>
              <Icon name="search" size={17} color={colors.muted} />
              <TextInput
                accessibilityLabel="Buscar clientes"
                style={s.input}
                placeholder="Buscar por nombre o teléfono"
                placeholderTextColor={colors.muted}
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
                  <Icon name="close-circle" size={17} color={colors.muted} />
                </Pressable>
              )}
            </View>
          )}
        </View>
      }
      ListEmptyComponent={
        <View style={s.empty}>
          <Text style={s.emptyTitle}>
            {profiles.length === 0 ? "Aún no tienes clientes" : "Sin resultados"}
          </Text>
          <Text style={s.emptyText}>
            {profiles.length === 0
              ? "Guarda sus datos una vez y consulta cuánto te debe cada quien."
              : "Prueba con otro nombre o teléfono."}
          </Text>
          {profiles.length === 0 && (
            <View style={s.emptyButton}>
              <Btn label="Agregar cliente" onPress={openNewClient} />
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
  content: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: TAB_BAR_CLEARANCE },
  header: { gap: 12, paddingBottom: 4 },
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
  sectionTitle: {
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.6,
    color: C.dark,
    paddingTop: 24,
    paddingBottom: 6,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 68,
    paddingVertical: 10,
  },
  pressed: { opacity: 0.55 },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: C.border,
    marginLeft: 56,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  initials: { fontSize: 16, fontWeight: "600", color: "#fff" },
  info: { flex: 1, gap: 2, minWidth: 0 },
  name: {
    fontSize: 17,
    fontWeight: "500",
    letterSpacing: -0.4,
    color: C.dark,
  },
  detail: { fontSize: 13, color: C.secondary },
  overdue: { color: C.danger },
  owed: {
    fontSize: 17,
    fontWeight: "600",
    letterSpacing: -0.4,
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  empty: { paddingVertical: 56, gap: 8, alignItems: "center" },
  emptyTitle: {
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.6,
    color: C.dark,
  },
  emptyText: {
    fontSize: 17,
    lineHeight: 23,
    color: C.secondary,
    textAlign: "center",
  },
  emptyButton: {
    alignSelf: "stretch",
    paddingTop: 12,
  },
  });
