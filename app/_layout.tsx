import { PlusJakartaSans_400Regular } from "@expo-google-fonts/plus-jakarta-sans/400Regular";
import { PlusJakartaSans_500Medium } from "@expo-google-fonts/plus-jakarta-sans/500Medium";
import { PlusJakartaSans_600SemiBold } from "@expo-google-fonts/plus-jakarta-sans/600SemiBold";
import { PlusJakartaSans_700Bold } from "@expo-google-fonts/plus-jakarta-sans/700Bold";
import { PlusJakartaSans_800ExtraBold } from "@expo-google-fonts/plus-jakarta-sans/800ExtraBold";
import { useFonts } from "expo-font";
import { Stack, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  Platform,
  StyleSheet,
  View,
} from "react-native";
import { Spinner } from "@/components/arc/spinner";
import { useReducedMotion } from "react-native-reanimated";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Toast } from "../src/components/Toast";
import { IconButton } from "../src/components/ui";
import { QueryProvider } from "../src/queries/QueryProvider";
import {
  AuthProvider,
  useAuthReady,
  useAuthSession,
} from "../src/state/AuthProvider";
import {
  ThemeProvider,
  useIsDark,
  useThemeColors,
} from "../src/state/ThemeProvider";
import { ToastProvider } from "../src/state/ToastProvider";

const closeSheet = () =>
  router.canGoBack() ? router.back() : router.replace("/");

function CloseSheet() {
  return <IconButton plain icon="close" label="Cerrar" onPress={closeSheet} />;
}

function RootNavigation() {
  const authReady = useAuthReady();
  const session = useAuthSession();
  const reduced = useReducedMotion();
  const colors = useThemeColors();
  const isDark = useIsDark();
  const ready = authReady;
  const signedIn = session !== null;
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
            fontFamily: "PlusJakartaSans_600SemiBold",
          },
          contentStyle: { backgroundColor: colors.bg },
          animation: reduced ? "fade" : "default",
        }}
      >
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
              title: "Crear apartado",
            }}
          />
          <Stack.Screen
            name="product"
            options={{
              title: "Agregar producto",
              presentation: "modal",
              headerLeft: CloseSheet,
            }}
          />
          <Stack.Screen
            name="cliente"
            options={{
              title: "Agregar cliente",
              presentation: "modal",
              headerLeft: CloseSheet,
            }}
          />
          <Stack.Screen
            name="profile"
            options={{
              title: "Cuenta",
            }}
          />
          <Stack.Screen
            name="brand"
            options={{
              title: "Marca en tus enlaces",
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
          <Spinner accessibilityLabel="Cargando" />
        </View>
      )}
      <Toast />
    </View>
  );
}

export default function RootLayout() {
  useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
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
