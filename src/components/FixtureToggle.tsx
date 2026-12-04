import { Pressable, StyleSheet, Text, View } from "react-native";
import { FIXTURES, type FixtureName } from "../domain/fixtures";
import {
  fixtureToggleEnabled,
  setFixture,
  useFixture,
} from "../state/fixtureMode";

const LABELS: Record<FixtureName, string> = {
  real: "Real",
  demo: "Demo",
  worst: "Peor caso",
  empty: "Vacío",
  one: "Uno",
  huge: "1.000",
};

function FixtureSegments() {
  const active = useFixture();
  return (
    <View pointerEvents="box-none" style={s.dock}>
      <View style={s.track} accessibilityRole="tablist">
        {FIXTURES.map((name) => {
          const selected = name === active;
          return (
            <Pressable
              key={name}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => setFixture(name)}
              style={[s.segment, selected && s.segmentActive]}
            >
              <Text style={[s.label, selected && s.labelActive]}>
                {LABELS[name]}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function FixtureToggle() {
  return fixtureToggleEnabled ? <FixtureSegments /> : null;
}

const s = StyleSheet.create({
  dock: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 84,
    alignItems: "center",
    paddingHorizontal: 8,
  },
  track: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    padding: 3,
    borderRadius: 10,
    backgroundColor: "#E4E4E7",
    boxShadow: "0 1px 4px rgba(0,0,0,0.18)",
  },
  segment: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 7 },
  segmentActive: { backgroundColor: "#FFFFFF" },
  label: {
    fontFamily: "system-ui, -apple-system, sans-serif",
    fontSize: 12,
    color: "#52525B",
  },
  labelActive: { color: "#18181B", fontWeight: "600" },
});
