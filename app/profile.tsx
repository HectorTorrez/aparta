import { router } from "expo-router";
import { FormScreen } from "../src/components/native/FormScreen";
import { Btn } from "../src/components/ui";
import { ProfileForm } from "../src/features/profile/ProfileForm";
export default function Profile() {
  return (
    <FormScreen>
      <ProfileForm onComplete={() => router.back()} />
      <Btn
        label="Ayuda"
        secondary
        icon="help-circle-outline"
        onPress={() => router.push("/help")}
      />
    </FormScreen>
  );
}
