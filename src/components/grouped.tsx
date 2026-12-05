import { Children, Fragment, isValidElement, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { C } from "../theme";
import { Icon, type IconName } from "./ui";

export function GroupedSection({
  header,
  footer,
  background = C.surface,
  children,
}: {
  header?: string;
  footer?: string;
  background?: string;
  children: ReactNode;
}) {
  const rows = Children.toArray(children).filter(isValidElement);
  return (
    <View style={s.section}>
      {header && <Text style={s.header}>{header.toUpperCase()}</Text>}
      <View style={[s.card, { backgroundColor: background }]}>
        {rows.map((row, index) => (
          <Fragment key={row.key ?? index}>
            {index > 0 && <View style={s.separator} />}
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
  icon,
  iconColor = C.accent,
  onPress,
  chevron = !!onPress,
  danger = false,
  centered = false,
  right,
  accessibilityLabel,
}: {
  label: string;
  value?: string;
  icon?: IconName;
  iconColor?: string;
  onPress?: () => void;
  chevron?: boolean;
  danger?: boolean;
  centered?: boolean;
  right?: ReactNode;
  accessibilityLabel?: string;
}) {
  const content = (
    <>
      {icon && (
        <View style={[s.iconBox, { backgroundColor: iconColor }]}>
          <Icon name={icon} size={17} color="#fff" />
        </View>
      )}
      <Text
        style={[s.label, danger && s.danger, centered && s.centered]}
        numberOfLines={1}
      >
        {label}
      </Text>
      {value !== undefined && (
        <Text style={s.value} numberOfLines={1}>
          {value}
        </Text>
      )}
      {right}
      {chevron && (
        <Icon name="chevron-forward" size={16} color={C.tertiary} />
      )}
    </>
  );
  if (!onPress) return <View style={s.row}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={({ pressed }) => [s.row, pressed && s.pressed]}
    >
      {content}
    </Pressable>
  );
}

export function GroupedField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <View style={s.row}>
      <Text style={s.fieldLabel}>{label}</Text>
      <View style={s.fieldControl}>{children}</View>
    </View>
  );
}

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

const s = StyleSheet.create({
  section: { gap: 6 },
  header: {
    fontSize: 13,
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
    borderRadius: 14,
    overflow: "hidden",
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: C.border,
    marginLeft: 16,
  },
  row: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
  },
  pressed: { backgroundColor: C.border },
  iconBox: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    flex: 1,
    fontSize: 17,
    letterSpacing: -0.4,
    color: C.dark,
  },
  centered: { textAlign: "center" },
  danger: { color: C.danger },
  value: {
    flexShrink: 1,
    fontSize: 17,
    letterSpacing: -0.4,
    color: C.secondary,
    textAlign: "right",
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
