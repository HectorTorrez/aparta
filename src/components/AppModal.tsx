import { Icon } from "@/components/ui";
import { C, commonStyles } from "@/theme";
import React from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

export function AppModal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const { width } = useWindowDimensions();
  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose}>
      <View style={s.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Cerrar ventana"
        />
        <View
          style={[
            s.modal,
            { maxHeight: "90%", width: Math.min(width - 32, 520) },
          ]}
          accessibilityViewIsModal
        >
          <View style={s.modalHeader}>
            <Text style={s.modalTitle}>{title}</Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Cerrar"
              hitSlop={12}
              style={s.iconButton}
            >
              <Icon name="close" size={23} />
            </Pressable>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={s.modalContent}
          >
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
const s = StyleSheet.create({
  ...commonStyles,
  overlay: {
    flex: 1,
    backgroundColor: "#25203266",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 24,
  },
  modal: {
    borderRadius: 18,
    backgroundColor: "#fff",
    overflow: "hidden",
    boxShadow: "0px 10px 30px rgba(41,34,56,0.15)",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 25,
    paddingTop: 23,
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderColor: C.border,
  },
  modalTitle: {
    fontSize: 19,
    color: "#50445f",
    fontWeight: "600",
    letterSpacing: -0.5,
  },
  modalContent: { padding: 25, gap: 20 },
});
