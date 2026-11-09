import { useLocalSearchParams } from "expo-router";
import { Text } from "react-native";
import { parseSnapshot } from "../src/domain/clientSnapshot";
import { ClientView } from "../src/screens/ClientView";
export default function Client() {
  const { snapshot } = useLocalSearchParams<{ snapshot?: string }>();
  const value = parseSnapshot(
    `#apartado=${encodeURIComponent(snapshot || "")}`,
  );
  return value ? (
    <ClientView publicView={value} />
  ) : (
    <Text>No encontramos este apartado.</Text>
  );
}
