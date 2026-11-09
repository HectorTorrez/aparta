import { router } from "expo-router";
import { ScrollView, StyleSheet } from "react-native";
import { ClientsScreen } from "../../../src/screens/ClientsScreen";
export default function Clients() {
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      keyboardDismissMode="interactive"
      contentContainerStyle={s.content}
    >
      <ClientsScreen
        onSelect={(id) => router.push({ pathname: "/detail", params: { id } })}
      />
    </ScrollView>
  );
}
const s = StyleSheet.create({ content: { padding: 20, paddingBottom: 32 } });
