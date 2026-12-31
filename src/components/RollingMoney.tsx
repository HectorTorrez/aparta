import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { FONTS } from "../theme";
import { splitMoneyParts } from "../utils/format";
import { RollingText } from "./arc/rolling-number";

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
  style?: StyleProp<ViewStyle>;
}) {
  const { whole, fraction } = splitMoneyParts(value);
  const fractionSize = Math.max(14, Math.round(size * 0.68));

  return (
    <View
      style={[s.container, style]}
      accessible
      accessibilityLabel={`${whole}${fraction}`}
    >
      <RollingText
        text={whole}
        rank={value}
        color={color}
        textStyle={{
          fontSize: size,
          lineHeight: Math.round(size * 1.15),
          fontFamily: FONTS.semibold,
          letterSpacing: -Math.max(0.6, size * 0.038),
        }}
      />
      {fraction ? (
        <RollingText
          text={fraction}
          rank={value}
          color={color}
          style={{
            opacity: fractionOpacity,
            paddingBottom: Math.round(size * 0.06),
          }}
          textStyle={{
            fontSize: fractionSize,
            lineHeight: Math.round(fractionSize * 1.15),
            fontFamily: FONTS.medium,
            letterSpacing: -0.4,
          }}
        />
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flexDirection: "row", alignItems: "flex-end" },
});
