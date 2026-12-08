import { BottomSheet } from "@/components/BottomSheet";
import { Icon, IconButton, PressableScale } from "@/components/ui";
import type { AuthUser } from "@/domain/auth";
import {
  errorFeedback,
  selectionFeedback,
  successFeedback,
} from "@/services/feedback";
import { useAuthActions, useAuthBiometrics } from "@/state/AuthProvider";
import { useThemeColors, useThemedStyles } from "@/state/ThemeProvider";
import { useNotify } from "@/state/ToastProvider";
import type { ThemeColors } from "@/theme";
import { initials } from "@/utils/format";
import { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export function BiometricQuickAccess({
  busy,
  onBusyChange,
  background,
}: {
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
  background?: string;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const auth = useAuthActions();
  const biometrics = useAuthBiometrics();
  const notify = useNotify();
  const insets = useSafeAreaInsets();
  const [accounts, setAccounts] = useState<AuthUser[]>([]);
  const [chooserOpen, setChooserOpen] = useState(false);

  const closeChooser = useCallback(() => setChooserOpen(false), []);

  const handleBiometrics = async () => {
    if (busy) return;
    selectionFeedback();
    onBusyChange(true);
    try {
      const result = await auth.signInWithBiometrics();
      if (result.kind === "signed_in") {
        successFeedback();
        notify(`Hola, ${result.session.user.owner}.`);
      } else if (result.kind === "choose") {
        setAccounts(result.accounts);
        setChooserOpen(true);
      }
    } catch (cause) {
      errorFeedback();
      notify(
        cause instanceof Error
          ? cause.message
          : "No pudimos verificar tu identidad.",
        "error",
      );
    } finally {
      onBusyChange(false);
    }
  };

  const pickAccount = async (userId: string) => {
    if (busy) return;
    selectionFeedback();
    onBusyChange(true);
    try {
      const session = await auth.completeBiometricAccount(userId);
      setChooserOpen(false);
      successFeedback();
      notify(`Hola, ${session.user.owner}.`);
    } catch (cause) {
      setChooserOpen(false);
      errorFeedback();
      notify(
        cause instanceof Error
          ? cause.message
          : "No pudimos restaurar esta cuenta.",
        "error",
      );
    } finally {
      onBusyChange(false);
    }
  };

  if (!biometrics.enabled) return null;

  return (
    <>
      <PressableScale
        accessibilityLabel={`Ingresar con ${biometrics.capability.label}`}
        disabled={busy}
        onPress={() => void handleBiometrics()}
        scale={0.98}
        style={[s.bioCard, { backgroundColor: background ?? colors.surface }]}
      >
        <View style={s.bioIcon}>
          <Icon
            name={biometrics.capability.icon}
            size={22}
            color={colors.accent}
          />
        </View>
        <View style={s.flex}>
          <Text style={s.bioTitle}>
            Ingresar con {biometrics.capability.label}
          </Text>
          <Text style={s.bioSubtitle}>
            {biometrics.count > 1
              ? "Elige tu negocio después de verificar"
              : "Acceso rápido a tu cuenta guardada"}
          </Text>
        </View>
        <Icon name="chevron-forward" size={18} color={colors.muted} />
      </PressableScale>

      <BottomSheet
        visible={chooserOpen}
        onClose={closeChooser}
        closeLabel="Cerrar selector de cuenta"
        style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}
      >
        <View style={s.grabber} />
        <View style={s.sheetHeader}>
          <View style={s.flex}>
            <Text style={s.sheetTitle}>Elige tu negocio</Text>
            <Text style={s.sheetSubtitle}>
              Selecciona la cuenta con la que deseas ingresar.
            </Text>
          </View>
          <IconButton
            icon="close"
            label="Cerrar selector de cuenta"
            onPress={closeChooser}
          />
        </View>
        <View style={s.accountList}>
          {accounts.map((account) => (
            <PressableScale
              key={account.id}
              accessibilityLabel={`Ingresar a ${account.storeName}`}
              disabled={busy}
              onPress={() => void pickAccount(account.id)}
              scale={0.985}
              style={s.accountRow}
            >
              <View style={s.avatar}>
                <Text style={s.avatarText}>
                  {initials(account.storeName || account.owner)}
                </Text>
              </View>
              <View style={s.flex}>
                <Text style={s.accountStore} numberOfLines={1}>
                  {account.storeName}
                </Text>
                <Text style={s.accountOwner} numberOfLines={1}>
                  {account.owner}
                </Text>
              </View>
              <Icon name="chevron-forward" size={16} color={colors.muted} />
            </PressableScale>
          ))}
        </View>
      </BottomSheet>
    </>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  bioCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: C.surface,
    borderRadius: 14,
    padding: 15,
  },
  bioIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: C.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  bioTitle: { fontSize: 15, fontWeight: "700", color: C.dark },
  bioSubtitle: { fontSize: 13, color: C.secondary, marginTop: 1 },
  sheet: {
    backgroundColor: C.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingTop: 12,
    gap: 12,
  },
  grabber: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: C.border,
    alignSelf: "center",
    marginBottom: 4,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  sheetTitle: { fontSize: 18, fontWeight: "700", color: C.dark },
  sheetSubtitle: { fontSize: 14, color: C.secondary },
  accountList: { gap: 8, paddingTop: 4 },
  accountRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.borderSubtle,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: C.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 13, fontWeight: "700", color: C.accent },
  accountStore: { fontSize: 15, fontWeight: "700", color: C.dark },
  accountOwner: { fontSize: 13, color: C.secondary },
  });
