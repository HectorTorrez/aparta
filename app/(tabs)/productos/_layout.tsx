import { TabStack } from "../../../src/components/native/TabStack";
export default function Layout() {
  return (
    <TabStack
      title="Catálogo"
      createRoute="/product"
      createLabel="Agregar producto"
    />
  );
}
