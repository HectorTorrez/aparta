import { memo, useCallback, useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  useCommonStyles,
  useThemeColors,
  useThemedStyles,
} from "../../state/ThemeProvider";
import type { ThemeColors } from "../../theme";
import {
  COUNTRY_CODES,
  DEFAULT_DIAL_CODE,
  composeInternationalPhone,
  findCountryByDialCode,
  formatLocalPhone,
  sanitizeLocalDigits,
  splitInternationalPhone,
  type CountryCode,
} from "../../utils/phone";
import { containsSearch, normalizeSearch } from "../../utils/search";
import { BottomSheet } from "../BottomSheet";
import { GroupedField } from "../grouped";
import { useGroupedStyles } from "../groupedStyles";
import { FieldError, Icon, IconButton, RequiredMark } from "../ui";

const countryKey = (item: CountryCode) => `${item.code}-${item.dialCode}`;
const SELECTED_STATE = { selected: true } as const;
const UNSELECTED_STATE = { selected: false } as const;

const CountryRow = memo(function CountryRow({
  item,
  active,
  onSelect,
}: {
  item: CountryCode;
  active: boolean;
  onSelect: (dialCode: string) => void;
}) {
  const s = useThemedStyles(createStyles);
  const handlePress = useCallback(() => {
    onSelect(item.dialCode);
  }, [onSelect, item.dialCode]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.name} +${item.dialCode}`}
      accessibilityState={active ? SELECTED_STATE : UNSELECTED_STATE}
      onPress={handlePress}
      style={({ pressed }) => [
        s.countryRow,
        active && s.countryRowActive,
        pressed && s.pressed,
      ]}
    >
      <Text style={s.flag}>{item.flag}</Text>
      <Text style={s.countryName} numberOfLines={1}>
        {item.name}
      </Text>
      <Text style={[s.countryDial, active && s.countryDialActive]}>
        +{item.dialCode}
      </Text>
    </Pressable>
  );
});

function CountryCodeModal({
  visible,
  selectedDialCode,
  onSelect,
  onClose,
}: {
  visible: boolean;
  selectedDialCode: string;
  onSelect: (dialCode: string) => void;
  onClose: () => void;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");

  const handleClose = useCallback(() => {
    setQuery("");
    onClose();
  }, [onClose]);

  const handleChoose = useCallback(
    (dialCode: string) => {
      onSelect(dialCode);
      setQuery("");
      onClose();
    },
    [onSelect, onClose],
  );

  const trimmed = query.trim();
  const numericQuery = trimmed.replace(/\D/g, "");
  const needle = normalizeSearch(trimmed);

  const filtered = useMemo(() => {
    if (!needle && !numericQuery) return [...COUNTRY_CODES];
    return COUNTRY_CODES.filter((country) => {
      if (numericQuery && country.dialCode.includes(numericQuery)) return true;
      return (
        containsSearch(normalizeSearch(country.name), needle) ||
        containsSearch(normalizeSearch(country.code), needle)
      );
    });
  }, [needle, numericQuery]);

  const showCustom =
    numericQuery.length >= 1 &&
    numericQuery.length <= 4 &&
    !COUNTRY_CODES.some((country) => country.dialCode === numericQuery);

  const renderCountry = useCallback(
    ({ item }: { item: CountryCode }) => (
      <CountryRow
        item={item}
        active={item.dialCode === selectedDialCode}
        onSelect={handleChoose}
      />
    ),
    [selectedDialCode, handleChoose],
  );

  return (
    <BottomSheet
      visible={visible}
      onClose={handleClose}
      closeLabel="Cerrar selector de país"
      style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}
    >
      <View style={s.grabber} />
      <View style={s.sheetHeader}>
        <Text style={s.sheetTitle}>Código de país</Text>
        <IconButton
          icon="close"
          label="Cerrar selector de país"
          onPress={handleClose}
        />
      </View>
      <View style={s.searchBox}>
        <Icon name="search" size={16} color={colors.muted} />
        <TextInput
          accessibilityLabel="Buscar país o código"
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar país o código (ej. México, +1)"
          placeholderTextColor={colors.muted}
          autoCorrect={false}
          style={s.searchInput}
        />
        {query.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Limpiar búsqueda"
            hitSlop={8}
            onPress={() => setQuery("")}
          >
            <Icon name="close-circle" size={18} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>

      {showCustom ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Usar código +${numericQuery}`}
          onPress={() => handleChoose(numericQuery)}
          style={({ pressed }) => [s.customRow, pressed && s.pressed]}
        >
          <Icon name="globe-outline" size={20} color={colors.accent} />
          <Text style={s.customText}>Usar código +{numericQuery}</Text>
        </Pressable>
      ) : null}

      <FlatList
        data={filtered}
        keyExtractor={countryKey}
        keyboardShouldPersistTaps="handled"
        style={s.list}
        renderItem={renderCountry}
        ListEmptyComponent={
          !showCustom ? (
            <Text style={s.emptyList}>
              Escribe un código numérico (1 a 4 dígitos) para usar otro país.
            </Text>
          ) : undefined
        }
      />
    </BottomSheet>
  );
}

export function PhoneField({
  value,
  onChange,
  error,
  required = false,
  onBlur,
  variant = "standalone",
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
  onBlur?: () => void;
  variant?: "standalone" | "row";
}) {
  const colors = useThemeColors();
  const commonStyles = useCommonStyles();
  const groupedStyles = useGroupedStyles();
  const s = useThemedStyles(createStyles);
  const [focused, setFocused] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [dialCode, setDialCode] = useState(
    () => splitInternationalPhone(value, DEFAULT_DIAL_CODE).dialCode,
  );

  const parsed = useMemo(
    () => splitInternationalPhone(value, dialCode),
    [value, dialCode],
  );

  const activeDialCode = value.trim() ? parsed.dialCode : dialCode;
  const activeCountry = findCountryByDialCode(activeDialCode);
  const displayLocal = formatLocalPhone(parsed.local, activeDialCode);
  const placeholder = activeCountry?.placeholder ?? "000 000 0000";

  const handleTextChange = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) {
      onChange("");
      return;
    }
    if (trimmed.startsWith("+") || trimmed.startsWith("00")) {
      const next = splitInternationalPhone(trimmed, activeDialCode);
      setDialCode(next.dialCode);
      onChange(composeInternationalPhone(next.dialCode, next.local));
      return;
    }
    const local = sanitizeLocalDigits(text, activeDialCode);
    onChange(composeInternationalPhone(activeDialCode, local));
  };

  const handleSelectDialCode = (nextDialCode: string) => {
    setDialCode(nextDialCode);
    if (parsed.local) {
      onChange(composeInternationalPhone(nextDialCode, parsed.local));
    }
  };

  const dialButton = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Cambiar código de país, actual +${activeDialCode}`}
      onPress={() => setPickerOpen(true)}
      hitSlop={6}
      style={({ pressed }) => [
        variant === "row" ? s.rowDialButton : s.dialButton,
        pressed && s.pressed,
      ]}
    >
      {activeCountry ? <Text style={s.dialFlag}>{activeCountry.flag}</Text> : null}
      <Text style={variant === "row" ? s.rowPrefix : s.prefix}>
        +{activeDialCode}
      </Text>
      <Icon name="chevron-down" size={14} color={colors.secondary} />
    </Pressable>
  );

  if (variant === "row") {
    return (
      <>
        <GroupedField label="WhatsApp" required={required}>
          {dialButton}
          <TextInput
            accessibilityLabel={`Número de WhatsApp, código +${activeDialCode}`}
            value={displayLocal}
            onChangeText={handleTextChange}
            onBlur={onBlur}
            placeholder={placeholder}
            placeholderTextColor={colors.tertiary}
            keyboardType="phone-pad"
            textContentType="telephoneNumber"
            autoComplete="tel"
            autoCorrect={false}
            style={[groupedStyles.input, groupedStyles.inputLeft]}
          />
        </GroupedField>
        <CountryCodeModal
          visible={pickerOpen}
          selectedDialCode={activeDialCode}
          onSelect={handleSelectDialCode}
          onClose={() => setPickerOpen(false)}
        />
      </>
    );
  }

  return (
    <View style={s.group}>
      <View style={s.labelRow}>
        <Text style={commonStyles.fieldLabel}>
          WhatsApp
          {required ? <RequiredMark /> : null}
        </Text>
        {!required && <Text style={s.optionalTag}>Opcional</Text>}
      </View>
      <View
        style={[
          s.control,
          focused && s.controlFocused,
          !!error && s.controlError,
        ]}
      >
        {dialButton}
        <View style={s.divider} />
        <TextInput
          accessibilityLabel={`Número de WhatsApp, código +${activeDialCode}`}
          value={displayLocal}
          onChangeText={handleTextChange}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            onBlur?.();
          }}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
          autoComplete="tel"
          autoCorrect={false}
          style={s.input}
        />
        <View style={s.clearSlot}>
          {value.length > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Limpiar teléfono"
              hitSlop={10}
              onPress={() => onChange("")}
              style={s.clearButton}
            >
              <Icon name="close-circle" size={18} color={colors.muted} />
            </Pressable>
          )}
        </View>
      </View>
      {error ? (
        <FieldError message={error} />
      ) : (
        <Text style={commonStyles.smallLabel}>
          Toca +{activeDialCode} para elegir otro país o pega el número con +.
        </Text>
      )}
      <CountryCodeModal
        visible={pickerOpen}
        selectedDialCode={activeDialCode}
        onSelect={handleSelectDialCode}
        onClose={() => setPickerOpen(false)}
      />
    </View>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
  group: { gap: 7 },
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
    minHeight: 52,
    paddingHorizontal: 14,
  },
  controlFocused: { borderColor: C.accent, backgroundColor: C.surface },
  controlError: { borderColor: C.danger, backgroundColor: C.dangerSoft },
  dialButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingVertical: 6,
  },
  rowDialButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: C.fill,
  },
  dialFlag: { fontSize: 15 },
  prefix: { fontSize: 16, color: C.dark, fontWeight: "600" },
  rowPrefix: {
    fontSize: 15,
    fontWeight: "600",
    letterSpacing: -0.2,
    color: C.dark,
  },
  divider: {
    width: 1,
    height: 22,
    backgroundColor: C.border,
    marginHorizontal: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: C.dark,
    paddingVertical: 13,
    minWidth: 0,
    outlineWidth: 0,
  },
  clearSlot: {
    width: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  clearButton: { padding: 4 },
  pressed: { opacity: 0.6 },
  sheet: {
    backgroundColor: C.bg,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 12,
    maxHeight: "75%",
  },
  grabber: {
    alignSelf: "center",
    width: 36,
    height: 5,
    borderRadius: 3,
    backgroundColor: C.handle,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: -0.4,
    color: C.dark,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: C.surface,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 42,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: C.dark,
    paddingVertical: 8,
    outlineWidth: 0,
  },
  customRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: C.accentSoft,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  customText: {
    fontSize: 16,
    fontWeight: "600",
    color: C.accent,
  },
  list: { maxHeight: 340 },
  countryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 12,
  },
  countryRowActive: { backgroundColor: C.accentSoft },
  flag: { fontSize: 18 },
  countryName: { flex: 1, fontSize: 16, color: C.dark },
  countryDial: {
    fontSize: 15,
    fontWeight: "600",
    color: C.secondary,
    fontVariant: ["tabular-nums"],
  },
  countryDialActive: { color: C.accent },
  emptyList: {
    fontSize: 14,
    color: C.secondary,
    textAlign: "center",
    paddingVertical: 20,
  },
  });
