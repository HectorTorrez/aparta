import { PERSON_NAME_MAX, STORE_NAME_MAX } from "@/domain/limits";
import { PasswordField } from "@/components/inputs/PasswordField";
import { Btn, Field } from "@/components/ui";
import { hasAuthErrors, validateRegisterFields } from "@/domain/auth";
import {
  errorFeedback,
  selectionFeedback,
  successFeedback,
} from "@/services/feedback";
import { useAuthActions } from "@/state/AuthProvider";
import { useNotify } from "@/state/ToastProvider";
import { C, cardElevation } from "@/theme";
import { router } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { AuthShell } from "./AuthShell";
import { SocialAuthButtons } from "./SocialAuthButtons";

const openLogin = () => router.back();

type TouchedFields = {
  owner?: boolean;
  storeName?: boolean;
  email?: boolean;
  password?: boolean;
  confirmPassword?: boolean;
};

export function RegisterScreen() {
  const auth = useAuthActions();
  const notify = useNotify();
  const [owner, setOwner] = useState("");
  const [storeName, setStoreName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [touched, setTouched] = useState<TouchedFields>({});
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);

  const fieldErrors = useMemo(
    () =>
      validateRegisterFields({
        owner,
        storeName,
        email,
        password,
        confirmPassword,
      }),
    [owner, storeName, email, password, confirmPassword],
  );

  const visibleError = (field: keyof TouchedFields) =>
    submitted || touched[field] ? fieldErrors[field] : undefined;

  const markTouched = useCallback((field: keyof TouchedFields) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  }, []);

  const submit = async () => {
    if (busy) return;
    setSubmitted(true);
    const input = { owner, storeName, email, password, confirmPassword };
    if (hasAuthErrors(validateRegisterFields(input))) return;
    setBusy(true);
    try {
      await auth.register(input);
      successFeedback();
      notify("Cuenta creada. ¡Bienvenido a Aparta!");
    } catch (cause) {
      errorFeedback();
      notify(
        cause instanceof Error
          ? cause.message
          : "No pudimos crear tu cuenta. Intenta de nuevo.",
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
        notify("Cuenta conectada.");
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
    <AuthShell
      showBrand={false}
      title="Crea tu cuenta"
      subtitle="Configura tu negocio en menos de un minuto."
    >
      <View style={s.card}>
        <Field
          label="Tu nombre"
          maxLength={PERSON_NAME_MAX}
          value={owner}
          set={setOwner}
          placeholder="Ej. Valeria Gómez"
          autoCapitalize="words"
          error={visibleError("owner")}
          onBlur={() => markTouched("owner")}
        />
        <Field
          label="Nombre de tu negocio"
          maxLength={STORE_NAME_MAX}
          value={storeName}
          set={setStoreName}
          placeholder="Ej. Tienda Aurora"
          error={visibleError("storeName")}
          onBlur={() => markTouched("storeName")}
        />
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
          placeholder="Mínimo 8 caracteres"
          autoComplete="new-password"
          showStrength
          error={visibleError("password")}
          onBlur={() => markTouched("password")}
        />
        <PasswordField
          label="Confirmar contraseña"
          value={confirmPassword}
          onChange={setConfirmPassword}
          placeholder="Repite tu contraseña"
          autoComplete="new-password"
          error={visibleError("confirmPassword")}
          onBlur={() => markTouched("confirmPassword")}
        />
        <Btn
          label={busy ? "Creando cuenta…" : "Crear cuenta"}
          tone="accent"
          disabled={busy}
          onPress={() => void submit()}
        />
      </View>

      <SocialAuthButtons busy={busy} onApple={() => void handleSocial("apple")} />

      <View style={s.footer}>
        <Text style={s.footerText}>¿Ya tienes cuenta?</Text>
        <Pressable
          accessibilityRole="button"
          onPress={openLogin}
          hitSlop={10}
          style={({ pressed }) => pressed && s.pressed}
        >
          <Text style={s.footerLink}>Iniciar sesión</Text>
        </Pressable>
      </View>
    </AuthShell>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: C.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
    padding: 20,
    gap: 16,
    ...cardElevation,
  },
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
});
