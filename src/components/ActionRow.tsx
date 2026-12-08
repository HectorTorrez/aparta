import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useThemedStyles } from "../state/ThemeProvider";
import type { ThemeColors } from "../theme";
import { PressableScale, ProductImage } from "./ui";

export const ActionRow = memo(function ActionRow({
  id,
  title,
  detail,
  image,
  actionLabel,
  danger = false,
  onOpen,
  onAction,
}: {
  id: string;
  title: string;
  detail: string;
  image?: string;
  actionLabel: string;
  danger?: boolean;
  onOpen: (id: string) => void;
  onAction: (id: string) => void;
}) {
  const s = useThemedStyles(createStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${detail}`}
      onPress={() => onOpen(id)}
      style={({ pressed }) => [s.row, pressed && s.pressed]}
    >
      <ProductImage uri={image} style={s.photo} />
      <View style={s.text}>
        <Text style={s.title} numberOfLines={1}>
          {title}
        </Text>
        <Text style={[s.detail, danger && s.danger]} numberOfLines={1}>
          {detail}
        </Text>
      </View>
      <PressableScale
        accessibilityLabel={`${actionLabel} a ${title}`}
        onPress={() => onAction(id)}
        scale={0.94}
        hitSlop={8}
        style={[s.action, danger && s.actionDanger]}
      >
        <Text style={[s.actionText, danger && s.danger]}>{actionLabel}</Text>
      </PressableScale>
    </Pressable>
  );
});

export function RowSeparator() {
  const s = useThemedStyles(createStyles);
  return <View style={s.separator} />;
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingVertical: 10,
    },
    pressed: { opacity: 0.6 },
    photo: { width: 48, height: 48, borderRadius: 12, backgroundColor: C.wash },
    text: { flex: 1, minWidth: 0, gap: 1 },
    title: {
      fontSize: 17,
      fontWeight: "500",
      letterSpacing: -0.4,
      color: C.dark,
    },
    detail: { fontSize: 13, color: C.secondary },
    danger: { color: C.danger },
    action: {
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 999,
      backgroundColor: C.accentSoft,
    },
    actionDanger: { backgroundColor: C.dangerSoft },
    actionText: {
      fontSize: 15,
      fontWeight: "600",
      letterSpacing: -0.2,
      color: C.accent,
    },
    separator: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: C.border,
      marginLeft: 60,
    },
  });
