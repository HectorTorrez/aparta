import { Slot, Stack, router, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { FixtureToggle } from "../src/components/FixtureToggle";
import { Toast } from "../src/components/Toast";
import { Icon } from "../src/components/ui";
import {
  AuthProvider,
  useAuthReady,
  useAuthSession,
} from "../src/state/AuthProvider";
import { StoreProvider, useStoreReady } from "../src/state/StoreProvider";
import { useFixture } from "../src/state/fixtureMode";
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
  const storeReady = useStoreReady();
  const authReady = useAuthReady();
  const session = useAuthSession();
  const segments = useSegments();
  const reduced = useReducedMotion();
  const fixture = useFixture();
  const inAuthGroup = segments[0] === "(auth)";
  const signedIn = session !== null || fixture !== "real";

  useEffect(() => {
    if (!authReady || !storeReady) return;
    if (!signedIn && !inAuthGroup) {
      router.replace("/(auth)/welcome");
    } else if (signedIn && inAuthGroup) {
      router.replace("/(tabs)/(home)");
    }
  }, [authReady, storeReady, signedIn, inAuthGroup]);

  return (
    <View style={s.root}>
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
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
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
      {(!storeReady || !authReady) && (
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
            <StoreProvider>
              <RootNavigation />
            </StoreProvider>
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
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
});
