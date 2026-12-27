import { THEME_LABELS, THEME_PREFERENCES } from "@domain/theme";
import { Segmented } from "@/components/Segmented";
import { saveTheme, useThemePreference } from "./theme";

export function ThemePicker() {
  return (
    <Segmented
      label="Apariencia"
      options={THEME_PREFERENCES}
      labels={THEME_LABELS}
      value={useThemePreference()}
      onChange={saveTheme}
    />
  );
}
