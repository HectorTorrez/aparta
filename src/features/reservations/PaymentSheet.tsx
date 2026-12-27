import { SPRING_PULSE } from "@/components/motion";
import { SuccessBadge } from "@/components/SuccessBadge";
import { QueryErrorState, QueryLoadingState } from "@/components/QueryState";
import {
  Btn,
  Chip,
  FieldError,
  Icon,
  PressableScale,
  ProductImage,
} from "@/components/ui";
import { balance, createPayment } from "@/domain/reservations";
import type { Payment, Reservation } from "@/domain/types";
import { validatePayment, validatePaymentField } from "@/domain/validation";
import { useProductIndex } from "@/queries/productQueries";
import { EMPTY_PROFILE, useProfileQuery } from "@/queries/profileQueries";
import { extractErrorMessage } from "@/queries/queryState";
import {
  useRecordPaymentMutation,
  useReservationQuery,
} from "@/queries/reservationQueries";
import {
  errorFeedback,
  selectionFeedback,
  successFeedback,
} from "@/services/feedback";
import { shareReservationSummary } from "@/services/reservationSummary";
import { openWhatsAppReminder } from "@/services/whatsapp";
import { useThemeColors, useThemedStyles } from "@/state/ThemeProvider";
import { useNotify } from "@/state/ToastProvider";
import { FONTS, type ThemeColors } from "@/theme";
import { today } from "@/utils/dates";
import { fitFontSize, money } from "@/utils/format";
import {
  applyKeypadKey,
  formatAmountInput,
  parseAmount,
  quickPaymentAmounts,
  roundCents,
} from "@/utils/numbers";
import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ReceiptCard } from "./ReceiptCard";

const close = () => (router.canGoBack() ? router.back() : router.replace("/"));

const KEYPAD_ROWS = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  [".", "0", "backspace"],
] as const;

export function PaymentSheet({ reservationId }: { reservationId: string }) {
  const reservationQuery = useReservationQuery(reservationId);
  const { data: profile } = useProfileQuery();
  const products = useProductIndex();
  const recordPaymentMutation = useRecordPaymentMutation();
  const notify = useNotify();
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const amountScale = useSharedValue(1);
  const amountShake = useSharedValue(0);
  const amountMotion = useAnimatedStyle(() => ({
    transform: [
      { translateX: amountShake.get() },
      { scale: amountScale.get() },
    ],
  }));
  const [amount, setAmount] = useState("");
  const [touched, setTouched] = useState(false);
  const [sendReceipt, setSendReceipt] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<{
    reservation: Reservation;
    payment: Payment;
    settled: boolean;
  } | null>(null);

  const store = profile ?? EMPTY_PROFILE;
  const r = reservationQuery.data;

  if (reservationQuery.isPending && !r) {
    return <QueryLoadingState label="Cargando apartado..." />;
  }
  if (reservationQuery.isError && !r) {
    return (
      <QueryErrorState
        message={extractErrorMessage(
          reservationQuery.error,
          "No pudimos cargar este apartado.",
        )}
        onRetry={() => void reservationQuery.refetch()}
      />
    );
  }
  if (!r)
    return <Text style={s.missing}>No encontramos este apartado.</Text>;

  const product = products.get(r.productId);
  const remaining = balance(r);
  const typed = parseAmount(amount);
  const valid = Number.isFinite(typed) && typed > 0 && typed <= remaining;
  const after = valid ? Math.max(0, roundCents(remaining - typed)) : null;
  const error = touched ? validatePaymentField(amount, r) : undefined;
  const choices = [...quickPaymentAmounts(remaining)];

  const triggerPulse = () => {
    if (reduced) return;
    amountScale.set(1.045);
    amountScale.set(withSpring(1, SPRING_PULSE));
  };

  const triggerShake = () => {
    if (reduced) return;
    amountShake.set(
      withSequence(
        withTiming(-8, { duration: 45 }),
        withTiming(7, { duration: 45 }),
        withTiming(-4, { duration: 40 }),
        withTiming(0, { duration: 40 }),
      ),
    );
  };

  const pick = (value: number) => {
    selectionFeedback();
    triggerPulse();
    setAmount(formatAmountInput(value));
    setTouched(true);
  };

  const pressKey = (key: string) => {
    const next = applyKeypadKey(amount, key);
    if (next === amount) {
      errorFeedback();
      triggerShake();
      return;
    }
    const nextValue = parseAmount(next);
    if (Number.isFinite(nextValue) && nextValue > remaining) {
      errorFeedback();
      triggerShake();
    } else {
      selectionFeedback();
      triggerPulse();
    }
    setAmount(next);
    if (key !== "backspace") setTouched(true);
  };

  const submit = async () => {
    if (submitting || recordPaymentMutation.isPending) return;
    setTouched(true);
    const result = validatePayment(amount, r);
    if (!result.ok) {
      errorFeedback();
      triggerShake();
      return;
    }
    const payment = createPayment(result.value, today(), Date.now());
    setSubmitting(true);
    try {
      await recordPaymentMutation.mutateAsync({ reservationId: r.id, payment });
    } catch {
      setSubmitting(false);
      return;
    }
    const updatedReservation: Reservation = {
      ...r,
      payments: [...r.payments, payment],
    };
    const settled = result.value >= remaining;
    successFeedback();
    setSubmitting(false);
    setConfirmed({
      reservation: updatedReservation,
      payment,
      settled,
    });
    if (sendReceipt && r.phone) {
      try {
        await openWhatsAppReminder(
          store.name || "Mi negocio",
          updatedReservation,
          product,
        );
      } catch {
        notify("No pudimos abrir WhatsApp en este dispositivo.", "error");
      }
    }
  };

  if (confirmed) {
    const handleSendWhatsApp = async () => {
      selectionFeedback();
      try {
        const opened = await openWhatsAppReminder(
          store.name || "Mi negocio",
          confirmed.reservation,
          product,
        );
        if (!opened) {
          notify("Este apartado no tiene WhatsApp registrado.", "error");
        }
      } catch {
        notify("No pudimos abrir WhatsApp en este dispositivo.", "error");
      }
    };

    const handleShareReceipt = () => {
      selectionFeedback();
      void shareReservationSummary(
        store.name || "Mi negocio",
        confirmed.reservation,
        product,
        notify,
      );
    };

    return (
      <View style={s.root}>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={s.confirmContent}
        >
          <View style={s.confirmHead}>
            <SuccessBadge />
            <Text style={s.confirmTitle}>
              {confirmed.settled ? "Apartado liquidado" : "Abono registrado"}
            </Text>
          </View>

          <ReceiptCard
            storeName={store.name || "Mi negocio"}
            reservation={confirmed.reservation}
            product={product}
            latestPayment={confirmed.payment}
          />
        </ScrollView>

        <View
          style={[
            s.confirmFooter,
            { paddingBottom: Math.max(insets.bottom, 16) },
          ]}
        >
          {confirmed.reservation.phone ? (
            <Btn
              label="Enviar comprobante por WhatsApp"
              icon="logo-whatsapp"
              onPress={() => void handleSendWhatsApp()}
            />
          ) : (
            <Btn
              label="Compartir comprobante"
              icon="share-outline"
              onPress={handleShareReceipt}
            />
          )}
          <Btn label="Listo" secondary onPress={close} />
        </View>
      </View>
    );
  }

  if (remaining <= 0) {
    return (
      <View style={s.settledBox}>
        <Text style={s.settledTitle}>Este apartado ya está liquidado</Text>
        <Btn label="Volver" secondary onPress={close} />
      </View>
    );
  }

  const displayText = `$${amount || "0"}`;
  const amountSize = fitFontSize(displayText, 60, 7, 36);

  return (
    <View style={s.root}>
      <View style={s.topSection}>
        <View style={s.reservation}>
          <ProductImage uri={product?.image} style={s.photo} />
          <View style={s.reservationText}>
            <Text style={s.client} numberOfLines={1}>
              {r.client}
            </Text>
            <Text style={s.meta} numberOfLines={1}>
              {product?.name || "Producto no disponible"}
            </Text>
          </View>
          <Text style={s.balance}>Resta {money(remaining)}</Text>
        </View>

        <View style={s.amountBlock}>
          <Animated.View style={[s.amountRow, amountMotion]}>
            <Text
              style={[
                s.amountText,
                { fontSize: amountSize },
                !amount && s.placeholder,
              ]}
              numberOfLines={1}
            >
              {displayText}
            </Text>
          </Animated.View>
          {error ? (
            <FieldError message={error} />
          ) : (
            <Text
              style={[
                s.result,
                after === 0 && s.resultSettled,
              ]}
            >
              {after === null
                ? ""
                : after === 0
                  ? "Queda liquidado"
                  : `Quedará debiendo ${money(after)}`}
            </Text>
          )}
        </View>

        <View style={s.chips}>
          {choices.map((value) => (
            <Chip
              key={value}
              label={money(value)}
              selected={amount === formatAmountInput(value)}
              onPress={() => pick(value)}
            />
          ))}
          <Chip
            label={`Liquidar ${money(remaining)}`}
            selected={amount === formatAmountInput(remaining)}
            onPress={() => pick(remaining)}
          />
        </View>
      </View>

      <View style={s.keypadSection}>
        {!!r.phone && (
          <View style={s.receiptRow}>
              <Text style={s.receiptLabel}>Enviar comprobante por WhatsApp</Text>
            <Switch
              accessibilityLabel="Enviar comprobante por WhatsApp"
              value={sendReceipt}
              onValueChange={setSendReceipt}
              trackColor={{ true: colors.green, false: colors.border }}
            />
          </View>
        )}

        <View style={s.keypad}>
          {KEYPAD_ROWS.map((row, rowIndex) => (
            <View key={rowIndex} style={s.keypadRow}>
              {row.map((key) => (
                <PressableScale
                  key={key}
                  accessibilityRole="button"
                  accessibilityLabel={
                    key === "backspace"
                      ? "Borrar último dígito"
                      : key === "."
                        ? "Punto decimal"
                        : key
                  }
                  onPress={() => pressKey(key)}
                  scale={0.88}
                  containerStyle={s.keySlot}
                  style={s.key}
                >
                  {key === "backspace" ? (
                    <Icon name="backspace-outline" size={24} color={colors.dark} />
                  ) : (
                    <Text style={s.keyText}>{key}</Text>
                  )}
                </PressableScale>
              ))}
            </View>
          ))}
        </View>

        <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, 14) }]}>
          <Btn
            label={
              submitting || recordPaymentMutation.isPending
                ? "Registrando…"
                : valid
                  ? `Registrar ${money(typed)}`
                  : "Registrar abono"
            }
            disabled={!valid || submitting || recordPaymentMutation.isPending}
            onPress={() => void submit()}
          />
        </View>
      </View>
    </View>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: C.bg,
      justifyContent: "space-between",
    },
    topSection: {
      flex: 1,
      paddingHorizontal: 16,
      paddingTop: 12,
      justifyContent: "space-between",
      gap: 12,
    },
    settledBox: {
      flex: 1,
      backgroundColor: C.bg,
      padding: 24,
      justifyContent: "center",
      gap: 12,
    },
    settledTitle: {
      fontSize: 22,
      fontFamily: FONTS.bold,
      color: C.dark,
    },
    missing: { padding: 24, fontSize: 17, color: C.secondary },
    reservation: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    photo: { width: 42, height: 42, borderRadius: 10, backgroundColor: C.wash },
    reservationText: { flex: 1, minWidth: 0, gap: 1 },
    client: {
      fontSize: 15,
      fontFamily: FONTS.semibold,
      letterSpacing: -0.3,
      color: C.dark,
    },
    meta: { fontSize: 13, color: C.secondary },
    balance: {
      fontSize: 15,
      fontFamily: FONTS.semibold,
      color: C.dark,
      fontVariant: ["tabular-nums"],
    },
    amountBlock: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
    },
    amountRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
    },
    amountText: {
      fontFamily: FONTS.bold,
      fontWeight: "700",
      letterSpacing: -2.2,
      color: C.dark,
      fontVariant: ["tabular-nums"],
    },
    placeholder: { color: C.tertiary },
    result: {
      minHeight: 20,
      fontSize: 14,
      fontFamily: FONTS.medium,
      color: C.secondary,
    },
    resultSettled: { color: C.green },
    chips: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      justifyContent: "center",
      paddingBottom: 6,
    },
    keypadSection: {
      backgroundColor: C.surface,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      paddingTop: 10,
      paddingHorizontal: 16,
      gap: 6,
    },
    receiptRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 4,
      paddingBottom: 4,
    },
    receiptLabel: {
      fontSize: 14,
      fontFamily: FONTS.medium,
      color: C.secondary,
    },
    keypad: {
      gap: 4,
    },
    keypadRow: {
      flexDirection: "row",
      gap: 8,
    },
    keySlot: {
      flex: 1,
    },
    key: {
      height: 54,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
    },
    keyText: {
      fontSize: 26,
      fontFamily: FONTS.semibold,
      color: C.dark,
      fontVariant: ["tabular-nums"],
    },
    footer: {
      paddingTop: 6,
    },
    confirmContent: {
      paddingHorizontal: 16,
      paddingTop: 20,
      paddingBottom: 24,
      gap: 20,
    },
    confirmHead: {
      alignItems: "center",
      gap: 8,
    },
    confirmTitle: {
      fontSize: 24,
      fontFamily: FONTS.bold,
      fontWeight: "700",
      letterSpacing: -0.6,
      color: C.dark,
      textAlign: "center",
    },
    confirmFooter: {
      paddingHorizontal: 16,
      paddingTop: 10,
      gap: 10,
      backgroundColor: C.bg,
    },
  });
