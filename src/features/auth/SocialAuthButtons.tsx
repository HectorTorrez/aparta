import * as AppleAuthentication from "expo-apple-authentication";
import { useEffect, useState } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { Icon, PressableScale } from "../../components/ui";
import { C } from "../../theme";

export function SocialAuthButtons({
  busy,
  onApple,
  showDivider = true,
  label = "Continuar con Apple",
}: {
  busy: boolean;
  onApple: () => void;
  showDivider?: boolean;
  label?: string;
}) {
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
      <PressableScale
        accessibilityLabel={label}
        disabled={busy}
        onPress={onApple}
        scale={0.98}
        style={s.appleBtn}
      >
        <Icon name="logo-apple" size={19} color="#fff" />
        <Text style={s.appleText}>{label}</Text>
      </PressableScale>
    </View>
  );
}

const s = StyleSheet.create({
  group: { gap: 14 },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  line: { flex: 1, height: 1, backgroundColor: C.border },
  dividerText: { fontSize: 12, fontWeight: "600", color: C.muted },
  appleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 54,
    borderRadius: 27,
    paddingHorizontal: 18,
    backgroundColor: C.dark,
  },
  appleText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "600",
    letterSpacing: -0.4,
  },
});
