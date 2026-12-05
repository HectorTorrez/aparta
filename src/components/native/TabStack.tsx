import { Stack } from "expo-router";
import type { ReactNode } from "react";
import { Platform } from "react-native";
import { C } from "../../theme";
import type { IconName } from "../ui";
import { HeaderActions, type HeaderCreateRoute } from "./HeaderActions";

export function TabStack({
  title,
  createRoute,
  createLabel,
  createIcon,
  children,
}: {
  title: string;
  createRoute: HeaderCreateRoute;
  createLabel: string;
  createIcon?: IconName;
  children?: ReactNode;
}) {
  return (
    <Stack
      screenOptions={{
        title,
        headerShown: true,
        headerLargeTitle: Platform.OS === "ios",
        headerLargeTitleShadowVisible: false,
        headerShadowVisible: false,
        headerLargeStyle: { backgroundColor: C.surface },
        headerLargeTitleStyle: { color: C.dark, fontWeight: "700" },
        headerTitleStyle: { color: C.dark, fontSize: 17, fontWeight: "600" },
        headerStyle: { backgroundColor: C.surface },
        headerTintColor: C.accent,
        contentStyle: { backgroundColor: C.surface },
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
