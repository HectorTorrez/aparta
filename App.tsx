import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Toast } from "./src/components/Toast";
import { Snapshot, parseSnapshot } from "./src/domain/clientSnapshot";
import { BusinessScreen } from "./src/screens/BusinessScreen";
import { ClientView } from "./src/screens/ClientView";
import { StoreProvider, useStore } from "./src/state/StoreProvider";
import { C } from "./src/theme";
function Aparta() {
  const { ready } = useStore();
  const [linkedSnapshot] = useState(() =>
    Platform.OS === "web" ? parseSnapshot(window.location.hash) : null,
  );
  const [preview, setPreview] = useState<Snapshot | null>(null);
  if (!ready)
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={C.purple} size="large" />
      </View>
    );
  const snapshot = preview || linkedSnapshot;
  return (
    <>
      <StatusBar style="dark" />
      {snapshot ? (
        <ClientView
          publicView={snapshot}
          onBack={preview ? () => setPreview(null) : undefined}
        />
      ) : (
        <BusinessScreen onPreview={setPreview} />
      )}
      <Toast />
    </>
  );
}
export default function App() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <Aparta />
      </StoreProvider>
    </SafeAreaProvider>
  );
}
const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: C.bg,
  },
});
