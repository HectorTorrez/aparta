import { TabStack } from "../../../src/components/native/TabStack";
export default function Layout() {
  return (
    <TabStack title="Resumen" createRoute="/new" createLabel="Crear apartado" />
  );
}
