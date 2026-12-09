import * as AppleAuthentication from "expo-apple-authentication";
import { useEffect, useState } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { useIsDark, useThemedStyles } from "../../state/ThemeProvider";
import type { ThemeColors } from "../../theme";

const APPLE_BUTTON_HEIGHT = 54;

export function SocialAuthButtons({
  busy,
  onApple,
  showDivider = true,
  buttonType = AppleAuthentication.AppleAuthenticationButtonType.CONTINUE,
}: {
  busy: boolean;
  onApple: () => void;
  showDivider?: boolean;
  buttonType?: AppleAuthentication.AppleAuthenticationButtonType;
}) {
  const isDark = useIsDark();
  const s = useThemedStyles(createStyles);
  const [appleAvailable, setAppleAvailable] = useState(false);

  useEffect(() => {
    if (Platform.OS !== "ios") return;
    let active = true;
    AppleAuthentication.isAvailableAsync()
      .then((available) => {
        if (active) setAppleAvailable(available);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!appleAvailable) return null;

  return (
    <View style={s.group}>
      {showDivider && (
        <View style={s.dividerRow}>
          <View style={s.line} />
          <Text style={s.dividerText}>o continúa con</Text>
          <View style={s.line} />
        </View>
      )}
      <View
        pointerEvents={busy ? "none" : "auto"}
        style={busy ? s.busy : undefined}
      >
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={buttonType}
          buttonStyle={
            isDark
              ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
              : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
          }
          cornerRadius={APPLE_BUTTON_HEIGHT / 2}
          style={s.appleBtn}
          onPress={onApple}
        />
      </View>
    </View>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    group: { gap: 14 },
    dividerRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    line: { flex: 1, height: 1, backgroundColor: C.border },
    dividerText: { fontSize: 12, fontWeight: "600", color: C.muted },
    appleBtn: { width: "100%", height: APPLE_BUTTON_HEIGHT },
    busy: { opacity: 0.5 },
  });
