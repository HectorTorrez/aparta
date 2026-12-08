import { Slot, Stack, router, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  View,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { FixtureToggle } from "../src/components/FixtureToggle";
import { Toast } from "../src/components/Toast";
import { IconButton } from "../src/components/ui";
import { QueryProvider } from "../src/queries/QueryProvider";
import {
  AuthProvider,
  useAuthReady,
  useAuthSession,
} from "../src/state/AuthProvider";
import { useFixture } from "../src/state/fixtureMode";
import {
  ThemeProvider,
  useIsDark,
  useThemeColors,
} from "../src/state/ThemeProvider";
import { ToastProvider } from "../src/state/ToastProvider";

const closeSheet = () =>
  router.canGoBack() ? router.back() : router.replace("/");

function CloseSheet() {
  return <IconButton icon="close" label="Cerrar" onPress={closeSheet} />;
}

function RootNavigation() {
  const authReady = useAuthReady();
  const session = useAuthSession();
  const reduced = useReducedMotion();
  const fixture = useFixture();
  const colors = useThemeColors();
  const isDark = useIsDark();
  const ready = authReady;
  const signedIn = session !== null || fixture !== "real";
  const appAllowed = !ready || signedIn;
  const authAllowed = !ready || !signedIn;

  return (
    <View style={[s.root, { backgroundColor: colors.bg }]}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerTintColor: colors.accent,
          headerBackButtonDisplayMode: "minimal",
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.bg },
          headerTitleStyle: {
            color: colors.dark,
            fontSize: 17,
            fontWeight: "600",
          },
          contentStyle: { backgroundColor: colors.bg },
          animation: reduced ? "fade" : "default",
        }}
      >
        <Stack.Screen name="apartado" options={{ headerShown: false }} />
        <Stack.Screen
          name="privacy-policy"
          options={{
            title: "Política de privacidad",
            presentation: Platform.OS === "ios" ? "formSheet" : "modal",
            sheetAllowedDetents: [0.75, 1],
            sheetGrabberVisible: true,
            headerLeft: CloseSheet,
          }}
        />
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
              headerRight: CloseSheet,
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
        <View style={[s.loadingOverlay, { backgroundColor: colors.bg }]}>
          <ActivityIndicator color={colors.accent} />
        </View>
      )}
      <Toast />
      <FixtureToggle />
    </View>
  );
}

function PublicSlot() {
  const isDark = useIsDark();
  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Slot />
    </>
  );
}

export default function RootLayout() {
  const segments = useSegments();
  if (segments[0] === "apartado")
    return (
      <GestureHandlerRootView style={s.root}>
        <SafeAreaProvider>
          <ThemeProvider>
            <PublicSlot />
          </ThemeProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    );
  return (
    <GestureHandlerRootView style={s.root}>
      <SafeAreaProvider>
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <QueryProvider>
                <RootNavigation />
              </QueryProvider>
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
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
  },
});
