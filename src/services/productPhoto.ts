import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { Directory, File, Paths } from "expo-file-system";
import { Platform } from "react-native";

export async function pickProductPhoto(source: "camera" | "gallery") {
  if (source === "camera" && Platform.OS !== "web") {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted)
      throw new Error(
        "Permite el acceso a la cámara en los ajustes de tu dispositivo o elige una foto de la galería.",
      );
  }
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ["images"],
    cameraType: ImagePicker.CameraType.back,
    quality: 0.8,
  };
  const result = await (source === "camera"
    ? ImagePicker.launchCameraAsync(options)
    : ImagePicker.launchImageLibraryAsync(options));
  if (result.canceled) return null;
  const asset = result.assets[0];
  const context = ImageManipulator.manipulate(asset.uri);
  if (Math.max(asset.width, asset.height) > 960)
    context.resize(
      asset.width >= asset.height ? { width: 960 } : { height: 960 },
    );
  const rendered = await context.renderAsync();
  try {
    const photo = await rendered.saveAsync({
      format: SaveFormat.JPEG,
      compress: 0.65,
      base64: Platform.OS === "web",
    });
    if (Platform.OS === "web") {
      if (!photo.base64)
        throw new Error("No pudimos leer la foto. Intenta con otra imagen.");
      return `data:image/jpeg;base64,${photo.base64}`;
    }
    return photo.uri;
  } finally {
    rendered.release();
    context.release();
  }
}

export function persistProductPhoto(uri: string, productId: string) {
  if (Platform.OS === "web") return uri;
  const directory = new Directory(Paths.document, "product-photos");
  directory.create({ idempotent: true, intermediates: true });
  const destination = new File(directory, `${productId}.jpg`);
  new File(uri).copy(destination);
  return destination.uri;
}
