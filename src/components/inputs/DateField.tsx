import { useMemo, useState } from "react";
import {
  Keyboard,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, {
  Easing,
  FadeIn,
  ReduceMotion,
  SlideInDown,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { selectionFeedback } from "../../services/feedback";
import { C, commonStyles } from "../../theme";
import {
  addDays,
  atLocalNoon,
  buildMonthGrid,
  longDateLabel,
  monthYearLabel,
  today,
} from "../../utils/dates";
import { Btn, Chip, FieldError, Icon, PressableScale } from "../ui";
import type { DateFieldProps } from "./DateField.types";

const WEEKDAYS = ["L", "M", "X", "J", "V", "S", "D"];

const PRESETS = [
  { label: "Hoy", days: 0 },
  { label: "Mañana", days: 1 },
  { label: "+7 días", days: 7 },
  { label: "+15 días", days: 15 },
  { label: "+30 días", days: 30 },
];

const sheetEasing = Easing.bezier(0.23, 1, 0.32, 1);
const backdropEntering = FadeIn.duration(180).reduceMotion(ReduceMotion.System);
const sheetEntering = SlideInDown.duration(260)
  .easing(sheetEasing)
  .reduceMotion(ReduceMotion.System);

export function DateField({ value, onChange, error }: DateFieldProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isCompact = width < 560;
  const currentDay = today();
  const minYear = Number(currentDay.slice(0, 4));
  const minMonth = Number(currentDay.slice(5, 7)) - 1;
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(() => {
    const base = atLocalNoon(value || currentDay);
    return { year: base.getFullYear(), month: base.getMonth() };
  });

  const label = value
    ? value === currentDay
      ? `Hoy · ${longDateLabel(value)}`
      : longDateLabel(value)
    : "";

  const cells = useMemo(
    () => buildMonthGrid(cursor.year, cursor.month),
    [cursor.year, cursor.month],
  );

  const canGoPrev =
    cursor.year > minYear ||
    (cursor.year === minYear && cursor.month > minMonth);

  const openCalendar = () => {
    Keyboard.dismiss();
    const base = atLocalNoon(value || currentDay);
    setCursor({ year: base.getFullYear(), month: base.getMonth() });
    setOpen(true);
  };

  const shiftMonth = (delta: number) => {
    selectionFeedback();
    setCursor((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1, 12);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  const pickDate = (iso: string) => {
    selectionFeedback();
    onChange(iso);
    setOpen(false);
  };

  return (
    <View style={s.group}>
      <View style={s.labelRow}>
        <Text style={commonStyles.fieldLabel}>Fecha de entrega</Text>
        <Text style={s.optionalTag}>Opcional</Text>
      </View>

      <View style={[s.control, !!error && s.controlError]}>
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
              color={error ? C.danger : C.accent}
            />
          </View>
          <Text style={[s.value, !value && s.placeholder]} numberOfLines={1}>
            {label || "Elegir fecha en el calendario"}
          </Text>
          {!value && <Icon name="chevron-forward" size={16} color={C.muted} />}
        </Pressable>
        {!!value && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quitar fecha"
            hitSlop={12}
            onPress={() => {
              selectionFeedback();
              onChange("");
            }}
            style={s.clearIcon}
          >
            <Icon name="close-circle" size={18} color={C.muted} />
          </Pressable>
        )}
      </View>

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

      <FieldError message={error} />

      <Modal
        visible={open}
        transparent
        animationType="none"
        onRequestClose={() => setOpen(false)}
      >
        <Animated.View
          entering={backdropEntering}
          style={[s.backdrop, isCompact && s.backdropBottom]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cerrar calendario"
            style={StyleSheet.absoluteFill}
            onPress={() => setOpen(false)}
          />
          <Animated.View
            entering={sheetEntering}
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
              <PressableScale
                accessibilityLabel="Cerrar calendario"
                onPress={() => setOpen(false)}
                scale={0.92}
                hitSlop={8}
                style={s.closeBtn}
              >
                <Icon name="close" size={20} color={C.dark} />
              </PressableScale>
            </View>

            <View style={s.monthBar}>
              <PressableScale
                accessibilityLabel="Mes anterior"
                disabled={!canGoPrev}
                onPress={() => shiftMonth(-1)}
                scale={0.92}
                hitSlop={8}
                style={s.navBtn}
              >
                <Icon
                  name="chevron-back"
                  size={18}
                  color={canGoPrev ? C.dark : C.border}
                />
              </PressableScale>
              <Text style={s.monthLabel}>
                {monthYearLabel(cursor.year, cursor.month)}
              </Text>
              <PressableScale
                accessibilityLabel="Mes siguiente"
                onPress={() => shiftMonth(1)}
                scale={0.92}
                hitSlop={8}
                style={s.navBtn}
              >
                <Icon name="chevron-forward" size={18} color={C.dark} />
              </PressableScale>
            </View>

            <View style={s.weekdayRow}>
              {WEEKDAYS.map((dayName) => (
                <Text key={dayName} style={s.weekdayText}>
                  {dayName}
                </Text>
              ))}
            </View>

            <View style={s.grid}>
              {cells.map((cell, index) => {
                if (!cell) {
                  return <View key={`empty-${index}`} style={s.daySlot} />;
                }
                const isPast = cell.iso < currentDay;
                const isToday = cell.iso === currentDay;
                const isSelected = cell.iso === value;
                return (
                  <View key={cell.iso} style={s.daySlot}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={longDateLabel(cell.iso)}
                      accessibilityState={{
                        selected: isSelected,
                        disabled: isPast,
                      }}
                      disabled={isPast}
                      hitSlop={4}
                      onPress={() => pickDate(cell.iso)}
                      style={({ pressed }) => [
                        s.dayCircle,
                        isToday && !isSelected && s.dayToday,
                        isSelected && s.daySelected,
                        pressed && !isPast && s.pressed,
                      ]}
                    >
                      <Text
                        style={[
                          s.dayText,
                          isPast && s.dayPast,
                          isToday && !isSelected && s.dayTodayText,
                          isSelected && s.daySelectedText,
                        ]}
                      >
                        {cell.day}
                      </Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>

            <View style={s.sheetFooter}>
              <View style={s.flex}>
                <Btn
                  label="Elegir hoy"
                  secondary
                  small
                  onPress={() => pickDate(currentDay)}
                />
              </View>
              {!!value && (
                <View style={s.flex}>
                  <Btn
                    label="Quitar fecha"
                    secondary
                    small
                    onPress={() => {
                      selectionFeedback();
                      onChange("");
                      setOpen(false);
                    }}
                  />
                </View>
              )}
            </View>
          </Animated.View>
        </Animated.View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  group: { gap: 8 },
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
  placeholder: { color: "#96998D", fontWeight: "400" },
  clearIcon: { padding: 4 },
  presets: { gap: 8, paddingVertical: 2 },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(25, 28, 22, 0.45)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  backdropBottom: {
    justifyContent: "flex-end",
    padding: 0,
  },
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
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: C.wash,
    alignItems: "center",
    justifyContent: "center",
  },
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
    backgroundColor: C.accent,
  },
  dayText: {
    fontSize: 15,
    fontWeight: "600",
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  dayPast: {
    color: "#C5C7BE",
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
