import { Children, Fragment, isValidElement, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useThemedStyles } from "../state/ThemeProvider";
import { FONTS, type ThemeColors } from "../theme";
import { ListRow } from "./arc/list-row";
import { Surface } from "./arc/surface";
import { RequiredMark } from "./ui";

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
      <Surface
        padding={0}
        style={[s.card, background ? { backgroundColor: background } : null]}
      >
        {rows.map((row) => (
          <Fragment key={String(row.key)}>
            {row !== rows[0] && <View style={s.separator} />}
            {row}
          </Fragment>
        ))}
      </Surface>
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
  right,
  accessibilityLabel,
}: {
  label: string;
  value?: string;
  onPress?: () => void;
  chevron?: boolean;
  danger?: boolean;
  right?: ReactNode;
  accessibilityLabel?: string;
}) {
  return (
    <ListRow
      size="lg"
      title={label}
      value={value}
      onPress={onPress}
      accessory={chevron ? "chevron" : "none"}
      destructive={danger}
      trailing={right}
      accessibilityLabel={accessibilityLabel}
    />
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

const createStyles = (C: ThemeColors) =>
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
    card: { overflow: "hidden" },
    separator: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: C.borderSubtle,
      marginHorizontal: 16,
    },
    row: {
      minHeight: 50,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingHorizontal: 16,
      paddingVertical: 11,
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
