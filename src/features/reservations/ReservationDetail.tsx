import {
  Btn,
  Chip,
  Field,
  Icon,
  ProductImage,
  ProgressFill,
  StatusPill,
} from "@/components/ui";
import {
  balance,
  createPayment,
  isOverdue,
  progressPercent,
  settledOn,
  status,
} from "@/domain/reservations";
import { validatePayment, validatePaymentField } from "@/domain/validation";
import {
  PaymentHistory,
  PaymentSummary,
} from "@/features/reservations/PaymentSummary";
import { shareClientLink } from "@/services/clientLinks";
import {
  destructiveFeedback,
  errorFeedback,
  selectionFeedback,
  successFeedback,
} from "@/services/feedback";
import { openWhatsAppReminder } from "@/services/whatsapp";
import {
  useProductIndex,
  useStore,
  useStoreActions,
} from "@/state/StoreProvider";
import { useNotify } from "@/state/ToastProvider";
import { C, cardElevation, commonStyles } from "@/theme";
import { dateLabel, today } from "@/utils/dates";
import { money } from "@/utils/format";
import {
  formatAmountInput,
  parseAmount,
  quickPaymentAmounts,
  roundCents,
} from "@/utils/numbers";
import { formatStoredPhone } from "@/utils/phone";
import { EASE_OUT } from "@/components/motion";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Alert, Platform, StyleSheet, Text, View } from "react-native";
import Animated, {
  FadeIn,
  LayoutAnimationConfig,
} from "react-native-reanimated";

const SETTLED_ENTER = FadeIn.duration(250).easing(EASE_OUT);

export function ReservationDetail({
  reservationId,
}: {
  reservationId: string;
}) {
  const store = useStore();
  const products = useProductIndex();
  const actions = useStoreActions();
  const notify = useNotify();
  const [amount, setAmount] = useState("");
  const [touched, setTouched] = useState(false);

  const r = useMemo(
    () => store.reservations.find((item) => item.id === reservationId),
    [store.reservations, reservationId],
  );
  const product = r ? products.get(r.productId) : undefined;

  if (!r) return <Text style={s.body}>No encontramos este apartado.</Text>;

  const day = today();
  const remaining = balance(r);
  const overdue = isOverdue(r, day);
  const pct = progressPercent(r);
  const label = overdue ? "Vencido" : status(r);
  const pillTone = r.delivered
    ? "neutral"
    : remaining === 0
      ? "green"
      : "accent";
  const error = touched ? validatePaymentField(amount, r) : undefined;
  const quickAmounts = quickPaymentAmounts(remaining);
  const typedAmount = parseAmount(amount);
  const settledDate = settledOn(r);
  const nextBalance =
    Number.isFinite(typedAmount) && typedAmount > 0 && typedAmount <= remaining
      ? Math.max(0, roundCents(remaining - typedAmount))
      : null;

  const addPayment = () => {
    setTouched(true);
    const result = validatePayment(amount, r);
    if (!result.ok) {
      errorFeedback();
      return;
    }
    actions.recordPayment(
      r.id,
      createPayment(result.value, day, Date.now()),
    );
    successFeedback();
    setAmount("");
    setTouched(false);
    notify(
      result.value >= remaining
        ? "Apartado liquidado por completo."
        : "Abono registrado.",
    );
  };

  const handleWhatsApp = async () => {
    selectionFeedback();
    try {
      await openWhatsAppReminder(store.name || "Mi negocio", r, product);
    } catch {
      errorFeedback();
      notify("No pudimos abrir WhatsApp en este dispositivo.", "error");
    }
  };

  const confirmCancel = () => {
    const message = r.delivered
      ? "Este apartado se eliminará del historial."
      : "Se eliminará este apartado y se devolverá 1 unidad al stock del producto.";
    const perform = () => {
      actions.cancelReservation(r.id);
      destructiveFeedback();
      router.back();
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
    <LayoutAnimationConfig skipEntering>
      <View style={s.card}>
        <View style={s.heroRow}>
          <ProductImage uri={product?.image} style={s.detailImage} />
          <View style={s.flex}>
            <View style={s.heroTop}>
              <Text style={s.clientName}>
                {r.client}
              </Text>
              <StatusPill label={label} tone={pillTone} />
            </View>
            <Text style={s.productName} numberOfLines={2}>
              {product?.name || "Producto no disponible"}
            </Text>
            <Text style={[s.smallLabel, overdue && s.overdueText]}>
              {r.id} · Entrega: {r.due ? dateLabel(r.due) : "Por coordinar"}
            </Text>
            {!!r.phone && (
              <Text style={s.smallLabel}>
                WhatsApp: {formatStoredPhone(r.phone)}
              </Text>
            )}
          </View>
        </View>

        <PaymentSummary item={r} />

        <View style={s.progressBlock}>
          <View style={s.between}>
            <Text style={s.smallLabel}>Progreso de pago</Text>
            <Text style={s.pctText}>{pct}%</Text>
          </View>
          <View style={s.progress}>
            <ProgressFill ratio={pct / 100} color={C.green} />
          </View>
        </View>
      </View>

      {remaining > 0 ? (
        <View style={s.card}>
          <Text style={s.sectionHeading}>Registrar un abono</Text>
          <Field
            label="Monto del abono"
            value={amount}
            set={(val) => {
              setAmount(val);
              if (touched) setTouched(true);
            }}
            placeholder={`Máximo ${money(remaining)}`}
            prefix="$"
            numeric
            error={error}
            onBlur={() => {
              if (amount.trim()) setTouched(true);
            }}
          />
          <View style={s.quickRow}>
            {quickAmounts.map((value) => (
              <Chip
                key={value}
                label={money(value)}
                selected={amount === formatAmountInput(value)}
                onPress={() => {
                  selectionFeedback();
                  setAmount(formatAmountInput(value));
                  setTouched(true);
                }}
              />
            ))}
            <Chip
              label={`Liquidar (${money(remaining)})`}
              selected={amount === formatAmountInput(remaining)}
              onPress={() => {
                selectionFeedback();
                setAmount(formatAmountInput(remaining));
                setTouched(true);
              }}
            />
          </View>
          <Text style={s.previewBalance} numberOfLines={1}>
            {nextBalance !== null ? (
              <>
                Saldo después de este abono:{" "}
                <Text style={s.previewBalanceStrong}>
                  {money(nextBalance)}
                </Text>
              </>
            ) : (
              "Ingresa un monto o elige un acceso rápido."
            )}
          </Text>
          <Btn
            label="Guardar abono"
            icon="checkmark-circle-outline"
            tone="accent"
            onPress={addPayment}
          />
        </View>
      ) : (
        <Animated.View entering={SETTLED_ENTER} style={s.successBanner}>
          <Icon name="checkmark-circle" size={22} color={C.green} />
          <View style={s.flex}>
            <Text style={s.successText}>
              {r.delivered
                ? "Producto entregado"
                : "Apartado pagado por completo"}
            </Text>
            <Text style={s.smallLabel}>
              {r.delivered
                ? r.deliveredAt
                  ? `Entregado el ${dateLabel(r.deliveredAt)}.`
                  : "Este apartado ya fue entregado al cliente."
                : settledDate
                  ? `Liquidado el ${dateLabel(settledDate)}. Ya puedes entregarlo.`
                  : "Ya puedes entregar el producto y marcarlo abajo."}
            </Text>
          </View>
        </Animated.View>
      )}

      {remaining === 0 && !r.delivered && (
        <Animated.View entering={SETTLED_ENTER}>
          <Btn
            label="Marcar como entregado"
            icon="bag-check-outline"
            onPress={() => {
              actions.markDelivered(r.id);
              successFeedback();
              notify("Entrega registrada.");
            }}
          />
        </Animated.View>
      )}

      <View style={s.card}>
        <PaymentHistory item={r} />
      </View>

      <View style={s.shareCard}>
        {!!r.phone && (
          <Btn
            label="Enviar recordatorio por WhatsApp"
            icon="logo-whatsapp"
            onPress={() => void handleWhatsApp()}
          />
        )}
        <Btn
          label="Compartir enlace del apartado"
          secondary
          icon="share-outline"
          onPress={() => void shareClientLink(store, r, notify)}
        />
        <Btn
          label="Cancelar apartado"
          secondary
          icon="trash-outline"
          onPress={confirmCancel}
        />
      </View>
    </LayoutAnimationConfig>
  );
}

const s = StyleSheet.create({
  ...commonStyles,
  flex: { flex: 1, minWidth: 0 },
  card: {
    backgroundColor: C.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 18,
    gap: 16,
    ...cardElevation,
  },
  heroRow: { flexDirection: "row", alignItems: "flex-start", gap: 14 },
  heroTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  clientName: {
    flex: 1,
    minWidth: 0,
    fontSize: 18,
    fontWeight: "700",
    color: C.dark,
    letterSpacing: -0.2,
  },
  productName: { fontSize: 15, fontWeight: "500", color: C.secondary },
  overdueText: { color: C.danger, fontWeight: "600" },
  progressBlock: { gap: 8 },
  pctText: {
    fontSize: 13,
    fontWeight: "700",
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  quickRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  previewBalance: { fontSize: 13, color: C.secondary, minHeight: 19 },
  previewBalanceStrong: {
    fontWeight: "700",
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  successBanner: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: C.greenSoft,
    borderWidth: 1,
    borderColor: "#C8DEC7",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  successText: { color: C.green, fontSize: 15, fontWeight: "700" },
  shareCard: { gap: 10 },
});
