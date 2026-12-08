import * as Linking from "expo-linking";
import { Stack, router } from "expo-router";
import { memo, useCallback, useMemo, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { GroupedRow, GroupedSection } from "../components/grouped";
import {
  QueryErrorState,
  QueryLoadingState,
  QuerySyncBanner,
} from "../components/QueryState";
import {
  Icon,
  IconButton,
  PressableScale,
  type IconName,
} from "../components/ui";
import { findClientProfile, type ClientProfile } from "../domain/clients";
import { buildClientStats } from "../domain/clientStats";
import { balance, isOverdue } from "../domain/reservations";
import type { Product, ProductIndex, Reservation } from "../domain/types";
import { ClientPaymentHistory } from "../features/clients/ClientPaymentHistory";
import { ClientStatsSection } from "../features/clients/ClientStatsSection";
import { walletColor } from "../features/reservations/walletCardLayout";
import { EMPTY_CLIENTS, useClientsQuery } from "../queries/clientQueries";
import { useProductIndex } from "../queries/productQueries";
import { EMPTY_PROFILE, useProfileQuery } from "../queries/profileQueries";
import { classifyQueryState, combineQueryStates } from "../queries/queryState";
import {
  EMPTY_RESERVATIONS,
  useReservationsQuery,
} from "../queries/reservationQueries";
import { useStoreScope } from "../queries/useStoreScope";
import { errorFeedback, selectionFeedback } from "../services/feedback";
import { shareReservationSummary } from "../services/reservationSummary";
import { apiCreatePublicLink } from "../services/storeApi";
import { openWhatsAppChat, openWhatsAppReminder } from "../services/whatsapp";
import { useFixture } from "../state/fixtureMode";
import { useThemeColors, useThemedStyles } from "../state/ThemeProvider";
import { useNotify } from "../state/ToastProvider";
import { TAB_BAR_CLEARANCE, type ThemeColors } from "../theme";
import { dateLabel, monthLabel, today } from "../utils/dates";
import { count, firstName, fitFontSize, initials, money } from "../utils/format";
import { formatStoredPhone, sanitizePhoneForLink } from "../utils/phone";
import { avatarColor } from "./avatarColor";

const openDetail = (id: string) =>
  router.push({ pathname: "/detail", params: { id } });

const openEditClient = (key: string) =>
  router.push({ pathname: "/cliente", params: { key } });

function EditHeaderButton({ clientKey }: { clientKey: string }) {
  return (
    <IconButton
      icon="create-outline"
      label="Editar cliente"
      tone="accent"
      onPress={() => openEditClient(clientKey)}
    />
  );
}

function ContactButton({
  icon,
  label,
  disabled,
  onPress,
}: {
  icon: IconName;
  label: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.contact,
        pressed && s.pressed,
        disabled && s.disabled,
      ]}
    >
      <Icon name={icon} size={22} color={colors.accent} />
      <Text style={s.contactLabel}>{label}</Text>
    </Pressable>
  );
}

const MiniCard = memo(function MiniCard({
  item,
  product,
  day,
}: {
  item: Reservation;
  product?: Product;
  day: string;
}) {
  const s = useThemedStyles(createStyles);
  const remaining = balance(item);
  const overdue = isOverdue(item, day);
  const detail = item.delivered
    ? "Entregado"
    : overdue
      ? `Venció el ${dateLabel(item.due)}`
      : item.due
        ? `Entrega ${dateLabel(item.due)}`
        : "Entrega por coordinar";
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`Ver apartado ${item.id}`}
      onPress={() => openDetail(item.id)}
      scale={0.98}
      style={[s.mini, { backgroundColor: walletColor(item) }]}
    >
      <View style={s.miniInfo}>
        <Text style={s.miniProduct} numberOfLines={1}>
          {product?.name || "Producto no disponible"}
        </Text>
        <Text style={[s.miniDetail, overdue && s.miniOverdue]} numberOfLines={1}>
          {detail}
        </Text>
      </View>
      <View style={s.miniAmount}>
        <Text style={s.miniOwed}>
          {remaining > 0 ? money(remaining) : "Pagado"}
        </Text>
        <Text style={s.miniDetail}>
          {remaining > 0 ? "resta" : money(item.total)}
        </Text>
      </View>
    </PressableScale>
  );
});

function ClientHero({ profile }: { profile: ClientProfile }) {
  const s = useThemedStyles(createStyles);
  const purchases = profile.reservations.length;
  const sincePart = profile.since ? `Cliente desde ${monthLabel(profile.since)}` : "";
  const purchasesPart =
    purchases > 0
      ? `${count(purchases)} compra${purchases !== 1 ? "s" : ""}`
      : "Sin apartados aún";
  const subtitle = [sincePart, purchasesPart].filter(Boolean).join(" · ");

  return (
    <View style={s.hero}>
      <View style={[s.avatar, { backgroundColor: avatarColor(profile.key) }]}>
        <Text style={s.initials}>{initials(profile.name)}</Text>
      </View>
      <Text style={s.name}>{profile.name}</Text>
      <Text style={s.phone}>
        {profile.phone
          ? formatStoredPhone(profile.phone)
          : "Sin teléfono registrado"}
      </Text>
      <Text style={s.since}>{subtitle}</Text>
    </View>
  );
}

function ClientBalanceCard({ profile }: { profile: ClientProfile }) {
  const s = useThemedStyles(createStyles);
  const hasReservations = profile.reservations.length > 0;
  const label =
    profile.owed > 0
      ? "Debe en total"
      : hasReservations
        ? "Está al corriente"
        : "Sin apartados activos";
  const detail =
    profile.activeCount > 0
      ? `en ${count(profile.activeCount)} apartado${profile.activeCount !== 1 ? "s" : ""} · ha pagado ${money(profile.paid)}`
      : hasReservations
        ? `ha pagado ${money(profile.paid)}`
        : "Crea un apartado para llevar el control de sus abonos.";
  return (
    <View style={s.balance}>
      <Text style={s.balanceLabel}>{label}</Text>
      <Text
        style={[
          s.balanceAmount,
          profile.owed === 0 && s.settled,
          { fontSize: fitFontSize(money(profile.owed), 34, 10, 24) },
        ]}
      >
        {money(profile.owed)}
      </Text>
      <Text style={s.balanceDetail}>{detail}</Text>
    </View>
  );
}

function ClientReservationsSection({
  reservations,
  products,
  day,
}: {
  reservations: Reservation[];
  products: ProductIndex;
  day: string;
}) {
  const s = useThemedStyles(createStyles);
  if (reservations.length === 0) return null;
  return (
    <View style={s.section}>
      <Text style={s.sectionTitle}>Apartados</Text>
      <View style={s.cards}>
        {reservations.map((item) => (
          <MiniCard
            key={item.id}
            item={item}
            product={products.get(item.productId)}
            day={day}
          />
        ))}
      </View>
    </View>
  );
}

function ClientProfileContent({
  profile,
  storeName,
  products,
  day,
  banner,
  refreshing,
  onRefresh,
}: {
  profile: ClientProfile;
  storeName: string;
  products: ProductIndex;
  day: string;
  banner: ReturnType<typeof classifyQueryState>["banner"];
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const notify = useNotify();
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const { isFixture, withFreshToken } = useStoreScope();
  const focus =
    profile.reservations.find((item) => balance(item) > 0 && !item.delivered) ??
    profile.reservations[0];
  const hasPhone = Boolean(profile.phone);
  const stats = useMemo(
    () => buildClientStats(profile.reservations, products, day),
    [profile.reservations, products, day],
  );
  const currentYear =
    Number.parseInt(day.slice(0, 4), 10) || new Date().getFullYear();

  const whatsapp = async () => {
    selectionFeedback();
    try {
      if (focus) {
        await openWhatsAppReminder(storeName, focus, products.get(focus.productId));
      } else {
        await openWhatsAppChat(storeName, profile.name, profile.phone);
      }
    } catch {
      errorFeedback();
      notify("No pudimos abrir WhatsApp en este dispositivo.", "error");
    }
  };

  const call = async () => {
    selectionFeedback();
    const digits = sanitizePhoneForLink(profile.phone);
    if (!digits) {
      errorFeedback();
      notify("Este número de teléfono no es válido.", "error");
      return;
    }
    try {
      await Linking.openURL(`tel:+${digits}`);
    } catch {
      errorFeedback();
      notify("No pudimos iniciar la llamada.", "error");
    }
  };

  const share = () => {
    if (!focus) return;
    void shareReservationSummary(
      storeName,
      focus,
      products.get(focus.productId),
      notify,
      isFixture
        ? undefined
        : async () => {
            const link = await withFreshToken((token) =>
              apiCreatePublicLink(token, focus.id),
            );
            return link.url;
          },
    );
  };

  const newReservation = () =>
    router.push({
      pathname: "/new",
      params: {
        client: profile.name,
        phone: hasPhone ? `+${profile.phone}` : "",
      },
    });

  const renderHeaderRight = useCallback(
    () => <EditHeaderButton clientKey={profile.key} />,
    [profile.key],
  );

  return (
    <>
      <Stack.Screen options={{ headerRight: renderHeaderRight }} />
      <ScrollView
        style={s.screen}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={s.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.accent}
          />
        }
      >
        <QuerySyncBanner banner={banner} onRefresh={onRefresh} />
        <ClientHero profile={profile} />

        <View style={s.contacts}>
          <ContactButton
            icon="logo-whatsapp"
            label="WhatsApp"
            disabled={!hasPhone}
            onPress={() => void whatsapp()}
          />
          <ContactButton
            icon="call"
            label="Llamar"
            disabled={!hasPhone}
            onPress={() => void call()}
          />
          <ContactButton
            icon="share-outline"
            label="Resumen"
            disabled={!focus}
            onPress={share}
          />
        </View>

        <ClientBalanceCard profile={profile} />
        <ClientStatsSection stats={stats} currentYear={currentYear} />
        <ClientReservationsSection
          reservations={profile.reservations}
          products={products}
          day={day}
        />
        <ClientPaymentHistory
          payments={stats.payments}
          hasReservations={stats.hasReservations}
          currentYear={currentYear}
        />

        <GroupedSection>
          <GroupedRow
            icon="add"
            label={`Nuevo apartado para ${firstName(profile.name) || profile.name}`}
            onPress={newReservation}
            chevron={false}
          />
          <GroupedRow
            icon="create-outline"
            label="Editar datos del cliente"
            onPress={() => openEditClient(profile.key)}
          />
        </GroupedSection>
      </ScrollView>
    </>
  );
}

export function ClientProfileScreen({ clientKey }: { clientKey: string }) {
  const fixture = useFixture();
  const s = useThemedStyles(createStyles);
  const clientsQuery = useClientsQuery();
  const reservationsQuery = useReservationsQuery();
  const { data: storeProfile } = useProfileQuery();
  const products = useProductIndex();
  const [refreshing, setRefreshing] = useState(false);
  const day = today();

  const clients = clientsQuery.data ?? EMPTY_CLIENTS;
  const reservations = reservationsQuery.data ?? EMPTY_RESERVATIONS;
  const profile = useMemo(
    () => findClientProfile(reservations, clientKey, day, clients),
    [reservations, clientKey, day, clients],
  );

  const refetchAll = useCallback(async () => {
    await Promise.all([clientsQuery.refetch(), reservationsQuery.refetch()]);
  }, [clientsQuery, reservationsQuery]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    void refetchAll().finally(() => setRefreshing(false));
  }, [refetchAll]);

  const combined = combineQueryStates([clientsQuery, reservationsQuery]);
  const hasData =
    clientsQuery.data !== undefined && reservationsQuery.data !== undefined;
  const queryState = classifyQueryState(combined, {
    hasData,
    isEmpty: !profile,
    fallbackError: "No pudimos cargar el perfil de este cliente.",
    ignoreStale: fixture !== "real",
  });

  if (queryState.view === "loading") {
    return <QueryLoadingState label="Cargando perfil..." />;
  }
  if (queryState.view === "error") {
    return (
      <QueryErrorState
        message={
          queryState.errorMessage ??
          "No pudimos cargar el perfil de este cliente."
        }
        onRetry={() => void refetchAll()}
      />
    );
  }
  if (!profile) {
    return (
      <View style={s.missing}>
        <Text style={s.missingTitle}>No encontramos a este cliente</Text>
        <Text style={s.missingText}>
          Puede que sus apartados se hayan eliminado.
        </Text>
      </View>
    );
  }

  const storeName = (storeProfile ?? EMPTY_PROFILE).name || "Mi negocio";

  return (
    <ClientProfileContent
      profile={profile}
      storeName={storeName}
      products={products}
      day={day}
      banner={queryState.banner}
      refreshing={refreshing}
      onRefresh={handleRefresh}
    />
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
  screen: { backgroundColor: C.bg },
  content: { padding: 16, gap: 20, paddingBottom: TAB_BAR_CLEARANCE },
  pressed: { opacity: 0.55 },
  disabled: { opacity: 0.4 },
  hero: { alignItems: "center", gap: 4, paddingTop: 4 },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  initials: { fontSize: 30, fontWeight: "600", color: "#fff" },
  name: {
    fontSize: 28,
    fontWeight: "700",
    letterSpacing: -0.8,
    color: C.dark,
    textAlign: "center",
  },
  phone: {
    fontSize: 15,
    fontWeight: "500",
    color: C.accent,
    fontVariant: ["tabular-nums"],
  },
  since: { fontSize: 15, color: C.secondary, textAlign: "center" },
  contacts: { flexDirection: "row", gap: 10 },
  contact: {
    flex: 1,
    minHeight: 64,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 14,
    backgroundColor: C.surface,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  contactLabel: { fontSize: 12, fontWeight: "500", color: C.accent },
  balance: {
    backgroundColor: C.surface,
    borderRadius: 14,
    padding: 16,
    gap: 2,
  },
  balanceLabel: { fontSize: 15, color: C.secondary },
  balanceAmount: {
    fontSize: 34,
    fontWeight: "700",
    letterSpacing: -1,
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  settled: { color: C.accent },
  balanceDetail: { fontSize: 15, color: C.secondary },
  section: { gap: 10 },
  sectionTitle: {
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.6,
    color: C.dark,
    paddingHorizontal: 4,
  },
  cards: { gap: 10 },
  mini: {
    minHeight: 84,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  miniInfo: { flex: 1, gap: 3, minWidth: 0 },
  miniProduct: {
    fontSize: 17,
    fontWeight: "600",
    letterSpacing: -0.4,
    color: "#fff",
  },
  miniDetail: { fontSize: 13, color: "rgba(255,255,255,0.75)" },
  miniOverdue: { color: "#FFD9D4" },
  miniAmount: { alignItems: "flex-end", gap: 3, flexShrink: 0 },
  miniOwed: {
    fontSize: 20,
    fontWeight: "700",
    letterSpacing: -0.5,
    color: "#fff",
    fontVariant: ["tabular-nums"],
  },
  missing: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 8,
    backgroundColor: C.bg,
  },
  missingTitle: { fontSize: 22, fontWeight: "700", color: C.dark },
  missingText: { fontSize: 17, color: C.secondary, textAlign: "center" },
  });
