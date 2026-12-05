import { Btn, Icon, ProgressFill, StatusPill } from "@/components/ui";
import {
  errorFeedback,
  selectionFeedback,
  successFeedback,
} from "@/services/feedback";
import { useAuthActions } from "@/state/AuthProvider";
import { useNotify } from "@/state/ToastProvider";
import { C, cardElevation, commonStyles } from "@/theme";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BiometricQuickAccess } from "./BiometricQuickAccess";
import { SocialAuthButtons } from "./SocialAuthButtons";

const openRegister = () => router.push("/(auth)/register");
const openLogin = () => router.push("/(auth)/login");

export function WelcomeScreen() {
  const auth = useAuthActions();
  const notify = useNotify();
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
        <View style={s.headerRow}>
          <Text style={s.brand}>aparta</Text>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            hitSlop={10}
            onPress={openLogin}
            style={({ pressed }) => [s.headerLogin, pressed && s.pressed]}
          >
            <Text style={s.headerLoginText}>Iniciar sesión</Text>
          </Pressable>
        </View>

        <View style={s.hero}>
          <View style={s.heroCopy}>
            <Text style={s.headline}>
              Tus apartados y abonos, siempre en orden.
            </Text>
            <Text style={s.subtitle}>
              Registra pagos parciales y comparte el avance por WhatsApp en
              segundos.
            </Text>
          </View>

          <View style={s.previewCard}>
            <View style={s.previewHeader}>
              <View style={s.previewIcon}>
                <Icon name="bag-handle-outline" size={19} color={C.accent} />
              </View>
              <View style={s.flex}>
                <Text style={s.previewTitle} numberOfLines={1}>
                  Bolso de cuero artesanal
                </Text>
                <Text style={s.previewClient} numberOfLines={1}>
                  Sofía Méndez · 2 abonos
                </Text>
              </View>
              <StatusPill label="Al día" tone="green" />
            </View>

            <View style={s.previewAmounts}>
              <View>
                <Text style={s.amountCaption}>Abonado</Text>
                <Text style={s.amountPaid}>$45.00</Text>
              </View>
              <View style={s.amountRight}>
                <Text style={s.amountCaption}>Pendiente</Text>
                <Text style={s.amountPending}>$20.00</Text>
              </View>
            </View>

            <View style={commonStyles.progress}>
              <ProgressFill ratio={0.69} color={C.green} />
            </View>

            <View style={s.previewFooter}>
              <View style={s.metaItem}>
                <Icon name="calendar-outline" size={13} color={C.secondary} />
                <Text style={s.metaText}>Vence en 8 días</Text>
              </View>
              <View style={s.metaItem}>
                <Icon name="logo-whatsapp" size={13} color={C.green} />
                <Text style={s.metaText}>Comprobante listo</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={s.actions}>
          <BiometricQuickAccess busy={busy} onBusyChange={setBusy} />
          <Btn
            label="Crear cuenta"
            tone="accent"
            disabled={busy}
            onPress={openRegister}
          />
          <SocialAuthButtons
            busy={busy}
            showDivider={false}
            onApple={() => void handleApple()}
          />
          <Btn
            label="Ya tengo cuenta"
            secondary
            disabled={busy}
            onPress={openLogin}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: C.bg,
    alignItems: "center",
  },
  flex: { flex: 1, minWidth: 0 },
  container: {
    flex: 1,
    width: "100%",
    maxWidth: 440,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    justifyContent: "space-between",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brand: {
    fontSize: 30,
    fontWeight: "700",
    letterSpacing: -1.5,
    color: C.dark,
  },
  headerLogin: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
  },
  headerLoginText: {
    fontSize: 13,
    fontWeight: "600",
    color: C.dark,
  },
  pressed: { opacity: 0.65 },
  hero: {
    gap: 18,
  },
  heroCopy: { gap: 8 },
  headline: {
    fontSize: 28,
    lineHeight: 33,
    fontWeight: "700",
    letterSpacing: -0.7,
    color: C.dark,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 21,
    color: C.secondary,
  },
  previewCard: {
    backgroundColor: C.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
    padding: 16,
    gap: 13,
    ...cardElevation,
  },
  previewHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  previewIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: C.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  previewTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: C.dark,
  },
  previewClient: {
    fontSize: 13,
    color: C.secondary,
    marginTop: 1,
  },
  previewAmounts: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  amountRight: { alignItems: "flex-end" },
  amountCaption: {
    fontSize: 12,
    color: C.muted,
    fontWeight: "500",
  },
  amountPaid: {
    fontSize: 20,
    fontWeight: "700",
    color: C.green,
    fontVariant: ["tabular-nums"],
  },
  amountPending: {
    fontSize: 18,
    fontWeight: "700",
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  previewFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 2,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  metaText: {
    fontSize: 12,
    color: C.secondary,
    fontWeight: "500",
  },
  actions: { gap: 10 },
});
