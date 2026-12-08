import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { EMPTY_PROFILE, useProfileQuery } from "../../queries/profileQueries";
import { useThemedStyles } from "../../state/ThemeProvider";
import type { ThemeColors } from "../../theme";
import { initials } from "../../utils/format";
import { IconButton, type IconName } from "../ui";

export type HeaderCreateRoute = "/new" | "/product" | "/cliente";

const openProfile = () => router.push("/profile");

export function HeaderActions({
  createRoute,
  createLabel,
  createIcon = "add",
}: {
  createRoute: HeaderCreateRoute;
  createLabel: string;
  createIcon?: IconName;
}) {
  const { data: profile } = useProfileQuery();
  const s = useThemedStyles(createStyles);
  const { owner, name } = profile ?? EMPTY_PROFILE;
  const letters = initials(owner || name) || "A";
  return (
    <View style={s.row}>
      <IconButton
        icon={createIcon}
        label={createLabel}
        tone="accent"
        onPress={() => router.push(createRoute)}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Mi cuenta"
        hitSlop={6}
        onPress={openProfile}
        style={({ pressed }) => [s.circle, s.avatar, pressed && s.pressed]}
      >
        <Text style={s.initials}>{letters}</Text>
      </Pressable>
    </View>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", gap: 10 },
    circle: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
    },
    avatar: { backgroundColor: C.accentSolid },
    initials: { color: "#fff", fontSize: 14, fontWeight: "600" },
    pressed: { opacity: 0.6 },
  });
