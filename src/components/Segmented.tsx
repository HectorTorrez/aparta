import { useEffect, useRef, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { selectionFeedback } from "../services/feedback";
import { useThemedStyles } from "../state/ThemeProvider";
import { FONTS, type ThemeColors } from "../theme";
import { EASE_IN_OUT, INDICATOR_DURATION } from "./motion";

interface SegmentLayout {
  x: number;
  width: number;
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  labels,
  compact = false,
}: {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  labels?: Partial<Record<T, string>>;
  compact?: boolean;
}) {
  const s = useThemedStyles(createStyles);
  const reduced = useReducedMotion();
  const [layouts, setLayouts] = useState<Partial<Record<T, SegmentLayout>>>({});
  const initialized = useRef(false);
  const pillX = useSharedValue(0);
  const pillW = useSharedValue(0);
  const pillVisible = useSharedValue(0);

  const activeLayout = layouts[value];

  useEffect(() => {
    if (!activeLayout) return;
    if (!initialized.current || reduced) {
      initialized.current = true;
      pillX.set(activeLayout.x);
      pillW.set(activeLayout.width);
      pillVisible.set(1);
      return;
    }
    pillX.set(
      withTiming(activeLayout.x, {
        duration: INDICATOR_DURATION,
        easing: EASE_IN_OUT,
      }),
    );
    pillW.set(
      withTiming(activeLayout.width, {
        duration: INDICATOR_DURATION,
        easing: EASE_IN_OUT,
      }),
    );
    pillVisible.set(1);
  }, [activeLayout, pillX, pillW, pillVisible, reduced]);

  const pillStyle = useAnimatedStyle(() => ({
    opacity: pillVisible.get(),
    transform: [{ translateX: pillX.get() }],
    width: pillW.get(),
  }));

  const handleLayout = (option: T) => (event: LayoutChangeEvent) => {
    const { x, width } = event.nativeEvent.layout;
    setLayouts((prev) => {
      const current = prev[option];
      if (current && current.x === x && current.width === width) return prev;
      return { ...prev, [option]: { x, width } };
    });
  };

  return (
    <View
      style={[s.track, compact && s.trackCompact]}
      accessibilityRole="tablist"
    >
      <Animated.View
        pointerEvents="none"
        style={[s.pill, compact && s.pillCompact, pillStyle]}
      />
      {options.map((option) => {
        const selected = option === value;
        return (
          <Pressable
            key={option}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onLayout={handleLayout(option)}
            onPress={() => {
              if (selected) return;
              selectionFeedback();
              onChange(option);
            }}
            style={[
              s.item,
              compact && s.itemCompact,
              !activeLayout && selected && s.selectedFallback,
            ]}
          >
            <Text
              style={[s.label, selected && s.labelSelected]}
              numberOfLines={1}
            >
              {labels?.[option] ?? option}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = (C: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    track: {
      position: "relative",
      flexDirection: "row",
      minHeight: 40,
      padding: 3,
      borderRadius: 12,
      backgroundColor: C.wash,
    },
    trackCompact: { minHeight: 32, padding: 2, borderRadius: 9 },
    pill: {
      position: "absolute",
      top: 3,
      bottom: 3,
      left: 0,
      borderRadius: 9,
      backgroundColor: isDark ? C.border : C.surface,
    },
    pillCompact: {
      top: 2,
      bottom: 2,
      borderRadius: 7,
    },
    item: {
      flexGrow: 1,
      flexShrink: 1,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 6,
      zIndex: 1,
    },
    itemCompact: {
      flexGrow: 0,
      flexShrink: 0,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 7,
    },
    selectedFallback: {
      backgroundColor: isDark ? C.border : C.surface,
    },
    label: {
      fontSize: 13,
      fontFamily: FONTS.semibold,
      fontWeight: "600",
      color: C.secondary,
    },
    labelSelected: { color: C.dark },
  });
