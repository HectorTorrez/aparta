import { router } from "expo-router";
import { memo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Icon } from "../../components/ui";
import type { ClientPaymentEntry } from "../../domain/clientPayments";
import { useThemeColors, useThemedStyles } from "../../state/ThemeProvider";
import { cardElevation, type ThemeColors } from "../../theme";
import { dateLabel, isIsoDate } from "../../utils/dates";
import { money } from "../../utils/format";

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
      <Text style={s.amount}>{money(entry.amount)}</Text>
      <Icon name="chevron-forward" size={16} color={colors.tertiary} />
    </Pressable>
  );
});

export function ClientPaymentHistory({
  payments,
  currentYear,
}: {
  payments: readonly ClientPaymentEntry[];
  currentYear: number;
}) {
  const s = useThemedStyles(createStyles);
  const [expanded, setExpanded] = useState(false);

  if (payments.length === 0) return null;

  const hasOverflow = payments.length > INITIAL_VISIBLE;
  const visible =
    expanded || !hasOverflow ? payments : payments.slice(0, INITIAL_VISIBLE);

  return (
    <View style={s.section}>
      <Text style={s.sectionTitle} accessibilityRole="header">
        Abonos
      </Text>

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
                  ? "Ver menos abonos"
                  : "Ver todos los abonos"
              }
              onPress={() => setExpanded((current) => !current)}
              style={({ pressed }) => [s.toggle, pressed && s.pressed]}
            >
              <Text style={s.toggleText}>
                {expanded ? "Ver menos" : "Ver todos"}
              </Text>
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

const createStyles = (C: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
  section: { gap: 10 },
  sectionTitle: {
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.6,
    color: C.dark,
    paddingHorizontal: 4,
  },
  card: {
    backgroundColor: C.surface,
    borderRadius: 16,
    overflow: "hidden",
    ...(isDark ? {} : cardElevation),
  },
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
    color: C.dark,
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
