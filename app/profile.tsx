import { router } from "expo-router";
import { FormScreen } from "../src/components/native/FormScreen";
import { ProfileForm } from "../src/features/profile/ProfileForm";

const closeProfile = () =>
  router.canGoBack() ? router.back() : router.replace("/");
const openBrand = () => router.push("/brand");
const openHelp = () => router.push("/help");
const openPrivacyPolicy = () => router.push("/privacy-policy");
const exitToAuth = () => {
  if (router.canDismiss()) {
    router.dismissAll();
  }
  router.replace("/(auth)/welcome");
};

export default function Profile() {
  return (
    <FormScreen>
      <ProfileForm
        onComplete={closeProfile}
        onBrand={openBrand}
        onHelp={openHelp}
        onPrivacyPolicy={openPrivacyPolicy}
        onSignedOut={exitToAuth}
      />
    </FormScreen>
  );
}
