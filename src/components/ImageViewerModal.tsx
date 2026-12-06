import { Icon } from "@/components/ui";
import { Image, Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export function ImageViewerModal({
  uri,
  onClose,
}: {
  uri: string | null;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={uri !== null}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={s.backdrop}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar imagen"
          onPress={onClose}
          style={s.stage}
        >
          {uri ? (
            <Image
              source={{ uri }}
              style={s.image}
              resizeMode="contain"
              accessibilityLabel="Imagen del producto en pantalla completa"
            />
          ) : null}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
          hitSlop={10}
          onPress={onClose}
          style={({ pressed }) => [
            s.close,
            { top: insets.top + 12 },
            pressed && s.closePressed,
          ]}
        >
          <Icon name="close" size={22} color="#fff" />
        </Pressable>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "#000",
  },
  stage: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  close: {
    position: "absolute",
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.22)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.32)",
    alignItems: "center",
    justifyContent: "center",
  },
  closePressed: {
    opacity: 0.7,
    transform: [{ scale: 0.95 }],
  },
});
