import { useState } from "react";
import { Platform } from "react-native";
import { parseSnapshot } from "../../../src/domain/clientSnapshot";
import { ClientView } from "../../../src/screens/ClientView";
import { SummaryScreen } from "../../../src/screens/SummaryScreen";
export default function Home() {
  const [snapshot] = useState(() =>
    Platform.OS === "web" ? parseSnapshot(window.location.hash) : null,
  );
  return snapshot ? <ClientView publicView={snapshot} /> : <SummaryScreen />;
}
