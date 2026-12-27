import { router } from "expo-router";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { EMPTY_PROFILE, useProfileQuery } from "../../queries/profileQueries";
import { useThemeColors, useThemedStyles } from "../../state/ThemeProvider";
import { FONTS, type ThemeColors } from "../../theme";
import { initials } from "../../utils/format";
import { Icon, IconButton, type IconName } from "../ui";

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
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const { owner, name } = profile ?? EMPTY_PROFILE;
  const letters = initials(owner || name) || "A";
  const isIOS = Platform.OS === "ios";

  return (
    <View style={s.row}>
      {isIOS ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={createLabel}
          hitSlop={8}
          onPress={() => router.push(createRoute)}
          style={({ pressed }) => [s.iosAction, pressed && s.pressed]}
        >
          <Icon name={createIcon} size={22} color={colors.accent} />
        </Pressable>
      ) : (
        <IconButton
          icon={createIcon}
          label={createLabel}
          tone="accent"
          onPress={() => router.push(createRoute)}
        />
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Mi cuenta"
        hitSlop={6}
        onPress={openProfile}
        style={({ pressed }) => [
          s.circle,
          isIOS && s.circleIOS,
          s.avatar,
          pressed && s.pressed,
        ]}
      >
        <Text style={[s.initials, isIOS && s.initialsIOS]}>{letters}</Text>
      </Pressable>
    </View>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", gap: 8 },
    iosAction: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
    },
    circle: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
    },
    circleIOS: {
      width: 30,
      height: 30,
      borderRadius: 15,
    },
    avatar: { backgroundColor: C.accentSolid },
    initials: {
      color: C.accentInk,
      fontSize: 14,
      fontFamily: FONTS.semibold,
      fontWeight: "600",
    },
    initialsIOS: {
      fontSize: 12,
    },
    pressed: { opacity: 0.6 },
  });
