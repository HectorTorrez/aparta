import { Btn, Field } from "@/components/ui";
import { successFeedback } from "@/services/feedback";
import { useStore } from "@/state/StoreProvider";
import { commonStyles } from "@/theme";
import { useState } from "react";
import { StyleSheet, Text } from "react-native";

export function ProfileForm({ onComplete }: { onComplete: () => void }) {
  const { store, setStore, setToast } = useStore();
  const [owner, setOwner] = useState(store.owner);
  const [storeName, setStoreName] = useState(store.name);
  const [error, setError] = useState("");
  return (
    <>
      <Field label="Tu nombre" value={owner} set={setOwner} />
      <Field
        label="Nombre de tu negocio"
        value={storeName}
        set={setStoreName}
      />
      <Text style={s.body}>
        Esta cuenta es local. Tus productos y apartados se guardan en este
        dispositivo.
      </Text>
      <Btn
        label="Guardar cambios"
        onPress={() => {
          if (!owner.trim() || !storeName.trim())
            return setError("Completa ambos nombres.");
          setStore((prev) => ({
            ...prev,
            name: storeName.trim(),
            owner: owner.trim(),
          }));
          successFeedback();
          onComplete();
          setToast("Tu cuenta se actualizó.");
        }}
      />
      {error && <Text style={s.error}>{error}</Text>}
    </>
  );
}
const s = StyleSheet.create({ ...commonStyles });
