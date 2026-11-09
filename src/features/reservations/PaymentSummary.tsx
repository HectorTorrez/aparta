import { Icon } from "@/components/ui";
import { balance, money, paid, Reservation } from "@/data";
import { C, commonStyles } from "@/theme";
import { dateLabel } from "@/utils/dates";
import { StyleSheet, Text, View } from "react-native";

export const PaymentSummary = ({ item }: { item: Reservation }) => (
  <View style={s.paymentSummary}>
    <View>
      <Text style={s.smallLabel}>Total del apartado</Text>
      <Text style={s.summaryValue}>{money(item.total)}</Text>
    </View>
    <View>
      <Text style={s.smallLabel}>Ya abonaste</Text>
      <Text style={[s.summaryValue, { color: C.green }]}>
        {money(paid(item))}
      </Text>
    </View>
    <View>
      <Text style={s.smallLabel}>Por pagar</Text>
      <Text style={[s.summaryValue, { color: C.purple }]}>
        {money(balance(item))}
      </Text>
    </View>
  </View>
);
export const PaymentHistory = ({ item }: { item: Reservation }) => (
  <View style={{ gap: 15 }}>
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
            <View style={{ flex: 1 }}>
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
const s = StyleSheet.create({
  ...commonStyles,
  paymentSummary: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 17,
    backgroundColor: "#faf8fd",
    borderRadius: 10,
    gap: 8,
  },
  summaryValue: {
    fontSize: 19,
    fontWeight: "600",
    color: "#625370",
    marginTop: 9,
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderColor: "#f4eff8",
  },
  historyIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#edf6f0",
    alignItems: "center",
    justifyContent: "center",
  },
});
