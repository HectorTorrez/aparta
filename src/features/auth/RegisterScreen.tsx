import * as AppleAuthentication from "expo-apple-authentication";
import { PasswordField } from "@/components/inputs/PasswordField";
import { Btn, Field } from "@/components/ui";
import {
  hasAuthErrors,
  normalizeEmail,
  validateRegisterBusinessStep,
  validateRegisterCredentialsStep,
  validateRegisterFields,
} from "@/domain/auth";
import {
  EMAIL_MAX,
  PASSWORD_MAX,
  PERSON_NAME_MAX,
  STORE_NAME_MAX,
} from "@/domain/limits";
import {
  errorFeedback,
  selectionFeedback,
  successFeedback,
} from "@/services/feedback";
import { useAuthActions } from "@/state/AuthProvider";
import { useThemedStyles } from "@/state/ThemeProvider";
import { useNotify } from "@/state/ToastProvider";
import type { ThemeColors } from "@/theme";
import { router } from "expo-router";
import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
} from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { AuthShell } from "./AuthShell";
import { SocialAuthButtons } from "./SocialAuthButtons";

const openLogin = () => router.replace("/(auth)/login");

type RegisterStep = "business" | "credentials";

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
  const s = useThemedStyles(createStyles);
  const storeNameRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const confirmRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [step, setStep] = useState<RegisterStep>("business");
  const [owner, setOwner] = useState("");
  const [storeName, setStoreName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [touched, setTouched] = useState<TouchedFields>({});
  const [businessSubmitted, setBusinessSubmitted] = useState(false);
  const [credentialsSubmitted, setCredentialsSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);

  const businessErrors = useMemo(
    () => validateRegisterBusinessStep({ owner, storeName }),
    [owner, storeName],
  );

  const credentialsErrors = useMemo(
    () =>
      validateRegisterCredentialsStep({
        email,
        password,
        confirmPassword,
      }),
    [email, password, confirmPassword],
  );

  const visibleBusinessError = (field: "owner" | "storeName") =>
    businessSubmitted || touched[field] ? businessErrors[field] : undefined;

  const visibleCredentialsError = (
    field: "email" | "password" | "confirmPassword",
  ) =>
    credentialsSubmitted || touched[field]
      ? credentialsErrors[field]
      : undefined;

  const markTouched = useCallback((field: keyof TouchedFields) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  }, []);

  const continueToCredentials = () => {
    setBusinessSubmitted(true);
    const errors = validateRegisterBusinessStep({ owner, storeName });
    if (hasAuthErrors(errors)) {
      errorFeedback();
      return;
    }
    selectionFeedback();
    setStep("credentials");
  };

  const backToBusiness = () => {
    selectionFeedback();
    setStep("business");
  };

  const submit = async () => {
    if (busy) return;
    setBusinessSubmitted(true);
    setCredentialsSubmitted(true);
    const input = { owner, storeName, email, password, confirmPassword };
    if (hasAuthErrors(validateRegisterFields(input))) {
      errorFeedback();
      return;
    }
    setBusy(true);
    try {
      await auth.register(input);
      successFeedback();
      notify("Cuenta creada. Inicia sesión para continuar.");
      router.replace({
        pathname: "/(auth)/login",
        params: { email: normalizeEmail(email) },
      });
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

  const handleApple = async () => {
    if (busy) return;
    selectionFeedback();
    setBusy(true);
    try {
      const session = await auth.signInWithSocial("apple");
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

  if (step === "business") {
    return (
      <AuthShell stepProgress={0.5} title="Datos de tu negocio">
        <View style={s.card}>
          <Field
            label="Tu nombre"
            required
            maxLength={PERSON_NAME_MAX}
            value={owner}
            set={setOwner}
            placeholder="Ej. Valeria Gómez"
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            returnKeyType="next"
            onSubmitEditing={() => storeNameRef.current?.focus()}
            error={visibleBusinessError("owner")}
            onBlur={() => markTouched("owner")}
          />
          <Field
            inputRef={storeNameRef}
            label="Nombre de tu negocio"
            required
            maxLength={STORE_NAME_MAX}
            value={storeName}
            set={setStoreName}
            placeholder="Ej. Tienda Aurora"
            autoCapitalize="words"
            returnKeyType="next"
            onSubmitEditing={continueToCredentials}
            error={visibleBusinessError("storeName")}
            onBlur={() => markTouched("storeName")}
          />
          <Btn
            label="Continuar"
            disabled={busy}
            onPress={continueToCredentials}
          />
        </View>

        <SocialAuthButtons
          busy={busy}
          buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_UP}
          onApple={() => void handleApple()}
        />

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

  return (
    <AuthShell stepProgress={1} title="Crea tu cuenta">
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
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
          error={visibleCredentialsError("email")}
          onBlur={() => markTouched("email")}
        />
        <PasswordField
          inputRef={passwordRef}
          label="Contraseña"
          required
          maxLength={PASSWORD_MAX}
          value={password}
          onChange={setPassword}
          placeholder="Mínimo 8 caracteres"
          autoComplete="new-password"
          returnKeyType="next"
          onSubmitEditing={() => confirmRef.current?.focus()}
          showStrength
          error={visibleCredentialsError("password")}
          onBlur={() => markTouched("password")}
        />
        <PasswordField
          inputRef={confirmRef}
          label="Confirmar contraseña"
          required
          maxLength={PASSWORD_MAX}
          value={confirmPassword}
          onChange={setConfirmPassword}
          placeholder="Repite tu contraseña"
          autoComplete="new-password"
          returnKeyType="done"
          onSubmitEditing={() => void submit()}
          error={visibleCredentialsError("confirmPassword")}
          onBlur={() => markTouched("confirmPassword")}
        />
        <Btn
          label={busy ? "Creando cuenta…" : "Crear cuenta"}
          loading={busy}
          disabled={busy}
          onPress={() => void submit()}
        />
        <Btn
          label="Editar datos del negocio"
          secondary
          small
          disabled={busy}
          onPress={backToBusiness}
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
