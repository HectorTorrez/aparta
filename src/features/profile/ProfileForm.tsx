import { Btn, Field } from "@/components/ui";
import { successFeedback } from "@/services/feedback";
import { validateProfile } from "@/domain/validation";
import { useStore, useStoreActions } from "@/state/StoreProvider";
import { useNotify } from "@/state/ToastProvider";
import { commonStyles } from "@/theme";
import { useState } from "react";
import { StyleSheet, Text } from "react-native";

export function ProfileForm({ onComplete }: { onComplete: () => void }) {
  const store = useStore();
  const actions = useStoreActions();
  const notify = useNotify();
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
          const result = validateProfile({ owner, name: storeName });
          if (!result.ok) return setError(result.error);
          actions.updateProfile(result.value);
          successFeedback();
          onComplete();
          notify("Tu cuenta se actualizó.");
        }}
      />
      {!!error && <Text style={s.error}>{error}</Text>}
    </>
  );
}
const s = StyleSheet.create({ ...commonStyles });
