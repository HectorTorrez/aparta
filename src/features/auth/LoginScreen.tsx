import {
  GroupedField,
  GroupedSection,
  groupedStyles,
} from "@/components/grouped";
import { Btn, FieldError, Icon } from "@/components/ui";
import { hasAuthErrors, validateLoginFields } from "@/domain/auth";
import {
  errorFeedback,
  selectionFeedback,
  successFeedback,
} from "@/services/feedback";
import { useAuthActions } from "@/state/AuthProvider";
import { useNotify } from "@/state/ToastProvider";
import { C } from "@/theme";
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
  const [showPassword, setShowPassword] = useState(false);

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
      subtitle="Accede a tus apartados, clientas y pagos sincronizados."
      footer={
        <Btn
          label={busy ? "Ingresando…" : "Iniciar sesión"}
          disabled={busy}
          onPress={() => void submit()}
        />
      }
    >
      <BiometricQuickAccess busy={busy} onBusyChange={setBusy} />

      <View style={s.section}>
        <GroupedSection header="O con tu correo">
          <GroupedField label="Correo">
            <TextInput
              accessibilityLabel="Correo electrónico"
              value={email}
              onChangeText={setEmail}
              onBlur={() => markTouched("email")}
              placeholder="tu@negocio.com"
              placeholderTextColor={C.tertiary}
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              style={[groupedStyles.input, groupedStyles.inputLeft]}
            />
          </GroupedField>
          <GroupedField label="Contraseña">
            <TextInput
              ref={passwordRef}
              accessibilityLabel="Contraseña"
              value={password}
              onChangeText={setPassword}
              onBlur={() => markTouched("password")}
              placeholder="Requerida"
              placeholderTextColor={C.tertiary}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoComplete="current-password"
              textContentType="password"
              returnKeyType="done"
              onSubmitEditing={() => void submit()}
              style={[groupedStyles.input, groupedStyles.inputLeft]}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
              }
              hitSlop={10}
              onPress={() => setShowPassword((value) => !value)}
            >
              <Icon
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={20}
                color={C.muted}
              />
            </Pressable>
          </GroupedField>
        </GroupedSection>
        <FieldError message={visibleError("email") ?? visibleError("password")} />
        <Pressable
          accessibilityRole="button"
          onPress={openForgot}
          hitSlop={8}
          style={({ pressed }) => [s.forgot, pressed && s.pressed]}
        >
          <Text style={s.link}>¿Olvidaste tu contraseña?</Text>
        </Pressable>
      </View>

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

      <SocialAuthButtons busy={busy} onApple={() => void handleApple()} />

      <Pressable
        accessibilityRole="button"
        onPress={openRegister}
        hitSlop={10}
        style={({ pressed }) => [s.footer, pressed && s.pressed]}
      >
        <Text style={s.footerText}>
          ¿Aún no tienes cuenta? <Text style={s.link}>Crear cuenta</Text>
        </Text>
      </Pressable>
    </AuthShell>
  );
}

const s = StyleSheet.create({
  section: { gap: 10 },
  forgot: { paddingHorizontal: 16, paddingVertical: 4 },
  link: { fontSize: 15, fontWeight: "500", color: C.accent },
  pressed: { opacity: 0.55 },
  footer: { alignItems: "center", paddingVertical: 6 },
  footerText: { fontSize: 15, color: C.secondary },
});
