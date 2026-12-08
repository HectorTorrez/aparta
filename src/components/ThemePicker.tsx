import { StyleSheet, Text, View } from "react-native";
import {
  THEME_LABELS,
  THEME_PREFERENCES,
  type ThemePreference,
} from "../domain/theme";
import { selectionFeedback } from "../services/feedback";
import { useThemeColors, useThemedStyles } from "../state/ThemeProvider";
import { DARK_COLORS, LIGHT_COLORS, type ThemeColors } from "../theme";
import { Icon, PressableScale } from "./ui";

function MiniSurface({
  palette,
  compact = false,
}: {
  palette: ThemeColors;
  compact?: boolean;
}) {
  const s = useThemedStyles(createStyles);
  return (
    <View
      style={[
        s.previewPane,
        compact && s.previewPaneHalf,
        { backgroundColor: palette.bg },
      ]}
    >
      <View style={s.miniTop}>
        <View
          style={[
            s.miniTitle,
            compact && s.miniTitleCompact,
            { backgroundColor: palette.dark },
          ]}
        />
        <View
          style={[s.miniDot, { backgroundColor: palette.accent }]}
        />
      </View>
      <View
        style={[s.miniHero, { backgroundColor: palette.accentSolid }]}
      >
        <View style={s.miniHeroLine} />
      </View>
      <View style={s.miniRows}>
        <View
          style={[s.miniRow, { backgroundColor: palette.surface }]}
        />
        <View
          style={[s.miniRowShort, { backgroundColor: palette.border }]}
        />
      </View>
    </View>
  );
}

function ThemePreview({ option }: { option: ThemePreference }) {
  if (option === "light") return <MiniSurface palette={LIGHT_COLORS} />;
  if (option === "dark") return <MiniSurface palette={DARK_COLORS} />;
  return (
    <>
      <MiniSurface palette={LIGHT_COLORS} compact />
      <MiniSurface palette={DARK_COLORS} compact />
    </>
  );
}

export function ThemePicker({
  value,
  onChange,
}: {
  value: ThemePreference;
  onChange: (next: ThemePreference) => void;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);

  return (
    <View style={s.grid} accessibilityRole="radiogroup">
      {THEME_PREFERENCES.map((option) => {
        const selected = option === value;
        const label = THEME_LABELS[option];
        return (
          <PressableScale
            key={option}
            accessibilityRole="radio"
            accessibilityLabel={`Tema ${label}`}
            accessibilityState={{ selected, checked: selected }}
            onPress={() => {
              if (selected) return;
              selectionFeedback();
              onChange(option);
            }}
            scale={0.97}
            containerStyle={s.optionWrap}
            style={s.option}
          >
            <View style={[s.frame, selected && s.frameSelected]}>
              <ThemePreview option={option} />
            </View>
            <View style={s.labelRow}>
              <View style={[s.radio, selected && s.radioSelected]}>
                {selected && (
                  <Icon
                    name="checkmark"
                    size={10}
                    color={colors.appleText}
                  />
                )}
              </View>
              <Text
                style={[s.label, selected && s.labelSelected]}
                numberOfLines={1}
              >
                {label}
              </Text>
            </View>
          </PressableScale>
        );
      })}
    </View>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    grid: {
      flexDirection: "row",
      gap: 10,
      padding: 14,
    },
    optionWrap: { flex: 1, minWidth: 0 },
    option: {
      alignItems: "center",
      gap: 8,
    },
    frame: {
      width: "100%",
      height: 84,
      borderRadius: 12,
      overflow: "hidden",
      flexDirection: "row",
      borderWidth: 2,
      borderColor: C.border,
    },
    frameSelected: {
      borderColor: C.accent,
    },
    previewPane: {
      flex: 1,
      padding: 8,
      gap: 6,
      justifyContent: "space-between",
    },
    previewPaneHalf: {
      padding: 6,
      gap: 5,
    },
    miniTop: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 4,
    },
    miniTitle: {
      height: 5,
      width: "44%",
      borderRadius: 3,
      opacity: 0.78,
    },
    miniTitleCompact: {
      width: "56%",
    },
    miniDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
    },
    miniHero: {
      height: 24,
      borderRadius: 6,
      padding: 5,
      justifyContent: "flex-end",
    },
    miniHeroLine: {
      height: 3,
      width: "65%",
      borderRadius: 2,
      backgroundColor: "rgba(255, 255, 255, 0.75)",
    },
    miniRows: {
      gap: 4,
    },
    miniRow: {
      height: 8,
      width: "88%",
      borderRadius: 4,
    },
    miniRowShort: {
      height: 6,
      width: "62%",
      borderRadius: 3,
    },
    labelRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
    },
    radio: {
      width: 16,
      height: 16,
      borderRadius: 8,
      borderWidth: 1.5,
      borderColor: C.tertiary,
      alignItems: "center",
      justifyContent: "center",
    },
    radioSelected: {
      backgroundColor: C.accent,
      borderColor: C.accent,
    },
    label: {
      fontSize: 13,
      fontWeight: "500",
      color: C.secondary,
    },
    labelSelected: {
      fontWeight: "700",
      color: C.dark,
    },
  });
