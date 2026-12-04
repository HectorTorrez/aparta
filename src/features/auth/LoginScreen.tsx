import { PasswordField } from "@/components/inputs/PasswordField";
import { Btn, Field, Icon, PressableScale } from "@/components/ui";
import {
  hasAuthErrors,
  validateLoginFields,
  type AuthUser,
} from "@/domain/auth";
import {
  errorFeedback,
  selectionFeedback,
  successFeedback,
} from "@/services/feedback";
import { useAuthActions, useAuthBiometrics } from "@/state/AuthProvider";
import { useNotify } from "@/state/ToastProvider";
import { C, cardElevation } from "@/theme";
import { initials } from "@/utils/format";
import { router } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AuthShell } from "./AuthShell";
import { SocialAuthButtons } from "./SocialAuthButtons";

const openRegister = () => router.push("/(auth)/register");
const openForgot = () => router.push("/(auth)/forgot-password");
const DEMO_EMAIL = "demo@aparta.sv";
const DEMO_PASSWORD = "Aparta2026!";

type TouchedFields = { email?: boolean; password?: boolean };

export function LoginScreen() {
  const auth = useAuthActions();
  const biometrics = useAuthBiometrics();
  const notify = useNotify();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState<TouchedFields>({});
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [bioAccounts, setBioAccounts] = useState<AuthUser[]>([]);

  const fieldErrors = useMemo(
    () => validateLoginFields({ email, password }),
    [email, password],
  );

  const visibleError = (field: keyof TouchedFields) =>
    submitted || touched[field] ? fieldErrors[field] : undefined;

  const markTouched = useCallback((field: keyof TouchedFields) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  }, []);

  const submit = async () => {
    if (busy) return;
    setSubmitted(true);
    const errors = validateLoginFields({ email, password });
    if (hasAuthErrors(errors)) return;
    setBusy(true);
    try {
      const session = await auth.signIn({ email, password });
      successFeedback();
      notify(`Hola, ${session.user.owner}.`);
    } catch (cause) {
      errorFeedback();
      notify(
        cause instanceof Error
          ? cause.message
          : "No pudimos iniciar sesión. Intenta de nuevo.",
        "error",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSocial = async (provider: "google" | "apple") => {
    if (busy) return;
    selectionFeedback();
    setBusy(true);
    try {
      const session = await auth.signInWithSocial(provider);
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

  const handleBiometrics = async () => {
    if (busy) return;
    selectionFeedback();
    setBusy(true);
    try {
      const result = await auth.signInWithBiometrics();
      if (result.kind === "signed_in") {
        successFeedback();
        notify(`Hola, ${result.session.user.owner}.`);
      } else if (result.kind === "choose") {
        setBioAccounts(result.accounts);
      }
    } catch (cause) {
      errorFeedback();
      notify(
        cause instanceof Error
          ? cause.message
          : "No pudimos verificar tu identidad.",
        "error",
      );
    } finally {
      setBusy(false);
    }
  };

  const pickBiometricAccount = async (userId: string) => {
    if (busy) return;
    selectionFeedback();
    setBusy(true);
    try {
      const session = await auth.completeBiometricAccount(userId);
      setBioAccounts([]);
      successFeedback();
      notify(`Hola, ${session.user.owner}.`);
    } catch (cause) {
      setBioAccounts([]);
      errorFeedback();
      notify(
        cause instanceof Error
          ? cause.message
          : "No pudimos restaurar esta cuenta.",
        "error",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Bienvenido de vuelta"
      subtitle="Inicia sesión para gestionar tus apartados, productos y abonos."
    >
      {biometrics.enabled && (
        <PressableScale
          accessibilityLabel={`Ingresar con ${biometrics.capability.label}`}
          disabled={busy}
          onPress={() => void handleBiometrics()}
          scale={0.98}
          style={s.bioCard}
        >
          <View style={s.bioIcon}>
            <Icon
              name={biometrics.capability.icon}
              size={22}
              color={C.accent}
            />
          </View>
          <View style={s.flex}>
            <Text style={s.bioTitle}>
              Ingresar con {biometrics.capability.label}
            </Text>
            <Text style={s.bioSubtitle}>
              {biometrics.count > 1
                ? "Elige tu cuenta después de verificar"
                : "Acceso rápido y seguro"}
            </Text>
          </View>
          <Icon name="chevron-forward" size={18} color={C.muted} />
        </PressableScale>
      )}

      <View style={s.card}>
        <Field
          label="Correo electrónico"
          value={email}
          set={setEmail}
          placeholder="tu@negocio.com"
          autoCapitalize="none"
          error={visibleError("email")}
          onBlur={() => markTouched("email")}
        />
        <PasswordField
          label="Contraseña"
          value={password}
          onChange={setPassword}
          placeholder="Tu contraseña"
          error={visibleError("password")}
          onBlur={() => markTouched("password")}
        />
        <Pressable
          accessibilityRole="button"
          onPress={openForgot}
          hitSlop={8}
          style={({ pressed }) => [s.forgotBtn, pressed && s.pressed]}
        >
          <Text style={s.forgotText}>¿Olvidaste tu contraseña?</Text>
        </Pressable>
        <Btn
          label={busy ? "Ingresando…" : "Iniciar sesión"}
          tone="accent"
          disabled={busy}
          onPress={() => void submit()}
        />
        {__DEV__ && (
          <Btn
            label="Rellenar cuenta demo"
            secondary
            small
            disabled={busy}
            onPress={() => {
              selectionFeedback();
              setEmail(DEMO_EMAIL);
              setPassword(DEMO_PASSWORD);
            }}
          />
        )}
      </View>

      <SocialAuthButtons busy={busy} onApple={() => void handleSocial("apple")} />

      <View style={s.footer}>
        <Text style={s.footerText}>¿Aún no tienes cuenta?</Text>
        <Pressable
          accessibilityRole="button"
          onPress={openRegister}
          hitSlop={10}
          style={({ pressed }) => pressed && s.pressed}
        >
          <Text style={s.footerLink}>Crear cuenta</Text>
        </Pressable>
      </View>

      <Modal
        visible={bioAccounts.length > 0}
        transparent
        animationType="fade"
        onRequestClose={() => setBioAccounts([])}
      >
        <View style={s.sheetBackdrop}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar selector de cuenta"
            style={StyleSheet.absoluteFill}
            onPress={() => setBioAccounts([])}
          />
          <View
            style={[
              s.sheet,
              { paddingBottom: Math.max(insets.bottom, 16) + 8 },
            ]}
          >
            <View style={s.grabber} />
            <Text style={s.sheetTitle}>Elige tu negocio</Text>
            <Text style={s.sheetSubtitle}>
              Selecciona la cuenta con la que deseas ingresar.
            </Text>
            <View style={s.accountList}>
              {bioAccounts.map((account) => (
                <PressableScale
                  key={account.id}
                  accessibilityLabel={`Ingresar a ${account.storeName}`}
                  disabled={busy}
                  onPress={() => void pickBiometricAccount(account.id)}
                  scale={0.985}
                  style={s.accountRow}
                >
                  <View style={s.avatar}>
                    <Text style={s.avatarText}>
                      {initials(account.storeName || account.owner)}
                    </Text>
                  </View>
                  <View style={s.flex}>
                    <Text style={s.accountStore} numberOfLines={1}>
                      {account.storeName}
                    </Text>
                    <Text style={s.accountOwner} numberOfLines={1}>
                      {account.owner}
                    </Text>
                  </View>
                  <Icon name="chevron-forward" size={16} color={C.muted} />
                </PressableScale>
              ))}
            </View>
          </View>
        </View>
      </Modal>
    </AuthShell>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  bioCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: C.surface,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: "#E8C6BD",
    padding: 16,
    ...cardElevation,
  },
  bioIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: C.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  bioTitle: { fontSize: 15, fontWeight: "700", color: C.dark },
  bioSubtitle: { fontSize: 13, color: C.secondary },
  card: {
    backgroundColor: C.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
    padding: 20,
    gap: 16,
    ...cardElevation,
  },
  forgotBtn: { alignSelf: "flex-end", paddingVertical: 2 },
  forgotText: { fontSize: 13, fontWeight: "600", color: C.accent },
  pressed: { opacity: 0.65 },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingTop: 4,
  },
  footerText: { fontSize: 14, color: C.secondary },
  footerLink: { fontSize: 14, fontWeight: "700", color: C.dark },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: "rgba(25, 28, 22, 0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: C.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingTop: 12,
    gap: 12,
  },
  grabber: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: C.border,
    alignSelf: "center",
    marginBottom: 4,
  },
  sheetTitle: { fontSize: 18, fontWeight: "700", color: C.dark },
  sheetSubtitle: { fontSize: 14, color: C.secondary },
  accountList: { gap: 8, paddingTop: 4 },
  accountRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.borderSubtle,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 13, fontWeight: "700", color: C.accent },
  accountStore: { fontSize: 15, fontWeight: "700", color: C.dark },
  accountOwner: { fontSize: 13, color: C.secondary },
});
