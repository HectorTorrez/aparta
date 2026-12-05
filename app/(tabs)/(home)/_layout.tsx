import { TabStack } from "../../../src/components/native/TabStack";
export default function Layout() {
  return (
    <TabStack title="Hoy" createRoute="/new" createLabel="Nuevo apartado" />
  );
}
