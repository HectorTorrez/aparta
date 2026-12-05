import { router } from "expo-router";
import { FormScreen } from "../src/components/native/FormScreen";
import { ProfileForm } from "../src/features/profile/ProfileForm";

const closeProfile = () => router.back();
const openHelp = () => router.push("/help");

export default function Profile() {
  return (
    <FormScreen>
      <ProfileForm onComplete={closeProfile} onHelp={openHelp} />
    </FormScreen>
  );
}
