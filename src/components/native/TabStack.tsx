import { Stack } from "expo-router";
import type { ReactNode } from "react";
import { useThemeColors } from "../../state/ThemeProvider";
import { FONTS } from "../../theme";
import type { IconName } from "../ui";
import { HeaderActions, type HeaderCreateRoute } from "./HeaderActions";

export function TabStack({
  title,
  createRoute,
  createLabel,
  createIcon,
  background,
  children,
}: {
  title: string;
  createRoute: HeaderCreateRoute;
  createLabel: string;
  createIcon?: IconName;
  background?: string;
  children?: ReactNode;
}) {
  const colors = useThemeColors();
  const bg = background ?? colors.bg;
  return (
    <Stack
      screenOptions={{
        title,
        headerShown: true,
        headerLargeTitleEnabled: false,
        headerShadowVisible: false,
        headerTitleStyle: {
          color: colors.dark,
          fontSize: 17,
          fontWeight: "600",
          fontFamily: FONTS.semibold,
        },
        headerStyle: { backgroundColor: bg },
        headerTintColor: colors.accent,
        contentStyle: { backgroundColor: bg },
        headerRight: () => (
          <HeaderActions
            createRoute={createRoute}
            createLabel={createLabel}
            createIcon={createIcon}
          />
        ),
      }}
    >
      <Stack.Screen name="index" options={{ title }} />
      {children}
    </Stack>
  );
}
