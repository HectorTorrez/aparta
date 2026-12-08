import { router } from "expo-router";
import { FormScreen } from "../src/components/native/FormScreen";
import { ProfileForm } from "../src/features/profile/ProfileForm";

const closeProfile = () => router.back();
const openHelp = () => router.push("/help");
const openPrivacyPolicy = () => router.push("/privacy-policy");

export default function Profile() {
  return (
    <FormScreen>
      <ProfileForm
        onComplete={closeProfile}
        onHelp={openHelp}
        onPrivacyPolicy={openPrivacyPolicy}
      />
    </FormScreen>
  );
}
