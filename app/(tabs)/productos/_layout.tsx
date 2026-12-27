import { TabStack } from "../../../src/components/native/TabStack";
export default function Layout() {
  return (
    <TabStack
      title="Productos"
      createRoute="/product"
      createLabel="Agregar producto"
    />
  );
}
