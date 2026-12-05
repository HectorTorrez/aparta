import { StyleSheet } from "react-native";
import { C } from "../theme";

export const groupedStyles = StyleSheet.create({
  input: {
    flex: 1,
    fontSize: 17,
    letterSpacing: -0.4,
    color: C.dark,
    paddingVertical: 12,
    textAlign: "right",
    outlineWidth: 0,
    minWidth: 0,
  },
  inputLeft: { textAlign: "left" },
});
