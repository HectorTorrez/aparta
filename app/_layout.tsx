import { Slot, Stack, router, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Toast } from "../src/components/Toast";
import { Icon } from "../src/components/ui";
import { StoreProvider, useStoreReady } from "../src/state/StoreProvider";
import { ToastProvider } from "../src/state/ToastProvider";
import { C } from "../src/theme";
function CloseSheet() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Cerrar"
      onPress={() => router.back()}
      style={s.close}
    >
      <Icon name="close-circle" color={C.muted} size={28} />
    </Pressable>
  );
}
function RootNavigation() {
  const ready = useStoreReady();
  const reduced = useReducedMotion();
  if (!ready)
    return (
      <View style={s.loading}>
        <ActivityIndicator color={C.accent} />
      </View>
    );
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTintColor: C.dark,
          headerBackTitle: "Atrás",
          headerShadowVisible: false,
          contentStyle: { backgroundColor: C.bg },
          animation: reduced ? "fade" : "default",
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="apartado" options={{ headerShown: false }} />
        <Stack.Screen name="detail" options={{ title: "Apartado" }} />
        <Stack.Screen
          name="new"
          options={{
            title: "Nuevo apartado",
            presentation: "modal",
            headerLeft: CloseSheet,
          }}
        />
        <Stack.Screen
          name="product"
          options={{
            title: "Nuevo producto",
            presentation: "modal",
            headerLeft: CloseSheet,
          }}
        />
        <Stack.Screen
          name="profile"
          options={{
            title: "Mi negocio",
            presentation: "modal",
            headerLeft: CloseSheet,
          }}
        />
        <Stack.Screen
          name="help"
          options={{
            title: "Ayuda",
            presentation: Platform.OS === "ios" ? "formSheet" : "modal",
            sheetAllowedDetents: [0.75, 1],
            sheetGrabberVisible: true,
            headerLeft: CloseSheet,
          }}
        />
        <Stack.Screen
          name="client"
          options={{
            title: "Vista del cliente",
            presentation: "modal",
            headerLeft: CloseSheet,
          }}
        />
      </Stack>
      <Toast />
    </>
  );
}
export default function RootLayout() {
  const segments = useSegments();
  if (segments[0] === "apartado")
    return (
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <Slot />
      </SafeAreaProvider>
    );
  return (
    <SafeAreaProvider>
      <ToastProvider>
        <StoreProvider>
          <RootNavigation />
        </StoreProvider>
      </ToastProvider>
    </SafeAreaProvider>
  );
}
const s = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: C.bg,
  },
  close: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
});
