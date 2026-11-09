import { C, commonStyles } from "@/theme";
import React, { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import {
  createCSSAnimatedComponent,
  cubicBezier,
  useReducedMotion,
} from "react-native-reanimated";

import Ionicons from "@expo/vector-icons/Ionicons";
const pressEasing = cubicBezier(0.23, 1, 0.32, 1);
const ButtonSurface = createCSSAnimatedComponent(View);
export type IconName = React.ComponentProps<typeof Ionicons>["name"];
export const Icon = ({
  name,
  size = 20,
  color = C.muted,
}: {
  name: IconName;
  size?: number;
  color?: string;
}) => <Ionicons name={name} size={size} color={color} />;
export function Btn({
  label,
  onPress,
  icon,
  secondary = false,
  small = false,
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  secondary?: boolean;
  small?: boolean;
}) {
  const [pressed, setPressed] = useState(false);
  const reduced = useReducedMotion();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      hitSlop={6}
      pressRetentionOffset={16}
    >
      <ButtonSurface
        style={[
          s.button,
          secondary && s.secondary,
          small && s.smallButton,
          {
            transform: [{ scale: pressed && !reduced ? 0.97 : 1 }],
            opacity: pressed ? 0.8 : 1,
            transitionProperty: ["transform", "opacity"],
            transitionDuration: reduced ? "0ms" : "120ms",
            transitionTimingFunction: pressEasing,
          },
        ]}
      >
        {icon && (
          <Icon name={icon} size={17} color={secondary ? C.purple : "#fff"} />
        )}
        <Text style={[s.buttonText, secondary && { color: C.purple }]}>
          {label}
        </Text>
      </ButtonSurface>
    </Pressable>
  );
}
export const Field = ({
  label,
  value,
  set,
  placeholder,
  numeric = false,
}: {
  label: string;
  value: string;
  set: (v: string) => void;
  placeholder?: string;
  numeric?: boolean;
}) => (
  <View style={{ gap: 8 }}>
    <Text style={s.fieldLabel}>{label}</Text>
    <TextInput
      style={s.field}
      accessibilityLabel={label}
      value={value}
      onChangeText={set}
      placeholder={placeholder}
      placeholderTextColor="#aaa9b5"
      keyboardType={numeric ? "decimal-pad" : "default"}
    />
  </View>
);
const s = StyleSheet.create({
  ...commonStyles,
  smallButton: { paddingVertical: 10, paddingHorizontal: 14 },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: C.purple,
    minHeight: 52,
    borderRadius: 16,
    paddingVertical: 15,
    paddingHorizontal: 18,
    boxShadow: "0px 3px 5px rgba(120,96,199,0.1)",
  },
  secondary: { backgroundColor: "#f0ebfb", boxShadow: "none" },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  field: {
    borderWidth: 1,
    borderColor: "#e8e2ee",
    borderRadius: 14,
    paddingHorizontal: 16,
    minHeight: 54,
    paddingVertical: 15,
    fontSize: 17,
    color: "#665973",
    backgroundColor: "#fff",
  },
});
