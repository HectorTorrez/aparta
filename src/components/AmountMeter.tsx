import type { AmountCheck } from "@/domain/amountLimit";
import { useThemeColors, useThemedStyles } from "@/state/ThemeProvider";
import { FONTS, type ThemeColors } from "@/theme";
import { StyleSheet, Text, View } from "react-native";
import {
  createCSSAnimatedComponent,
  useReducedMotion,
} from "react-native-reanimated";
import { EASE_OUT_CSS, STATE_DURATION } from "./motion";
import { Icon } from "./ui";

const MeterSurface = createCSSAnimatedComponent(View);

export function AmountMeter({
  check,
  message,
  centered = false,
}: {
  check: AmountCheck;
  message: string;
  centered?: boolean;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const reduced = useReducedMotion();
  const over = check.status === "over";
  const exact = check.status === "exact";
  const transition = {
    transitionDuration: reduced ? "0ms" : STATE_DURATION,
    transitionTimingFunction: EASE_OUT_CSS,
  } as const;

  return (
    <View style={s.root}>
      <MeterSurface
        accessible={false}
        style={[
          s.track,
          {
            backgroundColor: over ? colors.danger : colors.wash,
            transitionProperty: "backgroundColor",
            ...transition,
          },
        ]}
      >
        <MeterSurface
          style={[
            s.fill,
            over && s.limitEdge,
            {
              width: `${check.coveredShare * 100}%`,
              backgroundColor: exact ? colors.green : colors.accent,
              transitionProperty: ["width", "backgroundColor"],
              ...transition,
            },
          ]}
        />
      </MeterSurface>
      <View
        style={[s.messageRow, centered && s.centered]}
        accessibilityLiveRegion="polite"
      >
        {over ? (
          <Icon name="alert-circle" size={16} color={colors.danger} />
        ) : null}
        <Text style={[s.message, exact && s.exact, over && s.over]}>
          {message}
        </Text>
      </View>
    </View>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    root: { alignSelf: "stretch", gap: 8 },
    track: { height: 8, borderRadius: 4, overflow: "hidden" },
    fill: { height: "100%" },
    limitEdge: { borderRightWidth: 2, borderRightColor: C.surface },
    messageRow: {
      minHeight: 20,
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
    },
    centered: { justifyContent: "center" },
    message: {
      flexShrink: 1,
      fontSize: 14,
      fontFamily: FONTS.medium,
      color: C.secondary,
      fontVariant: ["tabular-nums"],
    },
    exact: { color: C.green },
    over: { color: C.danger, fontFamily: FONTS.semibold },
  });
