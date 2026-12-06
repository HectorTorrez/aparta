import { TabStack } from "../../../src/components/native/TabStack";
import { C } from "../../../src/theme";

export default function Layout() {
  return (
    <TabStack
      title="Reportes"
      createRoute="/new"
      createLabel="Nuevo apartado"
      background={C.bg}
    />
  );
}
