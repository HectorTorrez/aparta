import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

export function selectionFeedback() {
  if (Platform.OS !== "web") void Haptics.selectionAsync().catch(() => {});
}

export function successFeedback() {
  if (Platform.OS !== "web")
    void Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Success,
    ).catch(() => {});
}

export function errorFeedback() {
  if (Platform.OS !== "web")
    void Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Error,
    ).catch(() => {});
}

export function snapFeedback() {
  if (Platform.OS !== "web")
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function destructiveFeedback() {
  if (Platform.OS !== "web")
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
}
