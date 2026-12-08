import { router } from "expo-router";
import { memo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Icon } from "../../components/ui";
import type { ClientPaymentEntry } from "../../domain/clientStats";
import { useThemeColors, useThemedStyles } from "../../state/ThemeProvider";
import type { ThemeColors } from "../../theme";
import { dateLabel, isIsoDate } from "../../utils/dates";
import { count, money } from "../../utils/format";

const INITIAL_VISIBLE = 5;

const openDetail = (id: string) =>
  router.push({ pathname: "/detail", params: { id } });

const PaymentRow = memo(function PaymentRow({
  entry,
  currentYear,
}: {
  entry: ClientPaymentEntry;
  currentYear: number;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const formattedDate = isIsoDate(entry.date)
    ? dateLabel(entry.date, currentYear)
    : "Sin fecha";
  const amountLabel = `+${money(entry.amount)}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Abono de ${money(entry.amount)} el ${formattedDate} en ${entry.productName}`}
      onPress={() => openDetail(entry.reservationId)}
      style={({ pressed }) => [s.row, pressed && s.pressed]}
    >
      <View style={s.info}>
        <Text style={s.product} numberOfLines={1}>
          {entry.productName}
        </Text>
        <Text style={s.date} numberOfLines={1}>
          {formattedDate}
        </Text>
      </View>
      <Text style={s.amount}>{amountLabel}</Text>
      <Icon name="chevron-forward" size={16} color={colors.tertiary} />
    </Pressable>
  );
});

export function ClientPaymentHistory({
  payments,
  hasReservations,
  currentYear,
}: {
  payments: readonly ClientPaymentEntry[];
  hasReservations: boolean;
  currentYear: number;
}) {
  const s = useThemedStyles(createStyles);
  const [expanded, setExpanded] = useState(false);

  if (!hasReservations) return null;

  const hasOverflow = payments.length > INITIAL_VISIBLE;
  const visible =
    expanded || !hasOverflow ? payments : payments.slice(0, INITIAL_VISIBLE);
  const meta =
    payments.length > 0
      ? `${count(payments.length)} abono${payments.length !== 1 ? "s" : ""}`
      : "Sin abonos";

  return (
    <View style={s.section}>
      <View style={s.sectionHead}>
        <Text style={s.sectionTitle} accessibilityRole="header">
          Historial de pagos
        </Text>
        <Text style={s.sectionMeta}>{meta}</Text>
      </View>

      {payments.length === 0 ? (
        <View style={s.emptyCard}>
          <Text style={s.emptyText}>
            Todavía no hay abonos registrados para este cliente.
          </Text>
        </View>
      ) : (
        <View style={s.card}>
          {visible.map((entry, index) => (
            <View key={entry.id}>
              {index > 0 && <View style={s.separator} />}
              <PaymentRow entry={entry} currentYear={currentYear} />
            </View>
          ))}
          {hasOverflow && (
            <>
              <View style={s.separatorFull} />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  expanded
                    ? "Mostrar menos pagos"
                    : `Ver los ${payments.length} pagos`
                }
                onPress={() => setExpanded((current) => !current)}
                style={({ pressed }) => [s.toggle, pressed && s.pressed]}
              >
                <Text style={s.toggleText}>
                  {expanded
                    ? "Mostrar menos"
                    : `Ver todos (${count(payments.length)})`}
                </Text>
              </Pressable>
            </>
          )}
        </View>
      )}
    </View>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
  section: { gap: 10 },
  sectionHead: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingHorizontal: 4,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.6,
    color: C.dark,
  },
  sectionMeta: {
    fontSize: 14,
    fontWeight: "500",
    color: C.secondary,
    fontVariant: ["tabular-nums"],
  },
  card: {
    backgroundColor: C.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.borderSubtle,
    overflow: "hidden",
  },
  emptyCard: {
    backgroundColor: C.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.borderSubtle,
    padding: 16,
  },
  emptyText: { fontSize: 14, color: C.secondary },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  info: { flex: 1, minWidth: 0, gap: 2 },
  product: {
    fontSize: 16,
    fontWeight: "500",
    letterSpacing: -0.3,
    color: C.dark,
  },
  date: {
    fontSize: 13,
    color: C.secondary,
  },
  amount: {
    fontSize: 16,
    fontWeight: "600",
    letterSpacing: -0.3,
    color: C.accent,
    fontVariant: ["tabular-nums"],
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: C.border,
    marginLeft: 16,
  },
  separatorFull: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: C.border,
  },
  toggle: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
  },
  toggleText: {
    fontSize: 15,
    fontWeight: "600",
    color: C.accent,
  },
  pressed: { backgroundColor: C.wash },
  });
