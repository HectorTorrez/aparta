import { Btn, Field, Icon } from "@/components/ui";
import { validateForgotPasswordEmail } from "@/domain/auth";
import { EMAIL_MAX } from "@/domain/limits";
import { errorFeedback, successFeedback } from "@/services/feedback";
import { useAuthActions } from "@/state/AuthProvider";
import { useThemeColors, useThemedStyles } from "@/state/ThemeProvider";
import { useNotify } from "@/state/ToastProvider";
import type { ThemeColors } from "@/theme";
import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { AuthShell } from "./AuthShell";

const backToLogin = () => router.back();

export function ForgotPasswordScreen() {
  const auth = useAuthActions();
  const notify = useNotify();
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const emailError =
    submitted || touched ? validateForgotPasswordEmail(email) : undefined;

  const submit = async () => {
    if (busy) return;
    setSubmitted(true);
    const error = validateForgotPasswordEmail(email);
    if (error) return;
    setBusy(true);
    try {
      await auth.requestReset(email);
      successFeedback();
      setSent(true);
      notify("Revisa tu bandeja de entrada.");
    } catch (cause) {
      errorFeedback();
      notify(
        cause instanceof Error
          ? cause.message
          : "No pudimos enviar el correo de recuperación.",
        "error",
      );
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <AuthShell
        showBrand={false}
        title="Correo enviado"
        subtitle="Si existe una cuenta con ese correo, recibirás instrucciones para restablecer tu contraseña."
      >
        <View style={s.successCard}>
          <View style={s.successIcon}>
            <Icon name="mail-open-outline" size={28} color={colors.green} />
          </View>
          <Text style={s.sentEmail}>{email.trim().toLowerCase()}</Text>
          <Btn
            label="Volver a iniciar sesión"
            tone="accent"
            onPress={backToLogin}
          />
          <Btn
            label="Enviar de nuevo"
            secondary
            disabled={busy}
            onPress={() => void submit()}
          />
        </View>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      showBrand={false}
      title="Recupera tu acceso"
      subtitle="Ingresa el correo con el que te registraste y te enviaremos un enlace para crear una nueva contraseña."
    >
      <View style={s.card}>
        <Field
          label="Correo electrónico"
          required
          maxLength={EMAIL_MAX}
          value={email}
          set={setEmail}
          placeholder="tu@negocio.com"
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
          returnKeyType="send"
          onSubmitEditing={() => void submit()}
          error={emailError}
          onBlur={() => setTouched(true)}
        />
        <Btn
          label={busy ? "Enviando…" : "Enviar instrucciones"}
          tone="accent"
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
  successCard: {
    backgroundColor: C.surface,
    borderRadius: 14,
    padding: 24,
    gap: 14,
  },
  successIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: C.greenSoft,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  sentEmail: {
    fontSize: 15,
    fontWeight: "600",
    color: C.dark,
    textAlign: "center",
  },
  });
