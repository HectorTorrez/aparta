import { Icon } from "@/components/ui";
import { balance, paid } from "@/domain/reservations";
import type { Reservation } from "@/domain/types";
import { C, commonStyles } from "@/theme";
import { dateLabel } from "@/utils/dates";
import { money } from "@/utils/format";
import { memo } from "react";
import { StyleSheet, Text, View } from "react-native";

export const PaymentSummary = memo(function PaymentSummary({
  item,
}: {
  item: Reservation;
}) {
  const paidTotal = paid(item);
  const remaining = balance(item);
  return (
    <View style={s.paymentSummary}>
      <View style={s.metricCol}>
        <Text style={s.smallLabel} numberOfLines={1}>
          Total
        </Text>
        <Text
          style={s.summaryValue}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.72}
        >
          {money(item.total)}
        </Text>
      </View>
      <View style={s.divider} />
      <View style={s.metricCol}>
        <Text style={s.smallLabel} numberOfLines={1}>
          Abonado
        </Text>
        <Text
          style={[s.summaryValue, { color: C.green }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.72}
        >
          {money(paidTotal)}
        </Text>
      </View>
      <View style={s.divider} />
      <View style={s.metricCol}>
        <Text style={s.smallLabel} numberOfLines={1}>
          Por pagar
        </Text>
        <Text
          style={[
            s.summaryValue,
            { color: remaining > 0 ? C.accent : C.green },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.72}
        >
          {money(remaining)}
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
      <View style={s.historyHead}>
        <Text style={s.sectionHeading}>Historial de abonos</Text>
        <Text style={s.smallLabel}>
          {item.payments.length} pago{item.payments.length !== 1 ? "s" : ""}
        </Text>
      </View>
      {item.payments.length === 0 ? (
        <View style={s.emptyHistory}>
          <Icon name="receipt-outline" size={20} color={C.muted} />
          <Text style={s.body}>Todavía no hay abonos registrados.</Text>
        </View>
      ) : (
        item.payments
          .slice()
          .reverse()
          .map((p, i) => (
            <View
              key={p.id}
              style={[
                s.historyRow,
                i === item.payments.length - 1 && s.historyRowLast,
              ]}
            >
              <View style={s.historyIcon}>
                <Icon name="checkmark" size={14} color={C.green} />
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
              <Text style={s.amountText}>+{money(p.amount)}</Text>
            </View>
          ))
      )}
    </View>
  );
});

const s = StyleSheet.create({
  ...commonStyles,
  history: { gap: 12 },
  historyHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  flex: { flex: 1 },
  paymentSummary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
    paddingHorizontal: 14,
    backgroundColor: C.bg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.borderSubtle,
    gap: 8,
  },
  metricCol: { flex: 1, gap: 4 },
  divider: {
    width: 1,
    height: 32,
    backgroundColor: C.border,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: "700",
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  emptyHistory: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: C.border,
  },
  historyRowLast: { borderBottomWidth: 0, paddingBottom: 0 },
  historyIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: C.greenSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  amountText: {
    fontSize: 16,
    fontWeight: "600",
    color: C.green,
    fontVariant: ["tabular-nums"],
  },
});
