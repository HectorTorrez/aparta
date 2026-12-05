import { useLocalSearchParams } from "expo-router";
import { ClientProfileScreen } from "../../../src/screens/ClientProfileScreen";

export default function ClientProfile() {
  const { key } = useLocalSearchParams<{ key: string }>();
  return <ClientProfileScreen clientKey={key ?? ""} />;
}
