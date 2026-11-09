import { Btn } from "@/components/ui";
import { Page } from "@/navigation";
import { useStore } from "@/state/StoreProvider";
import { C, commonStyles } from "@/theme";
import { StyleSheet, Text, View } from "react-native";
export function PageHeader({
  page,
  desktop,
  setModal,
  openNew,
}: {
  page: Page;
  desktop: boolean;
  setModal: (modal: "product") => void;
  openNew: () => void;
}) {
  const { store } = useStore();
  return (
    <View
      style={[s.pageHeader, !desktop && { alignItems: "flex-start", gap: 18 }]}
    >
      <View>
        <View style={s.row}>
          <Text style={s.eyebrow}>MENOS ENREDOS, MÁS VENTAS</Text>
          <View style={s.tinyLine} />
        </View>
        <Text style={[s.title, !desktop && { fontSize: 30 }]}>
          {page === "Apartados"
            ? "Tus apartados, en orden"
            : page === "Productos"
              ? "Tu próxima venta empieza aquí"
              : page === "Clientes"
                ? "Personas que confían en ti"
                : `Vas muy bien, ${store.owner}`}
          <Text style={{ color: C.purple }}>.</Text>
        </Text>
        <Text style={s.subtitle}>
          {page === "Apartados"
            ? "Cada abono cuenta. Lleva el control sin perder el hilo."
            : page === "Productos"
              ? "Todo lo que vendes, en un solo lugar."
              : page === "Clientes"
                ? "Sus apartados y saldos, siempre a la mano."
                : "Una mirada a lo que estás construyendo, un abono a la vez."}
        </Text>
      </View>
      <Btn
        label={page === "Productos" ? "Agregar producto" : "Nuevo apartado"}
        icon="add"
        onPress={() => (page === "Productos" ? setModal("product") : openNew())}
      />
    </View>
  );
}
const s = StyleSheet.create({
  ...commonStyles,
  pageHeader: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 20,
    marginBottom: 29,
  },
  tinyLine: { width: 22, height: 1, backgroundColor: "#d4cadf" },
  title: {
    fontSize: 29,
    fontWeight: "600",
    color: "#332d3e",
    letterSpacing: -0.9,
    marginTop: 10,
  },
  subtitle: { color: "#a09aa8", fontSize: 11.5, marginTop: 10, lineHeight: 19 },
});
