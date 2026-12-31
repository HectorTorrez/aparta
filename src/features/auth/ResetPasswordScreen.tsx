import { PasswordField } from "@/components/inputs/PasswordField";
import { Btn } from "@/components/ui";
import { hasAuthErrors, validateResetPasswordFields } from "@/domain/auth";
import { PASSWORD_MAX } from "@/domain/limits";
import { errorFeedback, successFeedback } from "@/services/feedback";
import { useAuthActions } from "@/state/AuthProvider";
import { useThemedStyles } from "@/state/ThemeProvider";
import { useNotify } from "@/state/ToastProvider";
import type { ThemeColors } from "@/theme";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { AuthShell } from "./AuthShell";

const goToLogin = () => router.replace("/(auth)/login");
const goToForgot = () => router.replace("/(auth)/forgot-password");

export function ResetPasswordScreen() {
  const { token: rawToken } = useLocalSearchParams<{ token?: string }>();
  const token = typeof rawToken === "string" ? rawToken : "";
  const auth = useAuthActions();
  const notify = useNotify();
  const s = useThemedStyles(createStyles);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const errors = submitted
    ? validateResetPasswordFields({ token, password, confirmPassword })
    : {};

  const submit = async () => {
    if (busy) return;
    setSubmitted(true);
    const nextErrors = validateResetPasswordFields({
      token,
      password,
      confirmPassword,
    });
    if (hasAuthErrors(nextErrors)) return;
    setBusy(true);
    try {
      await auth.resetPassword(token, password);
      successFeedback();
      setDone(true);
    } catch (cause) {
      errorFeedback();
      notify(
        cause instanceof Error
          ? cause.message
          : "No pudimos actualizar tu contraseña.",
        "error",
      );
    } finally {
      setBusy(false);
    }
  };

  if (!token) {
    return (
      <AuthShell
        showBrand={false}
        title="Enlace no válido"
        subtitle="Está incompleto o ya venció."
      >
        <View style={s.card}>
          <Btn label="Solicitar otro enlace" onPress={goToForgot} />
        </View>
      </AuthShell>
    );
  }

  if (done) {
    return (
      <AuthShell
        showBrand={false}
        title="Contraseña actualizada"
      >
        <View style={s.card}>
          <Btn label="Iniciar sesión" onPress={goToLogin} />
        </View>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      showBrand={false}
      title="Crea una nueva contraseña"
      subtitle="Usa al menos 8 caracteres."
    >
      <View style={s.card}>
        {errors.token ? <Text style={s.error}>{errors.token}</Text> : null}
        <PasswordField
          label="Nueva contraseña"
          required
          value={password}
          onChange={setPassword}
          error={errors.password}
          showStrength
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="next"
          maxLength={PASSWORD_MAX}
        />
        <PasswordField
          label="Confirma la contraseña"
          required
          value={confirmPassword}
          onChange={setConfirmPassword}
          error={errors.confirmPassword}
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="done"
          onSubmitEditing={() => void submit()}
          maxLength={PASSWORD_MAX}
        />
        <Btn
          label={busy ? "Guardando…" : "Guardar contraseña"}
          loading={busy}
          disabled={busy}
          onPress={() => void submit()}
        />
      </View>
    </AuthShell>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: C.surface,
      borderRadius: 14,
      padding: 20,
      gap: 16,
    },
    error: {
      fontSize: 14,
      color: C.danger,
    },
  });
