import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Appearance, useColorScheme } from "react-native";
import {
  resolveColorScheme,
  type ColorScheme,
  type ThemePreference,
} from "../domain/theme";
import {
  loadThemePreference,
  saveThemePreference,
} from "../services/themeStorage";
import {
  createCommonStyles,
  DARK_COLORS,
  LIGHT_COLORS,
  type ThemeColors,
} from "../theme";

type CommonStyles = ReturnType<typeof createCommonStyles>;

const ThemeColorsContext = createContext<ThemeColors>(LIGHT_COLORS);
const ColorSchemeContext = createContext<ColorScheme>("light");
const ThemePreferenceContext = createContext<ThemePreference>("system");
const SetThemePreferenceContext = createContext<
  (preference: ThemePreference) => void
>(() => {});
const CommonStylesContext = createContext<CommonStyles>(
  createCommonStyles(LIGHT_COLORS),
);

function syncPlatformAppearance(preference: ThemePreference) {
  if (typeof Appearance.setColorScheme === "function") {
    Appearance.setColorScheme(
      preference === "system" ? "unspecified" : preference,
    );
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>("system");

  useEffect(() => {
    let active = true;
    void loadThemePreference().then((stored) => {
      if (active) setPreferenceState(stored);
    });
    return () => {
      active = false;
    };
  }, []);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    void saveThemePreference(next);
  }, []);

  const scheme = resolveColorScheme(preference, systemScheme);
  const colors = scheme === "dark" ? DARK_COLORS : LIGHT_COLORS;
  const common = useMemo(() => createCommonStyles(colors), [colors]);

  useEffect(() => {
    syncPlatformAppearance(preference);
  }, [preference]);

  return (
    <ThemePreferenceContext.Provider value={preference}>
      <SetThemePreferenceContext.Provider value={setPreference}>
        <ColorSchemeContext.Provider value={scheme}>
          <ThemeColorsContext.Provider value={colors}>
            <CommonStylesContext.Provider value={common}>
              {children}
            </CommonStylesContext.Provider>
          </ThemeColorsContext.Provider>
        </ColorSchemeContext.Provider>
      </SetThemePreferenceContext.Provider>
    </ThemePreferenceContext.Provider>
  );
}

export const useThemeColors = () => useContext(ThemeColorsContext);
export const useColorSchemeMode = () => useContext(ColorSchemeContext);
export const useIsDark = () => useContext(ColorSchemeContext) === "dark";
export const useThemePreference = () => useContext(ThemePreferenceContext);
export const useSetThemePreference = () =>
  useContext(SetThemePreferenceContext);
export const useCommonStyles = () => useContext(CommonStylesContext);

type StyleFactory<T> = (colors: ThemeColors, isDark: boolean) => T;

const styleCache = new WeakMap<
  StyleFactory<unknown>,
  Partial<Record<ColorScheme, unknown>>
>();

function cachedStyles<T>(
  factory: StyleFactory<T>,
  colors: ThemeColors,
  scheme: ColorScheme,
): T {
  const entry = styleCache.get(factory) ?? {};
  if (!(scheme in entry)) {
    entry[scheme] = factory(colors, scheme === "dark");
    styleCache.set(factory, entry);
  }
  return entry[scheme] as T;
}

export function useThemedStyles<T>(factory: StyleFactory<T>): T {
  const colors = useThemeColors();
  const scheme = useColorSchemeMode();
  return cachedStyles(factory, colors, scheme);
}
