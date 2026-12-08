import { GroupedRow, GroupedSection } from "@/components/grouped";
import {
  Btn,
  Chip,
  FieldError,
  ProductImage,
  RequiredMark,
} from "@/components/ui";
import { balance, createPayment } from "@/domain/reservations";
import { validatePayment, validatePaymentField } from "@/domain/validation";
import {
  errorFeedback,
  selectionFeedback,
  successFeedback,
} from "@/services/feedback";
import { openWhatsAppReminder } from "@/services/whatsapp";
import { QueryErrorState, QueryLoadingState } from "@/components/QueryState";
import { useProductIndex } from "@/queries/productQueries";
import { EMPTY_PROFILE, useProfileQuery } from "@/queries/profileQueries";
import { extractErrorMessage } from "@/queries/queryState";
import {
  useRecordPaymentMutation,
  useReservationQuery,
} from "@/queries/reservationQueries";
import { useThemeColors, useThemedStyles } from "@/state/ThemeProvider";
import { useNotify } from "@/state/ToastProvider";
import type { ThemeColors } from "@/theme";
import { dateLabel, today } from "@/utils/dates";
import { fitFontSize, money } from "@/utils/format";
import {
  formatAmountInput,
  parseAmount,
  quickPaymentAmounts,
  roundCents,
  sanitizeDecimalInput,
} from "@/utils/numbers";
import { router } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const close = () => (router.canGoBack() ? router.back() : router.replace("/"));

export function PaymentSheet({ reservationId }: { reservationId: string }) {
  const reservationQuery = useReservationQuery(reservationId);
  const { data: profile } = useProfileQuery();
  const products = useProductIndex();
  const recordPaymentMutation = useRecordPaymentMutation();
  const notify = useNotify();
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const [amount, setAmount] = useState("");
  const [touched, setTouched] = useState(false);
  const [sendReceipt, setSendReceipt] = useState(true);
  const [submitting, setSubmitting] = useState(false);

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

  const pick = (value: number) => {
    selectionFeedback();
    setAmount(formatAmountInput(value));
    setTouched(true);
  };

  const submit = async () => {
    if (submitting || recordPaymentMutation.isPending) return;
    setTouched(true);
    const result = validatePayment(amount, r);
    if (!result.ok) {
      errorFeedback();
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
    successFeedback();
    notify(
      result.value >= remaining
        ? "Apartado liquidado por completo."
        : "Abono registrado.",
    );
    close();
    if (sendReceipt && r.phone) {
      try {
        await openWhatsAppReminder(
          store.name || "Mi negocio",
          { ...r, payments: [...r.payments, payment] },
          product,
        );
      } catch {
        notify("No pudimos abrir WhatsApp en este dispositivo.", "error");
      }
    }
  };

  if (remaining <= 0) {
    return (
      <View style={s.settledBox}>
        <Text style={s.settledTitle}>Este apartado ya está liquidado</Text>
        <Text style={s.missing}>No tiene saldo pendiente por cobrar.</Text>
        <Btn label="Volver" secondary onPress={close} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={s.root}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={s.content}
      >
        <View style={s.reservation}>
          <ProductImage uri={product?.image} style={s.photo} />
          <View style={s.reservationText}>
            <Text style={s.client} numberOfLines={1}>
              {r.client}
            </Text>
            <Text style={s.meta} numberOfLines={1}>
              {product?.name || "Producto no disponible"}
            </Text>
            <Text style={s.metaBalance}>Resta {money(remaining)}</Text>
          </View>
        </View>

        <View style={s.amountBlock}>
          <Text style={s.amountLabel}>
            Monto del abono
            <RequiredMark />
          </Text>
          <View style={s.amountRow}>
            <Text
              style={[
                s.amountText,
                { fontSize: fitFontSize(`$${amount || "0"}`, 64, 6, 36) },
                !amount && s.placeholder,
              ]}
            >
              $
            </Text>
            <TextInput
              accessibilityLabel="Monto del abono"
              value={amount}
              onChangeText={(text) => setAmount(sanitizeDecimalInput(text))}
              onBlur={() => amount.trim() && setTouched(true)}
              placeholder="0"
              placeholderTextColor={colors.tertiary}
              keyboardType="decimal-pad"
              autoFocus
              style={[
                s.amountText,
                s.amountInput,
                { fontSize: fitFontSize(`$${amount || "0"}`, 64, 6, 36) },
              ]}
            />
          </View>
          {error ? (
            <FieldError message={error} />
          ) : (
            <Text style={s.result}>
              {after === null
                ? `Máximo ${money(remaining)}`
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

        <GroupedSection>
          <GroupedRow label="Fecha" value={`Hoy, ${dateLabel(today())}`} />
          {!!r.phone && (
            <GroupedRow
              label="Enviar recibo por WhatsApp"
              right={
                <Switch
                  accessibilityLabel="Enviar recibo por WhatsApp"
                  value={sendReceipt}
                  onValueChange={setSendReceipt}
                  trackColor={{ true: "#34C759", false: colors.border }}
                />
              }
            />
          )}
        </GroupedSection>
      </ScrollView>
      <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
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
    </KeyboardAvoidingView>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  settledBox: {
    flex: 1,
    backgroundColor: C.bg,
    padding: 24,
    justifyContent: "center",
    gap: 12,
  },
  settledTitle: { fontSize: 22, fontWeight: "700", color: C.dark },
  missing: { padding: 24, fontSize: 17, color: C.secondary },
  content: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24, gap: 20 },
  reservation: { flexDirection: "row", alignItems: "center", gap: 12 },
  photo: { width: 48, height: 48, borderRadius: 12, backgroundColor: C.wash },
  reservationText: { flex: 1, minWidth: 0 },
  client: { fontSize: 17, fontWeight: "600", letterSpacing: -0.4, color: C.dark },
  meta: { fontSize: 13, color: C.secondary },
  metaBalance: {
    fontSize: 13,
    fontWeight: "600",
    color: C.accent,
    fontVariant: ["tabular-nums"],
  },
  amountBlock: { alignItems: "center", gap: 6, paddingVertical: 12 },
  amountLabel: { fontSize: 13, fontWeight: "600", color: C.secondary },
  amountRow: { flexDirection: "row", alignItems: "center", justifyContent: "center" },
  amountText: {
    fontSize: 64,
    fontWeight: "600",
    letterSpacing: -2.4,
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  placeholder: { color: C.tertiary },
  amountInput: {
    minWidth: 60,
    maxWidth: 300,
    padding: 0,
    textAlign: "left",
    outlineWidth: 0,
  },
  result: { fontSize: 15, fontWeight: "500", color: C.secondary },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center" },
  footer: { paddingHorizontal: 16, paddingTop: 8, backgroundColor: C.bg },
  });
