import { useSyncExternalStore } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { parseSnapshot } from "../domain/clientSnapshot";
import { ClientView } from "./ClientView";
import { Icon } from "../components/ui";
import { C } from "../theme";
function subscribe(listener: () => void) {
  if (Platform.OS !== "web") return () => {};
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}
function getHash() {
  return Platform.OS === "web" ? window.location.hash : "";
}
function getServerHash() {
  return "";
}
export function SharedReservationScreen() {
  const hash = useSyncExternalStore(subscribe, getHash, getServerHash);
  const snapshot = parseSnapshot(hash);
  if (snapshot) return <ClientView publicView={snapshot} />;
  return (
    <SafeAreaView style={s.root}>
      <View style={s.error}>
        <Icon name="link-outline" size={40} color={C.accent} />
        <Text style={s.title}>
          {hash ? "Este enlace no es válido" : "Consulta tu apartado"}
        </Text>
        <Text style={s.body}>
          Pide a tu vendedor el enlace completo de tu apartado para ver el
          producto, los abonos y el saldo.
        </Text>
      </View>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#F6F5F0",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  error: {
    width: "100%",
    maxWidth: 480,
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 32,
    gap: 20,
    alignItems: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "600",
    color: C.dark,
    textAlign: "center",
  },
  body: { fontSize: 16, color: "#74766C", lineHeight: 24, textAlign: "center" },
});
