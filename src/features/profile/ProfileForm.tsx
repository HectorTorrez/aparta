import { PERSON_NAME_MAX, STORE_NAME_MAX } from "@/domain/limits";
import { Btn, Field, Icon, StatusPill } from "@/components/ui";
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
import { useStore, useStoreActions } from "@/state/StoreProvider";
import { useNotify } from "@/state/ToastProvider";
import { C, cardElevation, commonStyles } from "@/theme";
import { useCallback, useMemo, useState } from "react";
import { StyleSheet, Switch, Text, View } from "react-native";

type TouchedFields = { owner?: boolean; name?: boolean };

export function ProfileForm({ onComplete }: { onComplete: () => void }) {
  const store = useStore();
  const actions = useStoreActions();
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
    actions.updateProfile(result.value);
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

  return (
    <>
      {session && (
        <View style={s.accountCard}>
          <View style={s.accountIcon}>
            <Icon name="person-outline" size={20} color={C.accent} />
          </View>
          <View style={s.flex}>
            <Text style={s.accountEmail} numberOfLines={1}>
              {session.user.email}
            </Text>
            <Text style={s.smallLabel}>Sesión activa con JWT</Text>
          </View>
          <StatusPill
            label={
              session.user.provider === "google"
                ? "Google"
                : session.user.provider === "apple"
                  ? "Apple"
                  : "Correo"
            }
            tone="green"
          />
        </View>
      )}

      <View style={s.card}>
        <Field
          label="Tu nombre"
          maxLength={PERSON_NAME_MAX}
          value={owner}
          set={setOwner}
          placeholder="Ej. Ana López"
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
          error={visibleError("name")}
          onBlur={() => markTouched("name")}
        />
      </View>

      {session && biometrics.capability.available && (
        <View style={s.accountCard}>
          <View style={s.accountIcon}>
            <Icon
              name={biometrics.capability.icon}
              size={20}
              color={C.accent}
            />
          </View>
          <View style={s.flex}>
            <Text style={s.accountEmail}>
              Ingresar con {biometrics.capability.label}
            </Text>
            <Text style={s.smallLabel}>
              Desbloquea tu cuenta sin escribir contraseña.
            </Text>
          </View>
          <Switch
            accessibilityLabel={`Ingresar con ${biometrics.capability.label}`}
            value={biometrics.enabled}
            disabled={togglingBio}
            onValueChange={(val) => void handleToggleBiometrics(val)}
            trackColor={{ false: C.border, true: C.accent }}
            thumbColor={C.surface}
          />
        </View>
      )}

      <Btn
        label="Guardar cambios"
        icon="checkmark-circle-outline"
        tone="accent"
        onPress={saveProfile}
      />

      {session && (
        <Btn
          label={signingOut ? "Cerrando sesión…" : "Cerrar sesión"}
          icon="log-out-outline"
          secondary
          disabled={signingOut}
          onPress={() => void handleSignOut()}
        />
      )}
    </>
  );
}

const s = StyleSheet.create({
  ...commonStyles,
  flex: { flex: 1, minWidth: 0 },
  accountCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: C.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 16,
    ...cardElevation,
  },
  accountIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: C.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  accountEmail: { fontSize: 15, fontWeight: "700", color: C.dark },
  card: {
    backgroundColor: C.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 18,
    gap: 16,
    ...cardElevation,
  },
});
