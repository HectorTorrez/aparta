import { StyleSheet } from "react-native";
import { useThemedStyles } from "../state/ThemeProvider";
import { C, type ThemeColors } from "../theme";

export const createGroupedStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    input: {
      flex: 1,
      fontSize: 17,
      letterSpacing: -0.4,
      color: colors.dark,
      paddingVertical: 12,
      textAlign: "right",
      outlineWidth: 0,
      minWidth: 0,
    },
    inputLeft: { textAlign: "left" },
  });

export const groupedStyles = createGroupedStyles(C);

export const useGroupedStyles = () => useThemedStyles(createGroupedStyles);
