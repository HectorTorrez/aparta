import { PERSON_NAME_MAX, STORE_NAME_MAX } from "@/domain/limits";
import {
  GroupedField,
  GroupedRow,
  GroupedSection,
} from "@/components/grouped";
import { useGroupedStyles } from "@/components/groupedStyles";
import { QueryErrorState, QueryLoadingState } from "@/components/QueryState";
import { SubscriptionSection } from "@/features/profile/SubscriptionSection";
import { ThemePicker } from "@/components/ThemePicker";
import { Btn } from "@/components/ui";
import {
  firstFieldError,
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
import { extractErrorMessage } from "@/queries/queryState";
import {
  useSetThemePreference,
  useThemeColors,
  useThemedStyles,
  useThemePreference,
} from "@/state/ThemeProvider";
import { useNotify } from "@/state/ToastProvider";
import type { ThemeColors } from "@/theme";
import { initials } from "@/utils/format";
import { useEffect, useState } from "react";
import {
  Alert,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";

export function ProfileForm({
  onComplete,
  onBrand,
  onHelp,
  onPrivacyPolicy,
  onSignedOut,
}: {
  onComplete: () => void;
  onBrand: () => void;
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
  const colors = useThemeColors();
  const groupedStyles = useGroupedStyles();
  const s = useThemedStyles(createStyles);
  const themePreference = useThemePreference();
  const setThemePreference = useSetThemePreference();
  const [owner, setOwner] = useState(store.owner);
  const [storeName, setStoreName] = useState(store.name);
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

  if (profileQuery.isPending && !profileQuery.data) {
    return <QueryLoadingState label="Cargando perfil..." />;
  }

  const saveProfile = () => {
    const fieldError = firstFieldError(
      validateProfileFields({ owner, name: storeName }),
      ["name", "owner"],
    );
    if (fieldError) {
      errorFeedback();
      notify(fieldError, "error");
      return;
    }
    const result = validateProfile({ owner, name: storeName });
    if (!result.ok) {
      errorFeedback();
      notify(result.error, "error");
      return;
    }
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
      </View>

      {profileQuery.data ? (
        <View style={s.section}>
          <GroupedSection>
            <GroupedField label="Negocio" required>
              <TextInput
                accessibilityLabel="Nombre de tu negocio"
                value={storeName}
                onChangeText={setStoreName}
                maxLength={STORE_NAME_MAX}
                placeholder="Tienda Aurora"
                placeholderTextColor={colors.tertiary}
                style={groupedStyles.input}
              />
            </GroupedField>
            <GroupedField label="Tu nombre" required>
              <TextInput
                accessibilityLabel="Tu nombre"
                value={owner}
                onChangeText={setOwner}
                maxLength={PERSON_NAME_MAX}
                placeholder="Ana López"
                placeholderTextColor={colors.tertiary}
                autoCapitalize="words"
                style={groupedStyles.input}
              />
            </GroupedField>
          </GroupedSection>
          {dirty && <Btn label="Guardar cambios" onPress={saveProfile} />}
        </View>
      ) : (
        <QueryErrorState
          message={extractErrorMessage(
            profileQuery.error,
            "No pudimos cargar tu perfil.",
          )}
          onRetry={() => void profileQuery.refetch()}
        />
      )}

      <GroupedSection footer="Tu cliente ve tu logo, tu color y tu mensaje al abrir el enlace de su apartado.">
        <GroupedRow label="Marca en tus enlaces" onPress={onBrand} />
      </GroupedSection>

      <SubscriptionSection />

      <GroupedSection header="Apariencia">
        <ThemePicker
          value={themePreference}
          onChange={setThemePreference}
        />
      </GroupedSection>

      {session && biometrics.capability.available && (
        <GroupedSection>
          <GroupedRow
            label={`Entrar con ${biometrics.capability.label}`}
            right={
              <Switch
                accessibilityLabel={`Entrar con ${biometrics.capability.label}`}
                value={biometrics.enabled}
                disabled={togglingBio}
                onValueChange={(val) => void handleToggleBiometrics(val)}
                trackColor={{ false: colors.fill, true: colors.green }}
                thumbColor="#fff"
              />
            }
          />
        </GroupedSection>
      )}

      <GroupedSection>
        <GroupedRow
          label="Ayuda"
          onPress={onHelp}
        />
        <GroupedRow
          label="Política de privacidad"
          onPress={onPrivacyPolicy}
        />
      </GroupedSection>

      {session && (
        <GroupedSection>
          <GroupedRow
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

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    section: { gap: 10 },
    hero: { alignItems: "center", gap: 2, paddingVertical: 8 },
    avatar: {
      width: 84,
      height: 84,
      borderRadius: 42,
      backgroundColor: C.accentSolid,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 10,
    },
    initials: { fontSize: 30, fontWeight: "600", color: C.accentInk },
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
  });
