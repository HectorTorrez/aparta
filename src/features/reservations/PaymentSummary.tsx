import { memo } from "react";
import { Icon } from "@/components/ui";
import { balance, paid } from "@/domain/reservations";
import type { Reservation } from "@/domain/types";
import { C, commonStyles } from "@/theme";
import { dateLabel } from "@/utils/dates";
import { money } from "@/utils/format";
import { StyleSheet, Text, View } from "react-native";

export const PaymentSummary = memo(function PaymentSummary({
  item,
}: {
  item: Reservation;
}) {
  return (
    <View style={s.paymentSummary}>
      <View>
        <Text style={s.smallLabel}>Total</Text>
        <Text style={s.summaryValue}>{money(item.total)}</Text>
      </View>
      <View>
        <Text style={s.smallLabel}>Abonado</Text>
        <Text style={[s.summaryValue, { color: C.green }]}>
          {money(paid(item))}
        </Text>
      </View>
      <View>
        <Text style={s.smallLabel}>Por pagar</Text>
        <Text style={[s.summaryValue, { color: C.accent }]}>
          {money(balance(item))}
        </Text>
      </View>
    </View>
  );
});
export const PaymentHistory = memo(function PaymentHistory({
  item,
}: {
  item: Reservation;
}) {
  return (
    <View style={s.history}>
      <Text style={s.sectionHeading}>Historial de abonos</Text>
      {item.payments.length === 0 ? (
        <Text style={s.body}>Todavía no hay abonos registrados.</Text>
      ) : (
        item.payments
          .slice()
          .reverse()
          .map((p, i) => (
            <View key={p.id} style={s.historyRow}>
              <View style={s.historyIcon}>
                <Icon name="checkmark" size={16} color={C.green} />
              </View>
              <View style={s.flex}>
                <Text style={s.itemTitle}>Abono recibido</Text>
                <Text style={s.smallLabel}>
                  {dateLabel(p.date)} ·{" "}
                  {i === item.payments.length - 1
                    ? "Primer abono"
                    : "Pago registrado"}
                </Text>
              </View>
              <Text style={s.itemTitle}>{money(p.amount)}</Text>
            </View>
          ))
      )}
    </View>
  );
});
const s = StyleSheet.create({
  ...commonStyles,
  history: { gap: 15 },
  flex: { flex: 1 },
  paymentSummary: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 22,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: C.border,
    gap: 8,
  },
  summaryValue: {
    fontSize: 19,
    fontWeight: "600",
    color: C.dark,
    marginTop: 9,
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderColor: C.border,
  },
  historyIcon: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
});
