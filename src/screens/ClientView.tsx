import { Btn, Icon } from "@/components/ui";
import { balance, paid } from "@/data";
import { Snapshot } from "@/domain/clientSnapshot";
import {
  PaymentHistory,
  PaymentSummary,
} from "@/features/reservations/PaymentSummary";
import { C, commonStyles } from "@/theme";
import { StatusBar } from "expo-status-bar";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export function ClientView({
  publicView,
  onBack,
}: {
  publicView: Snapshot;
  onBack?: () => void;
}) {
  return (
    <SafeAreaView style={s.publicRoot}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={s.publicContent}>
        <Text style={s.logo}>
          aparta<Text style={{ color: C.purple }}>.</Text>
        </Text>
        <View style={s.publicCard}>
          <View style={s.publicCheck}>
            <Icon name="bag-check-outline" size={32} color={C.purple} />
          </View>
          <Text style={s.eyebrow}>{publicView.store}</Text>
          <Text style={s.publicTitle}>
            ¡Hola, {publicView.reservation.client.split(" ")[0]}!
          </Text>
          <Text style={s.body}>
            Tu apartado está aquí. Cada abono te acerca más.
          </Text>
          <View style={[s.detailProduct, { marginTop: 28 }]}>
            <Image
              source={{ uri: publicView.product.image }}
              style={s.detailImage}
            />
            <View>
              <Text style={s.itemTitle}>{publicView.product.name}</Text>
              <Text style={s.body}>{publicView.reservation.id}</Text>
            </View>
          </View>
          <PaymentSummary item={publicView.reservation} />
          <View style={s.progress}>
            <View
              style={[
                s.progressFill,
                {
                  width: `${Math.min(100, (paid(publicView.reservation) / publicView.reservation.total) * 100)}%`,
                },
              ]}
            />
          </View>
          <Text style={[s.body, { textAlign: "center", marginBottom: 28 }]}>
            {balance(publicView.reservation) === 0
              ? "¡Tu apartado está pagado!"
              : "¡Vas muy bien! Sigue a tu ritmo."}
          </Text>
          <PaymentHistory item={publicView.reservation} />
          <Text style={[s.smallLabel, { marginTop: 28, lineHeight: 19 }]}>
            Copia del saldo al{" "}
            {new Date(publicView.generated).toLocaleString("es")}. Solicita un
            nuevo enlace a tu vendedor después de cada abono.
          </Text>
        </View>
        {onBack && (
          <Btn
            label="Volver a mi negocio"
            icon="arrow-back"
            secondary
            onPress={onBack}
          />
        )}
        <Text style={s.footerText}>Cuentas claras, clientes felices. ✧</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  ...commonStyles,
  publicRoot: { flex: 1, backgroundColor: "#f6f3fa" },
  publicContent: { alignItems: "center", padding: 24, paddingTop: 40, gap: 25 },
  publicCard: {
    width: "100%",
    maxWidth: 500,
    backgroundColor: "#fff",
    padding: 28,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#eae3f3",
    gap: 17,
  },
  publicCheck: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: "#f0eafa",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 5,
  },
  publicTitle: {
    fontSize: 27,
    color: "#5e4b70",
    fontWeight: "600",
    letterSpacing: -0.8,
  },
});
