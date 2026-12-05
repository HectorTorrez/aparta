import { PERSON_NAME_MAX, STORE_NAME_MAX } from "@/domain/limits";
import {
  GroupedField,
  GroupedRow,
  GroupedSection,
} from "@/components/grouped";
import { groupedStyles } from "@/components/groupedStyles";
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
import { useCallback, useMemo, useState } from "react";
import { StyleSheet, Switch, Text, TextInput, View } from "react-native";

type TouchedFields = { owner?: boolean; name?: boolean };

const PROVIDER_LABELS = { google: "Google", apple: "Apple" } as const;

const providerLabel = (provider: string) =>
  provider in PROVIDER_LABELS
    ? PROVIDER_LABELS[provider as keyof typeof PROVIDER_LABELS]
    : "Correo";

export function ProfileForm({
  onComplete,
  onHelp,
}: {
  onComplete: () => void;
  onHelp: () => void;
}) {
  const { data: profileData } = useProfileQuery();
  const store = profileData ?? EMPTY_PROFILE;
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
  const [togglingBio, setTogglingBio] = useState(false);

  const fieldErrors = useMemo(
    () => validateProfileFields({ owner, name: storeName }),
    [owner, storeName],
  );

  const visibleError = (field: keyof TouchedFields) =>
    submitted || touched[field] ? fieldErrors[field] : undefined;

  const markTouched = useCallback((field: keyof TouchedFields) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  }, []);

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
    if (signingOut) return;
    setSigningOut(true);
    try {
      await auth.signOut();
      notify("Sesión cerrada.");
    } finally {
      setSigningOut(false);
    }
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
        {session && (
          <Text style={s.email} numberOfLines={1}>
            {session.user.email}
          </Text>
        )}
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
      </GroupedSection>

      {session && (
        <GroupedSection>
          <GroupedRow
            label={signingOut ? "Cerrando sesión…" : "Cerrar sesión"}
            danger
            centered
            chevron={false}
            onPress={signingOut ? undefined : () => void handleSignOut()}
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
  },
  email: { fontSize: 15, color: C.secondary },
  provider: { fontSize: 13, color: C.muted, paddingTop: 2 },
});
