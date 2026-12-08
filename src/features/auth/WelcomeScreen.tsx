import { Btn, ProgressFill } from "@/components/ui";
import {
  errorFeedback,
  selectionFeedback,
  successFeedback,
} from "@/services/feedback";
import { useAuthActions } from "@/state/AuthProvider";
import { useThemeColors, useThemedStyles } from "@/state/ThemeProvider";
import { useNotify } from "@/state/ToastProvider";
import { WALLET_COLORS, type ThemeColors } from "@/theme";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BiometricQuickAccess } from "./BiometricQuickAccess";
import { SocialAuthButtons } from "./SocialAuthButtons";

const openRegister = () => router.push("/(auth)/register");
const openLogin = () => router.push("/(auth)/login");
const openPrivacyPolicy = () => router.push("/privacy-policy");

const PREVIEW_CARDS = [
  { client: "Lucía Pérez", product: "Sombrero de palma", owed: "$18.00", ratio: 0.4 },
  { client: "Ana Martínez", product: "Aretes de plata", owed: "$12.50", ratio: 0.65 },
  { client: "Sofía Méndez", product: "Bolso de cuero", owed: "$20.00", ratio: 0.7 },
];

export function WelcomeScreen() {
  const auth = useAuthActions();
  const notify = useNotify();
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const [busy, setBusy] = useState(false);

  const handleApple = async () => {
    if (busy) return;
    selectionFeedback();
    setBusy(true);
    try {
      const session = await auth.signInWithSocial("apple");
      if (session) {
        successFeedback();
        notify("Sesión iniciada.");
      }
    } catch (cause) {
      errorFeedback();
      notify(
        cause instanceof Error
          ? cause.message
          : "No pudimos conectar con Apple.",
        "error",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView edges={["top", "bottom"]} style={s.root}>
      <View style={s.container}>
        <View style={s.stack} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {PREVIEW_CARDS.map((card, index) => (
            <View
              key={card.client}
              style={[
                s.card,
                {
                  backgroundColor: WALLET_COLORS[index],
                  top: index * 58,
                  marginHorizontal: (PREVIEW_CARDS.length - 1 - index) * 8,
                },
              ]}
            >
              <View style={s.cardTop}>
                <View style={s.flex}>
                  <Text style={s.cardClient} numberOfLines={1}>
                    {card.client}
                  </Text>
                  <Text style={s.cardProduct} numberOfLines={1}>
                    {card.product}
                  </Text>
                </View>
                <Text style={s.cardOwed}>{card.owed}</Text>
              </View>
              <View style={s.cardTrack}>
                <ProgressFill ratio={card.ratio} color="#fff" />
              </View>
            </View>
          ))}
          <View style={s.fade} />
        </View>

        <View style={s.copy}>
          <Text style={s.brand}>aparta</Text>
          <Text style={s.headline}>Tus apartados, en orden.</Text>
          <Text style={s.subtitle}>
            Registra anticipos y abonos, y comparte el avance con tus clientes
            por WhatsApp.
          </Text>
        </View>

        <View style={s.actions}>
          <BiometricQuickAccess
            busy={busy}
            onBusyChange={setBusy}
            background={colors.bg}
          />
          <SocialAuthButtons
            busy={busy}
            showDivider={false}
            onApple={() => void handleApple()}
          />
          <Btn
            label="Crear cuenta con correo"
            secondary
            disabled={busy}
            onPress={openRegister}
          />
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            hitSlop={10}
            onPress={openLogin}
            style={({ pressed }) => [s.login, pressed && s.pressed]}
          >
            <Text style={s.loginText}>
              ¿Ya tienes cuenta? <Text style={s.loginLink}>Inicia sesión</Text>
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="link"
            disabled={busy}
            hitSlop={8}
            onPress={openPrivacyPolicy}
            style={({ pressed }) => [s.privacy, pressed && s.pressed]}
          >
            <Text style={s.privacyText}>Política de privacidad</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const createStyles = (C: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
  root: { flex: 1, backgroundColor: C.surface, alignItems: "center" },
  flex: { flex: 1, minWidth: 0 },
  container: {
    flex: 1,
    width: "100%",
    maxWidth: 440,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 12,
    justifyContent: "space-between",
    gap: 20,
  },
  stack: { height: 260, overflow: "hidden" },
  card: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 150,
    borderRadius: 20,
    padding: 18,
    gap: 14,
  },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  cardClient: {
    fontSize: 17,
    fontWeight: "600",
    letterSpacing: -0.4,
    color: "#fff",
  },
  cardProduct: { fontSize: 13, color: "rgba(255,255,255,0.75)", marginTop: 2 },
  cardOwed: {
    fontSize: 20,
    fontWeight: "700",
    letterSpacing: -0.5,
    color: "#fff",
    fontVariant: ["tabular-nums"],
  },
  cardTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.25)",
    overflow: "hidden",
  },
  fade: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 120,
    experimental_backgroundImage: isDark
      ? "linear-gradient(to bottom, rgba(17,24,32,0), #111820)"
      : "linear-gradient(to bottom, rgba(255,255,255,0), #FFFFFF)",
  },
  copy: { gap: 8 },
  brand: {
    fontSize: 44,
    fontWeight: "700",
    letterSpacing: -1.8,
    color: C.accent,
  },
  headline: {
    fontSize: 28,
    lineHeight: 33,
    fontWeight: "700",
    letterSpacing: -0.8,
    color: C.dark,
  },
  subtitle: {
    fontSize: 17,
    lineHeight: 23,
    letterSpacing: -0.3,
    color: C.secondary,
  },
  actions: { gap: 10 },
  login: { alignItems: "center", paddingVertical: 10 },
  pressed: { opacity: 0.55 },
  loginText: { fontSize: 15, color: C.secondary },
  loginLink: { color: C.accent, fontWeight: "600" },
  privacy: { alignItems: "center", paddingVertical: 4 },
  privacyText: { fontSize: 13, color: C.muted },
  });
