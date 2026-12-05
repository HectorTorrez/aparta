import * as Linking from "expo-linking";
import { router } from "expo-router";
import { memo, useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { GroupedRow, GroupedSection } from "../components/grouped";
import { Icon, PressableScale, type IconName } from "../components/ui";
import { findClientProfile } from "../domain/clients";
import { balance, isOverdue } from "../domain/reservations";
import type { Product, Reservation } from "../domain/types";
import { walletColor } from "../features/reservations/walletCardLayout";
import { errorFeedback, selectionFeedback } from "../services/feedback";
import { shareReservationSummary } from "../services/reservationSummary";
import { openWhatsAppReminder } from "../services/whatsapp";
import { QueryErrorState, QueryLoadingState } from "../components/QueryState";
import { useProductIndex } from "../queries/productQueries";
import { EMPTY_PROFILE, useProfileQuery } from "../queries/profileQueries";
import { extractErrorMessage } from "../queries/queryState";
import { useReservationsQuery } from "../queries/reservationQueries";
import { useNotify } from "../state/ToastProvider";
import { C, TAB_BAR_CLEARANCE } from "../theme";
import { dateLabel, monthLabel, today } from "../utils/dates";
import { count, firstName, initials, money } from "../utils/format";
import { salvadorLocalDigits } from "../utils/phone";
import { avatarColor } from "./avatarColor";

const openDetail = (id: string) =>
  router.push({ pathname: "/detail", params: { id } });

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
      <Icon name={icon} size={22} color={C.accent} />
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

export function ClientProfileScreen({ clientKey }: { clientKey: string }) {
  const reservationsQuery = useReservationsQuery();
  const { data: storeProfile } = useProfileQuery();
  const products = useProductIndex();
  const notify = useNotify();
  const day = today();
  const reservations = reservationsQuery.data ?? [];
  const profile = useMemo(
    () => findClientProfile(reservations, clientKey, day),
    [reservations, clientKey, day],
  );

  if (reservationsQuery.isPending && reservationsQuery.data === undefined) {
    return <QueryLoadingState label="Cargando perfil..." />;
  }
  if (reservationsQuery.isError && reservationsQuery.data === undefined) {
    return (
      <QueryErrorState
        message={extractErrorMessage(
          reservationsQuery.error,
          "No pudimos cargar el perfil de esta clienta.",
        )}
        onRetry={() => void reservationsQuery.refetch()}
      />
    );
  }

  if (!profile)
    return (
      <View style={s.missing}>
        <Text style={s.missingTitle}>No encontramos a esta clienta</Text>
        <Text style={s.missingText}>Puede que sus apartados se hayan eliminado.</Text>
      </View>
    );

  const focus =
    profile.reservations.find((item) => balance(item) > 0 && !item.delivered) ??
    profile.reservations[0];
  const storeName = (storeProfile ?? EMPTY_PROFILE).name || "Mi negocio";
  const hasPhone = !!profile.phone;

  const whatsapp = async () => {
    selectionFeedback();
    try {
      await openWhatsAppReminder(storeName, focus, products.get(focus.productId));
    } catch {
      errorFeedback();
      notify("No pudimos abrir WhatsApp en este dispositivo.", "error");
    }
  };
  const call = async () => {
    selectionFeedback();
    try {
      await Linking.openURL(`tel:+${profile.phone}`);
    } catch {
      errorFeedback();
      notify("No pudimos iniciar la llamada.", "error");
    }
  };
  const share = () =>
    void shareReservationSummary(
      storeName,
      focus,
      products.get(focus.productId),
      notify,
    );
  const newReservation = () =>
    router.push({
      pathname: "/new",
      params: {
        client: profile.name,
        phone: hasPhone ? salvadorLocalDigits(profile.phone) : "",
      },
    });

  const purchases = profile.reservations.length;

  return (
    <ScrollView
      style={s.screen}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={s.content}
    >
      <View style={s.hero}>
        <View style={[s.avatar, { backgroundColor: avatarColor(profile.key) }]}>
          <Text style={s.initials}>{initials(profile.name)}</Text>
        </View>
        <Text style={s.name}>{profile.name}</Text>
        <Text style={s.since}>
          Clienta desde {monthLabel(profile.since)} · {count(purchases)} compra
          {purchases !== 1 ? "s" : ""}
        </Text>
      </View>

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
        <ContactButton icon="link" label="Enlace" onPress={share} />
      </View>

      <View style={s.balance}>
        <Text style={s.balanceLabel}>
          {profile.owed > 0 ? "Debe en total" : "Está al corriente"}
        </Text>
        <Text style={[s.balanceAmount, profile.owed === 0 && s.settled]}>
          {money(profile.owed)}
        </Text>
        <Text style={s.balanceDetail}>
          {profile.activeCount > 0
            ? `en ${count(profile.activeCount)} apartado${profile.activeCount !== 1 ? "s" : ""} · `
            : ""}
          ha pagado {money(profile.paid)}
        </Text>
      </View>

      <View style={s.section}>
        <Text style={s.sectionTitle}>Apartados</Text>
        <View style={s.cards}>
          {profile.reservations.map((item) => (
            <MiniCard
              key={item.id}
              item={item}
              product={products.get(item.productId)}
              day={day}
            />
          ))}
        </View>
      </View>

      <GroupedSection>
        <GroupedRow
          icon="add"
          label={`Nuevo apartado para ${firstName(profile.name) || profile.name}`}
          onPress={newReservation}
          chevron={false}
        />
      </GroupedSection>
    </ScrollView>
  );
}

const s = StyleSheet.create({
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
  since: { fontSize: 15, color: C.secondary },
  contacts: { flexDirection: "row", gap: 10 },
  contact: {
    flex: 1,
    height: 64,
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
    height: 84,
    borderRadius: 18,
    paddingHorizontal: 18,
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
  miniAmount: { alignItems: "flex-end", gap: 3 },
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
