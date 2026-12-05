import { PasswordField } from "@/components/inputs/PasswordField";
import { Btn, Field } from "@/components/ui";
import { hasAuthErrors, validateLoginFields } from "@/domain/auth";
import {
  errorFeedback,
  selectionFeedback,
  successFeedback,
} from "@/services/feedback";
import { useAuthActions } from "@/state/AuthProvider";
import { useNotify } from "@/state/ToastProvider";
import { C, cardElevation } from "@/theme";
import { router, useLocalSearchParams } from "expo-router";
import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
} from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { AuthShell } from "./AuthShell";
import { BiometricQuickAccess } from "./BiometricQuickAccess";
import { SocialAuthButtons } from "./SocialAuthButtons";

const openRegister = () => router.replace("/(auth)/register");
const openForgot = () => router.push("/(auth)/forgot-password");
const DEMO_EMAIL = "demo@aparta.sv";
const DEMO_PASSWORD = "Aparta2026!";

type TouchedFields = { email?: boolean; password?: boolean };

export function LoginScreen() {
  const auth = useAuthActions();
  const notify = useNotify();
  const params = useLocalSearchParams<{ email?: string }>();
  const initialEmail = typeof params.email === "string" ? params.email : "";
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState<TouchedFields>({});
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);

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
    if (hasAuthErrors(errors)) {
      errorFeedback();
      return;
    }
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
    <AuthShell
      title="Inicia sesión"
      subtitle="Accede a tus apartados, clientes y pagos sincronizados."
    >
      <BiometricQuickAccess busy={busy} onBusyChange={setBusy} />

      <View style={s.card}>
        <Field
          label="Correo electrónico"
          value={email}
          set={setEmail}
          placeholder="tu@negocio.com"
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
          error={visibleError("email")}
          onBlur={() => markTouched("email")}
        />
        <PasswordField
          inputRef={passwordRef}
          label="Contraseña"
          value={password}
          onChange={setPassword}
          placeholder="Tu contraseña"
          returnKeyType="done"
          onSubmitEditing={() => void submit()}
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

      <SocialAuthButtons busy={busy} onApple={() => void handleApple()} />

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
});
