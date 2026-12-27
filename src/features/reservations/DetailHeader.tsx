import { Icon } from "@/components/ui";
import { useIsDark, useThemeColors, useThemedStyles } from "@/state/ThemeProvider";
import { FONTS, type ThemeColors } from "@/theme";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

const BAR_HEIGHT = 56;
const FADE_DISTANCE = 16;

const glassBlur = {
  backdropFilter: "blur(20px)",
} as unknown as ViewStyle;

export function DetailHeader({
  title,
  scrollY,
  sheetTop,
  firstTitleLineBottom,
  onBack,
  onShare,
}: {
  title: string;
  scrollY: SharedValue<number>;
  sheetTop: number;
  firstTitleLineBottom: SharedValue<number>;
  onBack: () => void;
  onShare: () => void;
}) {
  const insets = useSafeAreaInsets();
  const s = useThemedStyles(createStyles);
  const isDark = useIsDark();
  const [solid, setSolid] = useState(false);
  const headerHeight = insets.top + BAR_HEIGHT;
  const solidAt = sheetTop - headerHeight;

  useAnimatedReaction(
    () => scrollY.value >= solidAt - FADE_DISTANCE / 2,
    (current, previous) => {
      if (current !== previous) scheduleOnRN(setSolid, current);
    },
    [solidAt],
  );

  const backgroundStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      scrollY.value,
      [solidAt - FADE_DISTANCE, solidAt],
      [0, 1],
      Extrapolation.CLAMP,
    ),
  }));

  const titleStyle = useAnimatedStyle(() => {
    const coveredAt = sheetTop + firstTitleLineBottom.value - headerHeight;
    return {
      opacity: interpolate(
        scrollY.value,
        [coveredAt - FADE_DISTANCE, coveredAt],
        [0, 1],
        Extrapolation.CLAMP,
      ),
    };
  });

  return (
    <View style={[s.header, { height: headerHeight }]} pointerEvents="box-none">
      <StatusBar style={isDark || !solid ? "light" : "dark"} />
      <View style={s.photoShade} pointerEvents="none" />
      <Animated.View style={[s.background, backgroundStyle]} pointerEvents="none" />
      <View style={s.bar} pointerEvents="box-none">
        <HeaderButton icon="chevron-back" label="Atrás" solid={solid} onPress={onBack} />
        <Animated.Text
          accessibilityElementsHidden
          importantForAccessibility="no"
          numberOfLines={1}
          style={[s.title, titleStyle]}
        >
          {title}
        </Animated.Text>
        <HeaderButton
          icon="share-outline"
          label="Compartir enlace"
          solid={solid}
          onPress={onShare}
        />
      </View>
    </View>
  );
}

function HeaderButton({
  icon,
  label,
  solid,
  onPress,
}: {
  icon: "chevron-back" | "share-outline";
  label: string;
  solid: boolean;
  onPress: () => void;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        solid ? s.buttonSolid : [s.buttonOnPhoto, glassBlur],
        pressed && s.pressed,
      ]}
    >
      <Icon name={icon} size={20} color={solid ? colors.dark : "#fff"} />
    </Pressable>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    header: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      justifyContent: "flex-end",
    },
    photoShade: {
      ...StyleSheet.absoluteFill,
      experimental_backgroundImage:
        "linear-gradient(to bottom, rgba(0,0,0,0.45), rgba(0,0,0,0))",
    },
    background: {
      ...StyleSheet.absoluteFill,
      backgroundColor: C.surface,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: C.border,
    },
    bar: {
      height: BAR_HEIGHT,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingHorizontal: 16,
    },
    title: {
      flex: 1,
      minWidth: 0,
      textAlign: "center",
      fontSize: 17,
      fontFamily: FONTS.semibold,
      fontWeight: "600",
      color: C.dark,
    },
    button: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: "center",
      justifyContent: "center",
    },
    buttonOnPhoto: { backgroundColor: "rgba(0,0,0,0.5)" },
    buttonSolid: { backgroundColor: C.fill },
    pressed: { opacity: 0.7, transform: [{ scale: 0.95 }] },
  });
