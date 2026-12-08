import { PERSON_NAME_MAX, STORE_NAME_MAX } from "@/domain/limits";
import {
  GroupedField,
  GroupedRow,
  GroupedSection,
} from "@/components/grouped";
import { groupedStyles } from "@/components/groupedStyles";
import { QueryLoadingState } from "@/components/QueryState";
import { Btn, FieldError } from "@/components/ui";
import {
  hasFieldErrors,
  validateProfile,
  validateProfileFields,
} from "@/domain/validation";
import {
  errorFeedback,
  selectionFeedback,
  successFeedback,
} from "@/services/feedback";
import {
  useAuthActions,
  useAuthBiometrics,
  useAuthSession,
} from "@/state/AuthProvider";
import {
  EMPTY_PROFILE,
  useProfileQuery,
  useUpdateProfileMutation,
} from "@/queries/profileQueries";
import { useNotify } from "@/state/ToastProvider";
import { C } from "@/theme";
import { initials } from "@/utils/format";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Platform,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";

type TouchedFields = { owner?: boolean; name?: boolean };

const PROVIDER_LABELS = { google: "Google", apple: "Apple" } as const;

const providerLabel = (provider: string) =>
  provider in PROVIDER_LABELS
    ? PROVIDER_LABELS[provider as keyof typeof PROVIDER_LABELS]
    : "Correo";

export function ProfileForm({
  onComplete,
  onHelp,
  onPrivacyPolicy,
  onSignedOut,
}: {
  onComplete: () => void;
  onHelp: () => void;
  onPrivacyPolicy: () => void;
  onSignedOut: () => void;
}) {
  const profileQuery = useProfileQuery();
  const store = profileQuery.data ?? EMPTY_PROFILE;
  const updateProfileMutation = useUpdateProfileMutation();
  const session = useAuthSession();
  const biometrics = useAuthBiometrics();
  const auth = useAuthActions();
  const notify = useNotify();
  const [owner, setOwner] = useState(store.owner);
  const [storeName, setStoreName] = useState(store.name);
  const [touched, setTouched] = useState<TouchedFields>({});
  const [submitted, setSubmitted] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [togglingBio, setTogglingBio] = useState(false);
  const [hydrated, setHydrated] = useState(Boolean(profileQuery.data));

  useEffect(() => {
    if (hydrated || !profileQuery.data) return;
    setOwner(profileQuery.data.owner);
    setStoreName(profileQuery.data.name);
    setHydrated(true);
  }, [hydrated, profileQuery.data]);

  const fieldErrors = useMemo(
    () => validateProfileFields({ owner, name: storeName }),
    [owner, storeName],
  );

  const visibleError = (field: keyof TouchedFields) =>
    submitted || touched[field] ? fieldErrors[field] : undefined;

  const markTouched = useCallback((field: keyof TouchedFields) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  }, []);

  if (profileQuery.isPending && !profileQuery.data) {
    return <QueryLoadingState label="Cargando perfil..." />;
  }

  const saveProfile = () => {
    setSubmitted(true);
    const errors = validateProfileFields({ owner, name: storeName });
    if (hasFieldErrors(errors)) return;
    const result = validateProfile({ owner, name: storeName });
    if (!result.ok) return;
    updateProfileMutation.mutate(result.value);
    successFeedback();
    onComplete();
    notify("Tu cuenta se actualizó.");
  };

  const handleSignOut = async () => {
    if (signingOut || deletingAccount) return;
    setSigningOut(true);
    try {
      await auth.signOut();
      onSignedOut();
      notify("Sesión cerrada.");
    } finally {
      setSigningOut(false);
    }
  };

  const executeDeleteAccount = async () => {
    if (deletingAccount || signingOut) return;
    setDeletingAccount(true);
    try {
      await auth.deleteAccount();
      successFeedback();
      onSignedOut();
      notify("Tu cuenta y tus datos fueron eliminados.");
    } catch (cause) {
      errorFeedback();
      notify(
        cause instanceof Error
          ? cause.message
          : "No pudimos eliminar tu cuenta. Intenta de nuevo.",
        "error",
      );
    } finally {
      setDeletingAccount(false);
    }
  };

  const confirmDeleteAccount = () => {
    if (deletingAccount || signingOut) return;
    const message =
      "Se eliminarán permanentemente tu cuenta, tus productos, clientes, apartados y abonos. Esta acción no se puede deshacer.";
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm(message)) {
        void executeDeleteAccount();
      }
      return;
    }
    Alert.alert("¿Eliminar cuenta?", message, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar cuenta",
        style: "destructive",
        onPress: () => void executeDeleteAccount(),
      },
    ]);
  };

  const handleToggleBiometrics = async (nextValue: boolean) => {
    if (togglingBio) return;
    selectionFeedback();
    setTogglingBio(true);
    try {
      const enabled = await auth.setBiometricEnabled(nextValue);
      if (nextValue && enabled) {
        successFeedback();
        notify(`Acceso con ${biometrics.capability.label} activado.`);
      } else if (!nextValue) {
        notify(`Acceso con ${biometrics.capability.label} desactivado.`);
      }
    } catch (cause) {
      errorFeedback();
      notify(
        cause instanceof Error
          ? cause.message
          : "No pudimos actualizar la configuración biométrica.",
        "error",
      );
    } finally {
      setTogglingBio(false);
    }
  };

  const dirty = owner !== store.owner || storeName !== store.name;
  const displayName = owner.trim() || storeName.trim() || "Mi negocio";

  return (
    <>
      <View style={s.hero}>
        <View style={s.avatar}>
          <Text style={s.initials}>{initials(displayName)}</Text>
        </View>
        <Text style={s.name} numberOfLines={1}>
          {displayName}
        </Text>
        {session && <Text style={s.email}>{session.user.email}</Text>}
        {session && (
          <Text style={s.provider}>
            Cuenta activa · {providerLabel(session.user.provider)}
          </Text>
        )}
      </View>

      <View style={s.section}>
        <GroupedSection header="Negocio">
          <GroupedField label="Negocio">
            <TextInput
              accessibilityLabel="Nombre de tu negocio"
              value={storeName}
              onChangeText={setStoreName}
              onBlur={() => markTouched("name")}
              maxLength={STORE_NAME_MAX}
              placeholder="Tienda Aurora"
              placeholderTextColor={C.tertiary}
              style={groupedStyles.input}
            />
          </GroupedField>
          <GroupedField label="Tu nombre">
            <TextInput
              accessibilityLabel="Tu nombre"
              value={owner}
              onChangeText={setOwner}
              onBlur={() => markTouched("owner")}
              maxLength={PERSON_NAME_MAX}
              placeholder="Ana López"
              placeholderTextColor={C.tertiary}
              autoCapitalize="words"
              style={groupedStyles.input}
            />
          </GroupedField>
        </GroupedSection>
        <FieldError message={visibleError("name") ?? visibleError("owner")} />
        {dirty && <Btn label="Guardar cambios" onPress={saveProfile} />}
      </View>

      {session && (
        <GroupedSection
          header="Seguridad"
          footer="Tus apartados se respaldan en la nube automáticamente."
        >
          {biometrics.capability.available && (
            <GroupedRow
              icon={biometrics.capability.icon}
              label={`Entrar con ${biometrics.capability.label}`}
              right={
                <Switch
                  accessibilityLabel={`Entrar con ${biometrics.capability.label}`}
                  value={biometrics.enabled}
                  disabled={togglingBio}
                  onValueChange={(val) => void handleToggleBiometrics(val)}
                  trackColor={{ false: C.fill, true: C.accent }}
                  thumbColor={C.surface}
                />
              }
            />
          )}
          <GroupedRow icon="cloud-done" label="Respaldo en la nube" value="Activo" />
        </GroupedSection>
      )}

      <GroupedSection header="Soporte">
        <GroupedRow
          icon="help-buoy"
          iconColor={C.secondary}
          label="Ayuda"
          onPress={onHelp}
        />
        <GroupedRow
          icon="shield-checkmark-outline"
          iconColor={C.secondary}
          label="Política de privacidad"
          onPress={onPrivacyPolicy}
        />
      </GroupedSection>

      {session && (
        <GroupedSection>
          <GroupedRow
            icon="log-out-outline"
            iconColor={C.danger}
            label={signingOut ? "Cerrando sesión…" : "Cerrar sesión"}
            danger
            chevron={false}
            onPress={
              signingOut || deletingAccount
                ? undefined
                : () => void handleSignOut()
            }
          />
          <GroupedRow
            icon="trash-outline"
            iconColor={C.danger}
            label={deletingAccount ? "Eliminando cuenta…" : "Eliminar cuenta"}
            danger
            chevron={false}
            onPress={
              deletingAccount || signingOut ? undefined : confirmDeleteAccount
            }
          />
        </GroupedSection>
      )}
    </>
  );
}

const s = StyleSheet.create({
  section: { gap: 10 },
  hero: { alignItems: "center", gap: 2, paddingVertical: 8 },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: C.accent,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  initials: { fontSize: 30, fontWeight: "600", color: "#fff" },
  name: {
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.6,
    color: C.dark,
    textAlign: "center",
  },
  email: {
    fontSize: 15,
    color: C.secondary,
    textAlign: "center",
  },
  provider: { fontSize: 13, color: C.muted, paddingTop: 2 },
});
