import { TabStack } from "../../../src/components/native/TabStack";
import { useThemeColors } from "../../../src/state/ThemeProvider";

export default function Layout() {
  const colors = useThemeColors();
  return (
    <TabStack
      title="Reportes"
      createRoute="/new"
      createLabel="Crear apartado"
      background={colors.bg}
    />
  );
}
