import AsyncStorage from "@react-native-async-storage/async-storage";
import { parseThemePreference, type ThemePreference } from "../domain/theme";

const THEME_STORAGE_KEY = "aparta-theme-v1";

export async function loadThemePreference(): Promise<ThemePreference> {
  try {
    const raw = await AsyncStorage.getItem(THEME_STORAGE_KEY);
    return parseThemePreference(raw);
  } catch {
    return "system";
  }
}

export async function saveThemePreference(
  preference: ThemePreference,
): Promise<void> {
  try {
    await AsyncStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {}
}
