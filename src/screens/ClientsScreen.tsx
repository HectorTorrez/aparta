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
import { useFixture } from "../state/fixtureMode";
import { useThemeColors, useThemedStyles } from "../state/ThemeProvider";
import { TAB_BAR_CLEARANCE, type ThemeColors } from "../theme";
import { today } from "../utils/dates";
import { count, initials, money } from "../utils/format";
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
  const settled = profile.owed === 0;
  const hasReservations = profile.reservations.length > 0;
  const amountLabel = settled
    ? hasReservations
      ? "Pagado"
      : "Sin saldo"
    : money(profile.owed);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Ver a ${profile.name}`}
      onPress={() => onSelect(profile.key)}
      style={({ pressed }) => [s.row, pressed && s.pressed]}
    >
      <View style={[s.avatar, { backgroundColor: avatarColor(profile.key) }]}>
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
      <Text
        style={[
          s.owed,
          settled && (hasReservations ? s.paid : s.noBalance),
        ]}
      >
        {amountLabel}
      </Text>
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
  const fixture = useFixture();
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
  const groups = useMemo(() => splitByBalance(profiles), [profiles]);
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
    ignoreStale: fixture !== "real",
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
          <Text style={s.summary}>
            {count(profiles.length)} cliente{profiles.length !== 1 ? "s" : ""}{" "}
            · {count(groups.withBalance.length)} con saldo pendiente
          </Text>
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
        </View>
      }
      ListEmptyComponent={
        <View style={s.empty}>
          <Icon name="people-outline" size={40} color={colors.tertiary} />
          <Text style={s.emptyTitle}>
            {profiles.length === 0 ? "Aún no tienes clientes" : "Sin resultados"}
          </Text>
          <Text style={s.emptyText}>
            {profiles.length === 0
              ? "Agrega tu primer cliente o crea un apartado para verlo aquí."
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
  screen: { backgroundColor: C.surface },
  content: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: TAB_BAR_CLEARANCE },
  header: { gap: 12, paddingBottom: 4 },
  summary: {
    fontSize: 15,
    fontWeight: "500",
    letterSpacing: -0.2,
    color: C.secondary,
  },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: C.fill,
    borderRadius: 10,
    paddingHorizontal: 10,
    minHeight: 38,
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
  paid: { color: C.accent },
  noBalance: { color: C.secondary, fontWeight: "500", fontSize: 14 },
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
