import * as AppleAuthentication from "expo-apple-authentication";
import { PasswordField } from "@/components/inputs/PasswordField";
import { Btn, Field, Icon } from "@/components/ui";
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
import { useThemeColors, useThemedStyles } from "@/state/ThemeProvider";
import { useNotify } from "@/state/ToastProvider";
import type { ThemeColors } from "@/theme";
import { initials } from "@/utils/format";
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
  const colors = useThemeColors();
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

  const previewStore = storeName.trim() || "Tu negocio";
  const previewOwner = owner.trim() || "Tu nombre";

  if (step === "business") {
    return (
      <AuthShell
        eyebrow="Paso 1 de 2"
        stepProgress={0.5}
        title="Cuéntanos de tu negocio"
        subtitle="Así aparecerá tu tienda en los comprobantes que compartas con tus clientes."
      >
        <View style={s.previewBanner}>
          <View style={s.previewAvatar}>
            <Text style={s.previewAvatarText}>
              {initials(storeName.trim() || owner.trim() || "AP")}
            </Text>
          </View>
          <View style={s.flex}>
            <Text
              style={[s.previewStore, !storeName.trim() && s.previewMuted]}
              numberOfLines={1}
            >
              {previewStore}
            </Text>
            <Text style={s.previewOwner} numberOfLines={1}>
              {previewOwner}
            </Text>
          </View>
        </View>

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
            icon="arrow-forward"
            tone="accent"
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
    <AuthShell
      eyebrow="Paso 2 de 2"
      stepProgress={1}
      title="Protege tu cuenta"
      subtitle="Usa tu correo y una contraseña para guardar y sincronizar tus apartados."
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Editar datos del negocio"
        onPress={backToBusiness}
        style={({ pressed }) => [s.summaryRow, pressed && s.pressed]}
      >
        <View style={s.summaryAvatar}>
          <Text style={s.summaryAvatarText}>
            {initials(storeName.trim() || owner.trim())}
          </Text>
        </View>
        <View style={s.flex}>
          <Text style={s.summaryStore} numberOfLines={1}>
            {storeName.trim()}
          </Text>
          <Text style={s.summaryOwner} numberOfLines={1}>
            {owner.trim()}
          </Text>
        </View>
        <View style={s.editBadge}>
          <Icon name="create-outline" size={18} color={colors.secondary} />
        </View>
      </Pressable>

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
          tone="accent"
          disabled={busy}
          onPress={() => void submit()}
        />
        <Btn
          label="Volver al paso anterior"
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
  flex: { flex: 1, minWidth: 0 },
  previewBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: C.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.borderSubtle,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  previewAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: C.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  previewAvatarText: {
    fontSize: 14,
    fontWeight: "700",
    color: C.accent,
  },
  previewStore: {
    fontSize: 15,
    fontWeight: "700",
    color: C.dark,
  },
  previewMuted: {
    color: C.muted,
  },
  previewOwner: {
    fontSize: 13,
    color: C.secondary,
    marginTop: 1,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: C.surface,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  summaryAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: C.greenSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryAvatarText: {
    fontSize: 13,
    fontWeight: "700",
    color: C.green,
  },
  summaryStore: {
    fontSize: 14,
    fontWeight: "700",
    color: C.dark,
  },
  summaryOwner: {
    fontSize: 12,
    color: C.secondary,
  },
  editBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.wash,
  },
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
