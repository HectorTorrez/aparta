import { router } from "expo-router";
import { ClientsScreen } from "../../../src/screens/ClientsScreen";

const openDetail = (id: string) =>
  router.push({ pathname: "/detail", params: { id } });

export default function Clients() {
  return <ClientsScreen onSelect={openDetail} />;
}
