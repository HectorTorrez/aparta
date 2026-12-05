import { GroupedRow, GroupedSection } from "@/components/grouped";
import { Icon, PressableScale, ProductImage, ProgressFill } from "@/components/ui";
import {
  balance,
  isOverdue,
  paid,
  progress,
  status,
} from "@/domain/reservations";
import { PaymentHistory } from "@/features/reservations/PaymentSummary";
import {
  destructiveFeedback,
  errorFeedback,
  selectionFeedback,
  successFeedback,
} from "@/services/feedback";
import { shareReservationSummary } from "@/services/reservationSummary";
import { openWhatsAppReminder } from "@/services/whatsapp";
import {
  useProductIndex,
  useStore,
  useStoreActions,
} from "@/state/StoreProvider";
import { useNotify } from "@/state/ToastProvider";
import { C, WALLET_COLORS } from "@/theme";
import { dateLabel, longDateLabel, today } from "@/utils/dates";
import { fitFontSize, money } from "@/utils/format";
import { stableIndex } from "@/utils/hash";
import { formatStoredPhone } from "@/utils/phone";
import { router } from "expo-router";
import { useMemo } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const HERO_HEIGHT = 380;
const goBack = () => (router.canGoBack() ? router.back() : router.replace("/"));

const glassBlur = {
  backdropFilter: "blur(20px)",
} as unknown as ViewStyle;

export function ReservationDetail({
  reservationId,
}: {
  reservationId: string;
}) {
  const store = useStore();
  const products = useProductIndex();
  const actions = useStoreActions();
  const notify = useNotify();
  const insets = useSafeAreaInsets();

  const r = useMemo(
    () => store.reservations.find((item) => item.id === reservationId),
    [store.reservations, reservationId],
  );
  const product = r ? products.get(r.productId) : undefined;

  if (!r)
    return (
      <View style={[s.missing, { paddingTop: insets.top + 60 }]}>
        <Text style={s.missingText}>No encontramos este apartado.</Text>
        <Pressable accessibilityRole="button" onPress={goBack}>
          <Text style={s.link}>Volver</Text>
        </Pressable>
      </View>
    );

  const day = today();
  const remaining = balance(r);
  const overdue = isOverdue(r, day);
  const remainingLabel = money(remaining > 0 ? remaining : r.total);
  const statusLabel = r.delivered
    ? "Entregado"
    : overdue
      ? "Vencido"
      : remaining === 0
        ? "Pagado"
        : status(r) === "En curso"
          ? "Al corriente"
          : status(r);
  const statusDanger = overdue;
  const heroColor = WALLET_COLORS[stableIndex(r.id, WALLET_COLORS.length)];

  const openPayment = () =>
    router.push({ pathname: "/pay", params: { id: r.id } });

  const deliver = () => {
    actions.markDelivered(r.id);
    successFeedback();
    notify("Entrega registrada.");
  };

  const handleWhatsApp = async () => {
    selectionFeedback();
    try {
      const opened = await openWhatsAppReminder(
        store.name || "Mi negocio",
        r,
        product,
      );
      if (!opened) notify("Este apartado no tiene WhatsApp registrado.", "error");
    } catch {
      errorFeedback();
      notify("No pudimos abrir WhatsApp en este dispositivo.", "error");
    }
  };

  const share = () =>
    void shareReservationSummary(store.name || "Mi negocio", r, product, notify);

  const confirmCancel = () => {
    const message = r.delivered
      ? "Este apartado se eliminará del historial."
      : "Se eliminará este apartado y se devolverá 1 unidad al stock del producto.";
    const perform = () => {
      actions.cancelReservation(r.id);
      destructiveFeedback();
      goBack();
      notify("Apartado cancelado.");
    };
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm(message)) perform();
      return;
    }
    Alert.alert("¿Cancelar apartado?", message, [
      { text: "Volver", style: "cancel" },
      { text: "Cancelar apartado", style: "destructive", onPress: perform },
    ]);
  };

  return (
    <View style={s.root}>
      <ScrollView
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
        style={s.root}
      >
        <View style={[s.hero, { backgroundColor: heroColor }]}>
          {product?.image ? (
            <ProductImage uri={product.image} style={s.heroImage} />
          ) : (
            <View style={s.heroFallback}>
              <Icon name="bag-handle-outline" size={64} color="rgba(255,255,255,0.6)" />
            </View>
          )}
          <View style={s.heroShade} />
        </View>

        <View style={s.body}>
          <View style={s.titleBlock}>
            <View style={s.titleRow}>
              <Text style={s.client} numberOfLines={2}>
                {r.client}
              </Text>
              <View style={[s.pill, statusDanger && s.pillDanger]}>
                <Text style={[s.pillText, statusDanger && s.danger]}>
                  {statusLabel}
                </Text>
              </View>
            </View>
            <Text style={s.product}>
              {product?.name || "Producto no disponible"}
              {r.due && !r.delivered
                ? ` · entrega el ${longDateLabel(r.due)}`
                : ""}
            </Text>
          </View>

          <View style={s.balance}>
            <View style={s.balanceRow}>
              <View style={s.balanceMain}>
                <Text style={s.balanceLabel}>
                  {remaining > 0 ? "Resta" : "Total pagado"}
                </Text>
                <Text
                  style={[
                    s.balanceValue,
                    { fontSize: fitFontSize(remainingLabel, 40, 10, 26) },
                  ]}
                  numberOfLines={1}
                >
                  {remainingLabel}
                </Text>
              </View>
              {remaining > 0 && (
                <Text style={s.balanceOf}>
                  pagado {money(paid(r))} de {money(r.total)}
                </Text>
              )}
            </View>
            <View style={s.track}>
              <ProgressFill ratio={progress(r)} color={C.accent} />
            </View>
          </View>

          {!r.delivered && (
            <View style={s.actions}>
              <PressableScale
                accessibilityLabel={
                  remaining > 0 ? "Registrar abono" : "Marcar como entregado"
                }
                onPress={remaining > 0 ? openPayment : deliver}
                style={s.primary}
              >
                <Text style={s.primaryText}>
                  {remaining > 0 ? "Registrar abono" : "Marcar como entregado"}
                </Text>
              </PressableScale>
              {!!r.phone && (
                <PressableScale
                  accessibilityLabel="Enviar por WhatsApp"
                  onPress={() => void handleWhatsApp()}
                  style={s.secondary}
                >
                  <Icon name="paper-plane-outline" size={18} color={C.accent} />
                  <Text style={s.secondaryText}>Enviar</Text>
                </PressableScale>
              )}
            </View>
          )}

          <GroupedSection background={C.bg}>
              <GroupedRow
                label="Entrega"
                value={
                  r.delivered
                    ? r.deliveredAt
                      ? `Entregado ${dateLabel(r.deliveredAt)}`
                      : "Entregado"
                    : r.due
                      ? dateLabel(r.due)
                      : "Por coordinar"
                }
              />
              <GroupedRow
                label="WhatsApp"
                value={r.phone ? formatStoredPhone(r.phone) : "Sin número"}
              />
              <GroupedRow label="Folio" value={r.id} />
              <GroupedRow label="Apartado el" value={dateLabel(r.date)} />
          </GroupedSection>

          <PaymentHistory item={r} />

          <GroupedSection background={C.bg}>
              <GroupedRow
                label="Compartir resumen"
                icon="share-outline"
                onPress={share}
                chevron={false}
              />
              <GroupedRow
                label="Cancelar apartado"
                danger
                onPress={confirmCancel}
                chevron={false}
              />
          </GroupedSection>
        </View>
      </ScrollView>

      <View style={[s.topBar, { top: insets.top + 8 }]} pointerEvents="box-none">
        <GlassButton icon="chevron-back" label="Atrás" onPress={goBack} />
        <GlassButton icon="share-outline" label="Compartir resumen" onPress={share} />
      </View>
    </View>
  );
}

function GlassButton({
  icon,
  label,
  onPress,
}: {
  icon: "chevron-back" | "share-outline";
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [s.glass, glassBlur, pressed && s.glassPressed]}
    >
      <Icon name={icon} size={20} color="#fff" />
    </Pressable>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.surface },
  missing: { flex: 1, alignItems: "center", gap: 12, backgroundColor: C.surface },
  missingText: { fontSize: 17, color: C.secondary },
  link: { fontSize: 17, color: C.accent, fontWeight: "600" },
  hero: { height: HERO_HEIGHT, overflow: "hidden" },
  heroImage: { width: "100%", height: "100%" },
  heroFallback: { flex: 1, alignItems: "center", justifyContent: "center" },
  heroShade: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 140,
    experimental_backgroundImage:
      "linear-gradient(180deg, rgba(0,0,0,0.4) 0%, rgba(0,0,0,0) 100%)",
  },
  body: {
    marginTop: -40,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: C.surface,
    paddingHorizontal: 20,
    paddingTop: 22,
    gap: 22,
  },
  titleBlock: { gap: 4 },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  client: {
    flex: 1,
    fontSize: 28,
    fontWeight: "700",
    letterSpacing: -0.7,
    color: C.dark,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: C.accentSoft,
  },
  pillDanger: { backgroundColor: C.dangerSoft },
  pillText: { fontSize: 13, fontWeight: "600", color: C.accent },
  danger: { color: C.danger },
  product: { fontSize: 15, lineHeight: 20, color: C.secondary },
  balance: { gap: 10 },
  balanceRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 12,
  },
  balanceMain: { flexShrink: 1 },
  balanceLabel: { fontSize: 13, fontWeight: "500", color: C.secondary },
  balanceValue: {
    fontWeight: "700",
    letterSpacing: -1.4,
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  balanceOf: {
    fontSize: 15,
    fontWeight: "500",
    color: C.secondary,
    paddingBottom: 6,
    textAlign: "right",
    flexShrink: 1,
  },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: C.border,
    overflow: "hidden",
  },
  actions: { flexDirection: "row", gap: 10 },
  primary: {
    flex: 1,
    height: 50,
    borderRadius: 25,
    backgroundColor: C.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: {
    fontSize: 17,
    fontWeight: "600",
    letterSpacing: -0.4,
    color: "#fff",
  },
  secondary: {
    height: 50,
    borderRadius: 25,
    paddingHorizontal: 18,
    backgroundColor: C.fill,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  secondaryText: {
    fontSize: 17,
    fontWeight: "600",
    letterSpacing: -0.4,
    color: C.accent,
  },
  topBar: {
    position: "absolute",
    left: 16,
    right: 16,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  glass: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.25)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  glassPressed: { opacity: 0.7, transform: [{ scale: 0.95 }] },
});
