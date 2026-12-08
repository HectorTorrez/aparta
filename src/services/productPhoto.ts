import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { Directory, File, Paths } from "expo-file-system";
import { Platform } from "react-native";

const MAX_IMAGE_DIMENSION = 960;
const JPEG_COMPRESS = 0.6;

async function optimizeProductPhoto(
  uri: string,
  width?: number,
  height?: number,
): Promise<string> {
  const context = ImageManipulator.manipulate(uri);
  if (width && height && Math.max(width, height) > MAX_IMAGE_DIMENSION) {
    context.resize(
      width >= height
        ? { width: MAX_IMAGE_DIMENSION }
        : { height: MAX_IMAGE_DIMENSION },
    );
  }
  const rendered = await context.renderAsync();
  try {
    const photo = await rendered.saveAsync({
      format: SaveFormat.JPEG,
      compress: JPEG_COMPRESS,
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

export async function pickProductPhotos(
  source: "camera" | "gallery",
  maxSelection = 1,
): Promise<string[]> {
  if (maxSelection <= 0) return [];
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
    quality: 0.7,
    exif: false,
    allowsMultipleSelection: source === "gallery" && maxSelection > 1,
    selectionLimit: source === "gallery" ? maxSelection : 1,
  };
  const result = await (source === "camera"
    ? ImagePicker.launchCameraAsync(options)
    : ImagePicker.launchImageLibraryAsync(options));
  if (result.canceled || !result.assets.length) return [];
  const selected = result.assets.slice(0, maxSelection);
  return Promise.all(
    selected.map((asset) =>
      optimizeProductPhoto(asset.uri, asset.width, asset.height),
    ),
  );
}

export async function pickProductPhoto(source: "camera" | "gallery") {
  const photos = await pickProductPhotos(source, 1);
  return photos[0] ?? null;
}

const SAFE_PRODUCT_ID = /^[A-Za-z0-9_-]+$/;

function assertSafeProductId(productId: string) {
  if (!SAFE_PRODUCT_ID.test(productId)) {
    throw new Error("Identificador de producto inválido.");
  }
}

export function persistProductPhoto(uri: string, productId: string) {
  if (Platform.OS === "web" || /^https?:\/\//.test(uri)) return uri;
  assertSafeProductId(productId);
  const directory = new Directory(Paths.document, "product-photos");
  directory.create({ idempotent: true, intermediates: true });
  const destination = new File(directory, `${productId}.jpg`);
  new File(uri).copy(destination);
  return destination.uri;
}

export function persistProductPhotos(
  uris: readonly string[],
  productId: string,
): string[] {
  if (Platform.OS === "web") return [...uris];
  assertSafeProductId(productId);
  const directory = new Directory(Paths.document, "product-photos");
  directory.create({ idempotent: true, intermediates: true });
  return uris.map((uri, index) => {
    if (/^https?:\/\//.test(uri)) return uri;
    const suffix = index === 0 ? "" : `-${index}`;
    const destination = new File(directory, `${productId}${suffix}.jpg`);
    new File(uri).copy(destination);
    return destination.uri;
  });
}

export function clearProductPhotos() {
  if (Platform.OS === "web") return;
  try {
    const directory = new Directory(Paths.document, "product-photos");
    if (directory.exists) {
      directory.delete();
    }
  } catch {}
}
