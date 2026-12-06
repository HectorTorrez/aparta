import { Slot, Stack, router, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { FixtureToggle } from "../src/components/FixtureToggle";
import { Toast } from "../src/components/Toast";
import { QueryProvider } from "../src/queries/QueryProvider";
import {
  AuthProvider,
  useAuthReady,
  useAuthSession,
} from "../src/state/AuthProvider";
import { useFixture } from "../src/state/fixtureMode";
import { ToastProvider } from "../src/state/ToastProvider";
import { C } from "../src/theme";

const closeSheet = () =>
  router.canGoBack() ? router.back() : router.replace("/");

function CloseSheet() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Cancelar"
      hitSlop={8}
      onPress={closeSheet}
      style={({ pressed }) => [s.close, pressed && s.pressed]}
    >
      <Text style={s.closeText}>Cancelar</Text>
    </Pressable>
  );
}

function DoneSheet() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Listo"
      hitSlop={8}
      onPress={closeSheet}
      style={({ pressed }) => [s.close, pressed && s.pressed]}
    >
      <Text style={[s.closeText, s.doneText]}>Listo</Text>
    </Pressable>
  );
}

function RootNavigation() {
  const authReady = useAuthReady();
  const session = useAuthSession();
  const reduced = useReducedMotion();
  const fixture = useFixture();
  const ready = authReady;
  const signedIn = session !== null || fixture !== "real";
  const appAllowed = !ready || signedIn;
  const authAllowed = !ready || !signedIn;

  return (
    <View style={s.root}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTintColor: C.accent,
          headerBackTitle: "Atrás",
          headerShadowVisible: false,
          headerStyle: { backgroundColor: C.bg },
          headerTitleStyle: { color: C.dark, fontSize: 17, fontWeight: "600" },
          contentStyle: { backgroundColor: C.bg },
          animation: reduced ? "fade" : "default",
        }}
      >
        <Stack.Screen name="apartado" options={{ headerShown: false }} />
        <Stack.Protected guard={authAllowed} redirectTo="/(tabs)/(home)">
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={appAllowed} redirectTo="/(auth)/welcome">
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="detail" options={{ headerShown: false }} />
          <Stack.Screen
            name="pay"
            options={{
              title: "Registrar abono",
              presentation: "modal",
              headerLeft: CloseSheet,
            }}
          />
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
              title: "Producto",
              presentation: "modal",
              headerLeft: CloseSheet,
            }}
          />
          <Stack.Screen
            name="cliente"
            options={{
              title: "Nuevo cliente",
              presentation: "modal",
              headerLeft: CloseSheet,
            }}
          />
          <Stack.Screen
            name="profile"
            options={{
              title: "Cuenta",
              presentation: "modal",
              headerLeft: () => null,
              headerRight: DoneSheet,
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
        </Stack.Protected>
      </Stack>
      {!authReady && (
        <View style={s.loadingOverlay}>
          <ActivityIndicator color={C.accent} />
        </View>
      )}
      <Toast />
      <FixtureToggle />
    </View>
  );
}

export default function RootLayout() {
  const segments = useSegments();
  if (segments[0] === "apartado")
    return (
      <GestureHandlerRootView style={s.root}>
        <SafeAreaProvider>
          <StatusBar style="dark" />
          <Slot />
        </SafeAreaProvider>
      </GestureHandlerRootView>
    );
  return (
    <GestureHandlerRootView style={s.root}>
      <SafeAreaProvider>
        <ToastProvider>
          <AuthProvider>
            <QueryProvider>
              <RootNavigation />
            </QueryProvider>
          </AuthProvider>
        </ToastProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 50,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: C.bg,
  },
  close: {
    minHeight: 44,
    justifyContent: "center",
  },
  closeText: { fontSize: 17, letterSpacing: -0.4, color: C.accent },
  doneText: { fontWeight: "600" },
  pressed: { opacity: 0.5 },
});
