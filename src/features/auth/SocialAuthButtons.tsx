import { StyleSheet, Text, View } from "react-native";
import { Icon, PressableScale } from "../../components/ui";
import { C } from "../../theme";

export function SocialAuthButtons({
  busy,
  onApple,
}: {
  busy: boolean;
  onApple: () => void;
}) {
  return (
    <View style={s.group}>
      <View style={s.dividerRow}>
        <View style={s.line} />
        <Text style={s.dividerText}>o continúa con</Text>
        <View style={s.line} />
      </View>
      <PressableScale
        accessibilityLabel="Continuar con Apple"
        disabled={busy}
        onPress={onApple}
        scale={0.98}
        style={s.appleBtn}
      >
        <Icon name="logo-apple" size={19} color="#fff" />
        <Text style={s.appleText}>Continuar con Apple</Text>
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
    minHeight: 52,
    borderRadius: 12,
    paddingHorizontal: 18,
    backgroundColor: C.dark,
  },
  appleText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});
