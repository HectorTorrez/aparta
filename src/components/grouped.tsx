import { Children, Fragment, isValidElement, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  createCSSAnimatedComponent,
  useReducedMotion,
} from "react-native-reanimated";
import { useThemeColors, useThemedStyles } from "../state/ThemeProvider";
import { cardElevation, FONTS, type ThemeColors } from "../theme";
import { EASE_OUT_CSS, PRESS_DURATION } from "./motion";
import { Icon, RequiredMark } from "./ui";

const RowSurface = createCSSAnimatedComponent(View);

export function GroupedSection({
  header,
  footer,
  required = false,
  background,
  children,
}: {
  header?: string;
  footer?: string;
  required?: boolean;
  background?: string;
  children: ReactNode;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const rows = Children.toArray(children).filter(isValidElement);
  return (
    <View style={s.section}>
      {header && (
        <Text style={s.header}>
          {header}
          {required ? <RequiredMark /> : null}
        </Text>
      )}
      <View style={[s.card, { backgroundColor: background ?? colors.surface }]}>
        {rows.map((row) => (
          <Fragment key={String(row.key)}>
            {row !== rows[0] && <View style={s.separator} />}
            {row}
          </Fragment>
        ))}
      </View>
      {footer && <Text style={s.footer}>{footer}</Text>}
    </View>
  );
}

export function GroupedRow({
  label,
  value,
  onPress,
  chevron = !!onPress,
  danger = false,
  centered = false,
  right,
  accessibilityLabel,
}: {
  label: string;
  value?: string;
  onPress?: () => void;
  chevron?: boolean;
  danger?: boolean;
  centered?: boolean;
  right?: ReactNode;
  accessibilityLabel?: string;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const reduced = useReducedMotion();
  const content = (
    <>
      <Text
        style={[s.label, danger && s.danger, centered && s.centered]}
        numberOfLines={1}
      >
        {label}
      </Text>
      {value !== undefined && <Text style={s.value}>{value}</Text>}
      {right}
      {chevron && (
        <Icon name="chevron-forward" size={16} color={colors.tertiary} />
      )}
    </>
  );
  if (!onPress) return <View style={s.row}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
    >
      {({ pressed }) => (
        <RowSurface
          style={[
            s.row,
            pressed && s.pressed,
            {
              transitionProperty: "backgroundColor",
              transitionDuration: reduced ? "0ms" : PRESS_DURATION,
              transitionTimingFunction: EASE_OUT_CSS,
            },
          ]}
        >
          {content}
        </RowSurface>
      )}
    </Pressable>
  );
}

export function GroupedField({
  label,
  required = false,
  children,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
}) {
  const s = useThemedStyles(createStyles);
  return (
    <View style={s.row}>
      <Text style={s.fieldLabel}>
        {label}
        {required ? <RequiredMark /> : null}
      </Text>
      <View style={s.fieldControl}>{children}</View>
    </View>
  );
}

const createStyles = (C: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    section: { gap: 6 },
    header: {
      fontSize: 14,
      fontFamily: FONTS.semibold,
      color: C.secondary,
      paddingHorizontal: 16,
    },
    footer: {
      fontSize: 13,
      lineHeight: 18,
      color: C.secondary,
      paddingHorizontal: 16,
    },
    card: {
      backgroundColor: C.surface,
      borderRadius: 16,
      overflow: "hidden",
      ...(isDark ? {} : cardElevation),
    },
    separator: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: C.borderSubtle,
      marginLeft: 16,
    },
    row: {
      minHeight: 50,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingHorizontal: 16,
      paddingVertical: 11,
    },
    pressed: { backgroundColor: C.wash },
    label: {
      flex: 1,
      minWidth: 0,
      fontSize: 16,
      fontFamily: FONTS.medium,
      letterSpacing: -0.2,
      color: C.dark,
    },
    centered: { textAlign: "center" },
    danger: { color: C.danger },
    value: {
      flexShrink: 0,
      maxWidth: "58%",
      fontSize: 17,
      letterSpacing: -0.4,
      color: C.secondary,
      textAlign: "right",
      fontVariant: ["tabular-nums"],
    },
    fieldLabel: {
      width: 112,
      fontSize: 17,
      letterSpacing: -0.4,
      color: C.dark,
    },
    fieldControl: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      minWidth: 0,
    },
  });
