import { Icon, PressableScale } from "@/components/ui";
import {
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const closeBlur = {
  backdropFilter: "blur(16px)",
} as unknown as ViewStyle;

export function ImageViewerModal({
  uri,
  onClose,
}: {
  uri: string | null;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const topInset =
    insets.top > 0 ? insets.top : Platform.OS === "ios" ? 52 : 16;

  if (uri === null) return null;

  return (
    <Modal
      visible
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
          <Image
            source={{ uri }}
            style={s.image}
            resizeMode="contain"
            accessibilityLabel="Imagen del producto en pantalla completa"
          />
        </Pressable>

        <View
          pointerEvents="box-none"
          style={[s.topBar, { paddingTop: topInset + 10 }]}
        >
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Cerrar"
            hitSlop={10}
            scale={0.92}
            onPress={onClose}
            style={[s.close, closeBlur]}
          >
            <Icon name="close" size={20} color="#fff" />
          </PressableScale>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "#0B0B0D",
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
  topBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingBottom: 20,
    alignItems: "flex-end",
  },
  close: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(25, 25, 28, 0.72)",
    alignItems: "center",
    justifyContent: "center",
  },
});
