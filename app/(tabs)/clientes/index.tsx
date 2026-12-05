import { router } from "expo-router";
import { ClientsScreen } from "../../../src/screens/ClientsScreen";

const openClient = (key: string) =>
  router.push({ pathname: "/clientes/clienta", params: { key } });

export default function Clients() {
  return <ClientsScreen onSelect={openClient} />;
}
