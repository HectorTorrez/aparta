import { useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useThemeColors } from "../state/ThemeProvider";
import { Icon } from "./ui";

const ENTER_SPRING = { duration: 420, dampingRatio: 0.64 } as const;

export function SuccessBadge() {
  const colors = useThemeColors();
  const reduced = useReducedMotion();
  const scale = useSharedValue(reduced ? 1 : 0.8);

  useEffect(() => {
    scale.set(reduced ? 1 : withSpring(1, ENTER_SPRING));
  }, [reduced, scale]);

  const motion = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  return (
    <Animated.View
      style={[s.badge, { backgroundColor: colors.accentSolid }, motion]}
    >
      <Icon name="checkmark" size={28} color={colors.accentInk} />
    </Animated.View>
  );
}

const s = StyleSheet.create({
  badge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
});
