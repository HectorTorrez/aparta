import { THEME_LABELS, THEME_PREFERENCES } from "@domain/theme";
import { useState } from "react";
import { Segmented } from "@/components/ui";
import { readTheme, saveTheme } from "./theme";

export function ThemePicker() {
  const [preference, setPreference] = useState(readTheme);
  return (
    <Segmented
      label="Apariencia"
      options={THEME_PREFERENCES}
      labels={THEME_LABELS}
      value={preference}
      onChange={(next) => {
        saveTheme(next);
        setPreference(next);
      }}
    />
  );
}
