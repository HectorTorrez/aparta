import { Icon, IconName } from "@/components/ui";
import { balance, money, paid } from "@/data";
import { useStore } from "@/state/StoreProvider";
import { C, commonStyles } from "@/theme";
import { StyleSheet, Text, View } from "react-native";

export function StatsCards({
  desktop,
  wide,
}: {
  desktop: boolean;
  wide: boolean;
}) {
  const { store } = useStore();
  const active = store.reservations.filter((item) => balance(item) > 0);
  const completed = store.reservations.filter((item) => balance(item) === 0);
  const collected = store.reservations.reduce(
    (sum, item) => sum + paid(item),
    0,
  );
  const pending = store.reservations.reduce(
    (sum, item) => sum + balance(item),
    0,
  );
  return (
    <View style={[s.stats, !desktop && { flexWrap: "wrap" }]}>
      {[
        {
          label: "Apartados activos",
          value: `${active.length.toString().padStart(2, "0")}`,
          icon: "bag-handle-outline",
          color: "#8c76d7",
          bg: "#f0ebfc",
          note: "Sueños que van tomando forma",
          detail: "En curso",
        },
        {
          label: "Total abonado",
          value: money(collected),
          icon: "wallet-outline",
          color: "#58a991",
          bg: "#eaf5f0",
          note: "Cada poquito suma",
          detail: "Recibido",
        },
        {
          label: "Por cobrar",
          value: money(pending),
          icon: "time-outline",
          color: "#c39a53",
          bg: "#fcf3e4",
          note: "Un paso más cerca de la meta",
          detail: "Pendiente",
        },
        {
          label: "Apartados pagados",
          value: completed.length.toString().padStart(2, "0"),
          icon: "checkmark-done-outline",
          color: "#7d9cbd",
          bg: "#eaf1f9",
          note: "Listos para una sonrisa",
          detail: "Completados",
        },
      ].map((stat) => (
        <View
          key={stat.label}
          style={[
            s.statCard,
            !desktop && { minWidth: "46%", flexBasis: "46%" },
          ]}
        >
          <View style={s.between}>
            <Text style={s.statLabel}>{stat.label}</Text>
            <View style={[s.statIcon, { backgroundColor: stat.bg }]}>
              <Icon name={stat.icon as IconName} size={18} color={stat.color} />
            </View>
          </View>
          <Text style={s.statValue}>{stat.value}</Text>
          <View style={s.row}>
            <View style={[s.statusDot, { backgroundColor: stat.color }]} />
            <Text style={s.statNote}>{wide ? stat.note : stat.detail}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}
const s = StyleSheet.create({
  ...commonStyles,
  stats: { flexDirection: "row", gap: 15, marginBottom: 29 },
  statCard: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    padding: 19,
    flex: 1,
  },
  statLabel: { color: "#9992a3", fontSize: 10.5 },
  statIcon: {
    width: 31,
    height: 31,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  statValue: {
    color: "#3b3348",
    fontSize: 28,
    fontWeight: "600",
    letterSpacing: -0.8,
    marginTop: 10,
    marginBottom: 16,
  },
  statNote: { fontSize: 8.5, color: "#aaa4b0" },
});
