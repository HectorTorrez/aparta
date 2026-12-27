import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useThemedStyles } from "../../state/ThemeProvider";
import type { ThemeColors } from "../../theme";

export function ReportSection({
  title,
  control,
  children,
}: {
  title: string;
  control?: ReactNode;
  children: ReactNode;
}) {
  const s = useThemedStyles(createStyles);
  return (
    <View style={s.section}>
      <View style={s.head}>
        <Text style={s.title} accessibilityRole="header">
          {title}
        </Text>
        {control}
      </View>
      {children}
    </View>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    section: { gap: 10 },
    head: {
      minHeight: 32,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
    },
    title: {
      flexShrink: 1,
      fontSize: 22,
      fontWeight: "700",
      letterSpacing: -0.6,
      color: C.dark,
    },
  });
