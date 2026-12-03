import { StyleSheet, Text, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  FadeOutDown,
  ReduceMotion,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useToastMessage } from "../state/ToastProvider";
import { Icon } from "./ui";
const easeOut = Easing.bezier(0.23, 1, 0.32, 1);
const entering = FadeInDown.duration(250)
  .easing(easeOut)
  .reduceMotion(ReduceMotion.System);
const exiting = FadeOutDown.duration(200)
  .easing(easeOut)
  .reduceMotion(ReduceMotion.System);
export function Toast() {
  const toast = useToastMessage();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  if (!toast) return null;
  return (
    <Animated.View
      entering={entering}
      exiting={exiting}
      style={[
        styles.toast,
        { maxWidth: width - 32, bottom: insets.bottom + 80 },
      ]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Icon name="information-circle-outline" size={20} color="#DCE3CF" />
      <Text style={styles.text}>{toast}</Text>
    </Animated.View>
  );
}
const styles = StyleSheet.create({
  toast: {
    position: "absolute",
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#2B3026",
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 10,
    boxShadow: "0 4px 12px rgba(34,34,34,0.15)",
  },
  text: { color: "#fff", fontSize: 12, lineHeight: 19, flexShrink: 1 },
});
