import { TabStack } from "../../../src/components/native/TabStack";
export default function Layout() {
  return (
    <TabStack
      title="Apartados"
      createRoute="/new"
      createLabel="Crear apartado"
    />
  );
}
