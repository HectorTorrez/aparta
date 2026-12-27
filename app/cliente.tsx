import { Stack, router, useLocalSearchParams } from "expo-router";
import { FormScreen } from "../src/components/native/FormScreen";
import { ClientForm } from "../src/features/clients/ClientForm";

export default function ClienteModal() {
  const { key } = useLocalSearchParams<{ key?: string }>();
  const isEditing = Boolean(key);

  const handleComplete = (nextKey: string) => {
    if (isEditing && nextKey !== key) {
      router.dismissTo({
        pathname: "/clientes/clienta",
        params: { key: nextKey },
      });
      return;
    }
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/clientes");
  };

  return (
    <>
      <Stack.Screen
        options={{ title: isEditing ? "Editar cliente" : "Agregar cliente" }}
      />
      <FormScreen>
        <ClientForm clientKey={key} onComplete={handleComplete} />
      </FormScreen>
    </>
  );
}
