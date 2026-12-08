import {
  GroupedField,
  GroupedSection,
} from "@/components/grouped";
import { useGroupedStyles } from "@/components/groupedStyles";
import { Btn, Icon } from "@/components/ui";
import { validateLoginFields } from "@/domain/auth";
import { EMAIL_MAX, PASSWORD_MAX } from "@/domain/limits";
import { firstFieldError } from "@/domain/validation";
import {
  errorFeedback,
  selectionFeedback,
  successFeedback,
} from "@/services/feedback";
import { useAuthActions } from "@/state/AuthProvider";
import { useThemeColors, useThemedStyles } from "@/state/ThemeProvider";
import { useNotify } from "@/state/ToastProvider";
import type { ThemeColors } from "@/theme";
import { router, useLocalSearchParams } from "expo-router";
import {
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

export function LoginScreen() {
  const auth = useAuthActions();
  const notify = useNotify();
  const colors = useThemeColors();
  const groupedStyles = useGroupedStyles();
  const s = useThemedStyles(createStyles);
  const params = useLocalSearchParams<{ email?: string }>();
  const initialEmail = typeof params.email === "string" ? params.email : "";
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const submit = async () => {
    if (busy) return;
    const fieldError = firstFieldError(validateLoginFields({ email, password }), [
      "email",
      "password",
    ]);
    if (fieldError) {
      errorFeedback();
      notify(fieldError, "error");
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
          <GroupedField label="Correo" required>
            <TextInput
              accessibilityLabel="Correo electrónico"
              value={email}
              onChangeText={setEmail}
              maxLength={EMAIL_MAX}
              placeholder="tu@negocio.com"
              placeholderTextColor={colors.tertiary}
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
          <GroupedField label="Contraseña" required>
            <TextInput
              ref={passwordRef}
              accessibilityLabel="Contraseña"
              value={password}
              onChangeText={setPassword}
              maxLength={PASSWORD_MAX}
              placeholder="Requerida"
              placeholderTextColor={colors.tertiary}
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
                color={colors.muted}
              />
            </Pressable>
          </GroupedField>
        </GroupedSection>
        <Pressable
          accessibilityRole="button"
          onPress={openForgot}
          hitSlop={8}
          style={({ pressed }) => [s.forgot, pressed && s.pressed]}
        >
          <Text style={s.link}>¿Olvidaste tu contraseña?</Text>
        </Pressable>
      </View>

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

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    section: { gap: 10 },
    forgot: { paddingHorizontal: 16, paddingVertical: 4 },
    link: { fontSize: 15, fontWeight: "500", color: C.accent },
    pressed: { opacity: 0.55 },
    footer: { alignItems: "center", paddingVertical: 6 },
    footerText: { fontSize: 15, color: C.secondary },
  });
