import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { snapFeedback } from "../services/feedback";
import { useThemedStyles } from "../state/ThemeProvider";
import { FONTS, type ThemeColors } from "../theme";
import { rubberband, SPRING_SETTLE } from "./motion";
import { PressableScale, ProductImage } from "./ui";

const SWIPE_THRESHOLD = -72;
const SWIPE_MAX = 96;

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
  const reduced = useReducedMotion();
  const translateX = useSharedValue(0);
  const crossed = useSharedValue(false);

  const triggerAction = () => onAction(id);

  const pan = usePanGesture({
    enabled: !reduced,
    activeOffsetX: [-14, 14],
    failOffsetY: [-10, 10],
    onUpdate: (event) => {
      "worklet";
      const raw = event.translationX;
      if (raw >= 0) {
        translateX.set(rubberband(raw, 40, 0.25));
      } else if (raw < -SWIPE_MAX) {
        translateX.set(-SWIPE_MAX + rubberband(raw + SWIPE_MAX, 80, 0.35));
      } else {
        translateX.set(raw);
      }
      const isPast = translateX.get() <= SWIPE_THRESHOLD;
      if (isPast && !crossed.get()) {
        crossed.set(true);
        scheduleOnRN(snapFeedback);
      } else if (!isPast && crossed.get()) {
        crossed.set(false);
      }
    },
    onDeactivate: () => {
      "worklet";
      const shouldAct = translateX.get() <= SWIPE_THRESHOLD;
      crossed.set(false);
      translateX.set(withSpring(0, SPRING_SETTLE));
      if (shouldAct) {
        scheduleOnRN(triggerAction);
      }
    },
  });

  const rowMotion = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.get() }],
  }));

  const revealMotion = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.get(),
      [0, -24, SWIPE_THRESHOLD],
      [0, 0.6, 1],
      Extrapolation.CLAMP,
    ),
    transform: [
      {
        scale: interpolate(
          translateX.get(),
          [0, SWIPE_THRESHOLD],
          [0.88, 1],
          Extrapolation.CLAMP,
        ),
      },
    ],
  }));

  return (
    <View style={s.wrap}>
      <Animated.View
        pointerEvents="none"
        style={[
          s.swipeBack,
          danger && s.swipeBackDanger,
          revealMotion,
        ]}
      >
        <Text style={[s.swipeLabel, danger && s.swipeLabelDanger]}>
          {actionLabel}
        </Text>
      </Animated.View>

      <GestureDetector gesture={pan}>
        <Animated.View style={[s.surface, rowMotion]}>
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
              <Text style={[s.actionText, danger && s.danger]}>
                {actionLabel}
              </Text>
            </PressableScale>
          </Pressable>
        </Animated.View>
      </GestureDetector>
    </View>
  );
});

export function RowSeparator() {
  const s = useThemedStyles(createStyles);
  return <View style={s.separator} />;
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    wrap: {
      position: "relative",
      overflow: "hidden",
      borderRadius: 12,
    },
    swipeBack: {
      ...StyleSheet.absoluteFill,
      alignItems: "flex-end",
      justifyContent: "center",
      paddingRight: 18,
      backgroundColor: C.greenSoft,
      borderRadius: 12,
    },
    swipeBackDanger: {
      backgroundColor: C.dangerSoft,
    },
    swipeLabel: {
      fontSize: 13,
      fontFamily: FONTS.semibold,
      color: C.green,
    },
    swipeLabelDanger: {
      color: C.danger,
    },
    surface: {
      backgroundColor: C.surface,
    },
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
      fontSize: 16,
      fontFamily: FONTS.semibold,
      letterSpacing: -0.3,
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
      fontSize: 14,
      fontFamily: FONTS.semibold,
      letterSpacing: -0.2,
      color: C.accent,
    },
    separator: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: C.borderSubtle,
      marginLeft: 60,
    },
  });
