import { useEffect } from "react";
import { StyleSheet, Text, View, type StyleProp, type TextStyle } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { FONTS } from "../theme";
import { splitMoneyParts } from "../utils/format";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
const ROLL_SPRING = { duration: 380, dampingRatio: 0.88 } as const;

function DigitWheel({
  digit,
  lineHeight,
  textStyle,
  reduced,
}: {
  digit: number;
  lineHeight: number;
  textStyle: TextStyle;
  reduced: boolean;
}) {
  const offset = useSharedValue(-digit * lineHeight);

  useEffect(() => {
    const target = -digit * lineHeight;
    if (reduced) {
      offset.set(target);
      return;
    }
    offset.set(withSpring(target, ROLL_SPRING));
  }, [digit, lineHeight, offset, reduced]);

  const wheelStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: offset.get() }],
  }));

  return (
    <View style={[s.clip, { height: lineHeight }]}>
      <Animated.View style={wheelStyle}>
        {DIGITS.map((item) => (
          <View key={item} style={[s.cell, { height: lineHeight }]}>
            <Text style={[textStyle, { lineHeight }]}>{item}</Text>
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

function RollingSegment({
  text,
  lineHeight,
  textStyle,
  reduced,
}: {
  text: string;
  lineHeight: number;
  textStyle: TextStyle;
  reduced: boolean;
}) {
  const chars = text.split("");
  return (
    <View style={s.row}>
      {chars.map((char, index) => {
        const key = `${chars.length - index}-${char >= "0" && char <= "9" ? "d" : char}`;
        if (char >= "0" && char <= "9") {
          return (
            <DigitWheel
              key={key}
              digit={Number(char)}
              lineHeight={lineHeight}
              textStyle={textStyle}
              reduced={reduced}
            />
          );
        }
        return (
          <Text key={key} style={[textStyle, { lineHeight }]}>
            {char}
          </Text>
        );
      })}
    </View>
  );
}

export function RollingMoney({
  value,
  size,
  color = "#fff",
  fractionOpacity = 0.68,
  style,
}: {
  value: number;
  size: number;
  color?: string;
  fractionOpacity?: number;
  style?: StyleProp<TextStyle>;
}) {
  const reduced = useReducedMotion();
  const { whole, fraction } = splitMoneyParts(value);
  const wholeLineHeight = Math.round(size * 1.15);
  const fractionSize = Math.max(14, Math.round(size * 0.68));
  const fractionLineHeight = Math.round(fractionSize * 1.15);

  const wholeTextStyle: TextStyle = {
    fontSize: size,
    fontFamily: FONTS.bold,
    fontWeight: "700",
    letterSpacing: -Math.max(0.6, size * 0.038),
    color,
    fontVariant: ["tabular-nums"],
  };

  const fractionTextStyle: TextStyle = {
    fontSize: fractionSize,
    fontFamily: FONTS.semibold,
    fontWeight: "600",
    letterSpacing: -0.4,
    color,
    opacity: fractionOpacity,
    fontVariant: ["tabular-nums"],
  };

  return (
    <View
      style={[s.container, style]}
      accessibilityLabel={`${whole}${fraction}`}
    >
      <RollingSegment
        text={whole}
        lineHeight={wholeLineHeight}
        textStyle={wholeTextStyle}
        reduced={reduced}
      />
      {fraction ? (
        <View style={[s.fractionWrap, { paddingBottom: Math.round(size * 0.06) }]}>
          <RollingSegment
            text={fraction}
            lineHeight={fractionLineHeight}
            textStyle={fractionTextStyle}
            reduced={reduced}
          />
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-end",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  clip: {
    overflow: "hidden",
  },
  cell: {
    alignItems: "center",
    justifyContent: "center",
  },
  fractionWrap: {
    justifyContent: "flex-end",
  },
});
