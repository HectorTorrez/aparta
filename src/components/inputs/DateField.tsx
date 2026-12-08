import { useMemo, useState } from "react";
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { selectionFeedback } from "../../services/feedback";
import {
  useCommonStyles,
  useThemeColors,
  useThemedStyles,
} from "../../state/ThemeProvider";
import type { ThemeColors } from "../../theme";
import {
  addDays,
  atLocalNoon,
  buildMonthGrid,
  type CalendarDayCell,
  longDateLabel,
  monthYearLabel,
  today,
} from "../../utils/dates";
import { BottomSheet } from "../BottomSheet";
import {
  Btn,
  Chip,
  FieldError,
  Icon,
  IconButton,
  PressableScale,
  RequiredMark,
} from "../ui";
import type { DateFieldProps } from "./DateField.types";

const WEEKDAYS = ["L", "M", "X", "J", "V", "S", "D"];

const PRESETS = [
  { label: "Hoy", days: 0 },
  { label: "Mañana", days: 1 },
  { label: "+7 días", days: 7 },
  { label: "+15 días", days: 15 },
  { label: "+30 días", days: 30 },
];

type Cursor = { year: number; month: number };

const cursorFor = (iso: string): Cursor => {
  const base = atLocalNoon(iso);
  return { year: base.getFullYear(), month: base.getMonth() };
};

function displayLabel(value: string, currentDay: string) {
  if (!value) return "";
  if (value === currentDay) return `Hoy · ${longDateLabel(value)}`;
  return longDateLabel(value);
}

function CalendarDay({
  cell,
  currentDay,
  value,
  onPick,
}: {
  cell: CalendarDayCell;
  currentDay: string;
  value: string;
  onPick: (iso: string) => void;
}) {
  const s = useThemedStyles(createStyles);
  const isPast = cell.iso < currentDay;
  const isToday = cell.iso === currentDay;
  const isSelected = cell.iso === value;
  const highlightToday = isToday && !isSelected;
  return (
    <View style={s.daySlot}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={longDateLabel(cell.iso)}
        accessibilityState={{ selected: isSelected, disabled: isPast }}
        disabled={isPast}
        hitSlop={4}
        onPress={() => onPick(cell.iso)}
        style={({ pressed }) => [
          s.dayCircle,
          highlightToday && s.dayToday,
          isSelected && s.daySelected,
          pressed && !isPast && s.pressed,
        ]}
      >
        <Text
          style={[
            s.dayText,
            isPast && s.dayPast,
            highlightToday && s.dayTodayText,
            isSelected && s.daySelectedText,
          ]}
        >
          {cell.day}
        </Text>
      </Pressable>
    </View>
  );
}

function CalendarGrid({
  cursor,
  currentDay,
  value,
  onPick,
}: {
  cursor: Cursor;
  currentDay: string;
  value: string;
  onPick: (iso: string) => void;
}) {
  const s = useThemedStyles(createStyles);
  const cells = useMemo(
    () => buildMonthGrid(cursor.year, cursor.month),
    [cursor.year, cursor.month],
  );
  return (
    <View style={s.grid}>
      {cells.map((cell) =>
        cell.iso === null ? (
          <View key={cell.key} style={s.daySlot} />
        ) : (
          <CalendarDay
            key={cell.key}
            cell={cell}
            currentDay={currentDay}
            value={value}
            onPick={onPick}
          />
        ),
      )}
    </View>
  );
}

function MonthBar({
  cursor,
  currentDay,
  onShift,
}: {
  cursor: Cursor;
  currentDay: string;
  onShift: (delta: number) => void;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const min = cursorFor(currentDay);
  const canGoPrev =
    cursor.year > min.year ||
    (cursor.year === min.year && cursor.month > min.month);
  return (
    <View style={s.monthBar}>
      <PressableScale
        accessibilityLabel="Mes anterior"
        disabled={!canGoPrev}
        onPress={() => onShift(-1)}
        scale={0.95}
        hitSlop={8}
        style={s.navBtn}
      >
        <Icon
          name="chevron-back"
          size={18}
          color={canGoPrev ? colors.dark : colors.border}
        />
      </PressableScale>
      <Text style={s.monthLabel}>
        {monthYearLabel(cursor.year, cursor.month)}
      </Text>
      <PressableScale
        accessibilityLabel="Mes siguiente"
        onPress={() => onShift(1)}
        scale={0.95}
        hitSlop={8}
        style={s.navBtn}
      >
        <Icon name="chevron-forward" size={18} color={colors.dark} />
      </PressableScale>
    </View>
  );
}

function CalendarSheet({
  visible,
  value,
  currentDay,
  initialCursor,
  onPick,
  onClear,
  onClose,
}: {
  visible: boolean;
  value: string;
  currentDay: string;
  initialCursor: Cursor;
  onPick: (iso: string) => void;
  onClear: () => void;
  onClose: () => void;
}) {
  const s = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isCompact = width < 560;
  const [cursor, setCursor] = useState(initialCursor);
  const [shownCursor, setShownCursor] = useState(initialCursor);

  if (shownCursor !== initialCursor) {
    setShownCursor(initialCursor);
    setCursor(initialCursor);
  }

  const shiftMonth = (delta: number) => {
    selectionFeedback();
    setCursor((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1, 12);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      closeLabel="Cerrar calendario"
      docked={isCompact}
      style={[
        s.sheet,
        isCompact && [
          s.sheetBottom,
          { paddingBottom: Math.max(insets.bottom, 16) + 8 },
        ],
      ]}
    >
      {isCompact && <View style={s.grabber} />}

      <View style={s.sheetHeader}>
        <View style={s.flex}>
          <Text style={s.sheetEyebrow}>FECHA DE ENTREGA</Text>
          <Text style={s.sheetTitle} numberOfLines={1}>
            {value ? longDateLabel(value) : "Selecciona un día"}
          </Text>
        </View>
        <IconButton
          icon="close"
          label="Cerrar calendario"
          onPress={onClose}
        />
      </View>

      <MonthBar cursor={cursor} currentDay={currentDay} onShift={shiftMonth} />

      <View style={s.weekdayRow}>
        {WEEKDAYS.map((dayName) => (
          <Text key={dayName} style={s.weekdayText}>
            {dayName}
          </Text>
        ))}
      </View>

      <CalendarGrid
        cursor={cursor}
        currentDay={currentDay}
        value={value}
        onPick={onPick}
      />

      <View style={s.sheetFooter}>
        <View style={s.flex}>
          <Btn
            label="Elegir hoy"
            secondary
            small
            onPress={() => onPick(currentDay)}
          />
        </View>
        {!!value && (
          <View style={s.flex}>
            <Btn label="Quitar fecha" secondary small onPress={onClear} />
          </View>
        )}
      </View>
    </BottomSheet>
  );
}

function DatePresets({
  value,
  currentDay,
  onChange,
}: {
  value: string;
  currentDay: string;
  onChange: (value: string) => void;
}) {
  const s = useThemedStyles(createStyles);
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={s.presets}
    >
      {PRESETS.map((preset) => {
        const target = addDays(currentDay, preset.days);
        return (
          <Chip
            key={preset.days}
            label={preset.label}
            selected={value === target}
            onPress={() => {
              selectionFeedback();
              onChange(value === target ? "" : target);
            }}
          />
        );
      })}
    </ScrollView>
  );
}

export function DateField({
  value,
  onChange,
  error,
  required = false,
  variant = "field",
  label: rowLabel = "Entrega",
}: DateFieldProps) {
  const colors = useThemeColors();
  const commonStyles = useCommonStyles();
  const s = useThemedStyles(createStyles);
  const currentDay = today();
  const [open, setOpen] = useState(false);
  const [initialCursor, setInitialCursor] = useState(() =>
    cursorFor(value || currentDay),
  );
  const label = displayLabel(value, currentDay);
  const hasError = Boolean(error);

  const openCalendar = () => {
    Keyboard.dismiss();
    setInitialCursor(cursorFor(value || currentDay));
    setOpen(true);
  };

  const closeCalendar = () => setOpen(false);

  const pickDate = (iso: string) => {
    selectionFeedback();
    onChange(iso);
    setOpen(false);
  };

  const clearDate = () => {
    selectionFeedback();
    onChange("");
    setOpen(false);
  };

  const sheet = (
    <CalendarSheet
      visible={open}
      value={value}
      currentDay={currentDay}
      initialCursor={initialCursor}
      onPick={pickDate}
      onClear={clearDate}
      onClose={closeCalendar}
    />
  );

  if (variant === "row")
    return (
      <>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            value ? `${rowLabel}: ${label}` : `Elegir ${rowLabel.toLowerCase()}`
          }
          accessibilityState={{ expanded: open }}
          onPress={openCalendar}
          style={({ pressed }) => [s.row, pressed && s.rowPressed]}
        >
          <Text style={s.rowLabel}>
            {rowLabel}
            {required ? <RequiredMark /> : null}
          </Text>
          <Text style={[s.rowValue, hasError && s.rowError]} numberOfLines={1}>
            {value ? longDateLabel(value) : "Por coordinar"}
          </Text>
          <Icon name="chevron-expand" size={14} color={colors.tertiary} />
        </Pressable>
        {sheet}
      </>
    );

  return (
    <View style={s.group}>
      <View style={s.labelRow}>
        <Text style={commonStyles.fieldLabel}>
          Fecha de entrega
          {required ? <RequiredMark /> : null}
        </Text>
        {!required && <Text style={s.optionalTag}>Opcional</Text>}
      </View>

      <View style={[s.control, hasError && s.controlError]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            value ? `Fecha de entrega: ${label}` : "Elegir fecha de entrega"
          }
          accessibilityState={{ expanded: open }}
          onPress={openCalendar}
          style={({ pressed }) => [s.controlTrigger, pressed && s.pressed]}
        >
          <View style={s.calendarBadge}>
            <Icon
              name="calendar-outline"
              size={18}
              color={hasError ? colors.danger : colors.accent}
            />
          </View>
          <Text style={[s.value, !value && s.placeholder]} numberOfLines={1}>
            {label || "Elegir fecha en el calendario"}
          </Text>
          {!value && (
            <Icon name="chevron-forward" size={16} color={colors.muted} />
          )}
        </Pressable>
        {!!value && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quitar fecha"
            hitSlop={12}
            onPress={clearDate}
            style={s.clearIcon}
          >
            <Icon name="close-circle" size={18} color={colors.muted} />
          </Pressable>
        )}
      </View>

      <DatePresets value={value} currentDay={currentDay} onChange={onChange} />

      <FieldError message={error} />

      {sheet}
    </View>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
  group: { gap: 8 },
  row: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
  },
  rowPressed: { backgroundColor: C.border },
  rowLabel: { flex: 1, fontSize: 17, letterSpacing: -0.4, color: C.dark },
  rowValue: { fontSize: 17, letterSpacing: -0.4, color: C.secondary },
  rowError: { color: C.danger },
  flex: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.65 },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  optionalTag: { fontSize: 12, color: C.muted, fontWeight: "500" },
  control: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: C.border,
    borderRadius: 12,
    backgroundColor: C.surface,
    minHeight: 54,
    paddingHorizontal: 12,
  },
  controlError: { borderColor: C.danger, backgroundColor: C.dangerSoft },
  controlTrigger: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 50,
    minWidth: 0,
  },
  calendarBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: C.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  value: { flex: 1, fontSize: 16, fontWeight: "500", color: C.dark },
  placeholder: { color: C.muted, fontWeight: "400" },
  clearIcon: { padding: 4 },
  presets: { gap: 8, paddingVertical: 2 },
  sheet: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: C.surface,
    borderRadius: 24,
    padding: 20,
    gap: 16,
    borderWidth: 1,
    borderColor: C.border,
    boxShadow: "0 16px 40px rgba(25, 28, 22, 0.22)",
  },
  sheetBottom: {
    maxWidth: "100%",
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderBottomWidth: 0,
    paddingTop: 12,
  },
  grabber: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: C.border,
    alignSelf: "center",
    marginBottom: 4,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  sheetEyebrow: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
    color: C.accent,
  },
  sheetTitle: { fontSize: 18, fontWeight: "700", color: C.dark },
  monthBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: C.bg,
    borderRadius: 14,
    padding: 6,
  },
  navBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: C.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.borderSubtle,
  },
  monthLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: C.dark,
    textTransform: "capitalize",
  },
  weekdayRow: {
    flexDirection: "row",
  },
  weekdayText: {
    flex: 1,
    textAlign: "center",
    fontSize: 12,
    fontWeight: "600",
    color: C.muted,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  daySlot: {
    width: "14.2857%",
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 2,
  },
  dayCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  dayToday: {
    borderWidth: 1.5,
    borderColor: C.accent,
    backgroundColor: C.accentSoft,
  },
  daySelected: {
    backgroundColor: C.accentSolid,
  },
  dayText: {
    fontSize: 15,
    fontWeight: "600",
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  dayPast: {
    color: C.tertiary,
    fontWeight: "400",
  },
  dayTodayText: {
    color: C.accent,
    fontWeight: "700",
  },
  daySelectedText: {
    color: "#fff",
    fontWeight: "700",
  },
  sheetFooter: {
    flexDirection: "row",
    gap: 10,
    paddingTop: 4,
  },
  });
