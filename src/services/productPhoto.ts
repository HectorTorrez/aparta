import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { Directory, Paths } from "expo-file-system";

const MAX_IMAGE_DIMENSION = 960;
const MAX_LOGO_DIMENSION = 512;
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
    });
    return photo.uri;
  } finally {
    rendered.release();
    context.release();
  }
}

export async function pickLogo(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    quality: 1,
    exif: false,
  });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;
  const context = ImageManipulator.manipulate(asset.uri);
  if (Math.max(asset.width, asset.height) > MAX_LOGO_DIMENSION) {
    context.resize(
      asset.width >= asset.height
        ? { width: MAX_LOGO_DIMENSION }
        : { height: MAX_LOGO_DIMENSION },
    );
  }
  const rendered = await context.renderAsync();
  try {
    return (await rendered.saveAsync({ format: SaveFormat.PNG })).uri;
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
  if (source === "camera") {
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

export function clearProductPhotos() {
  try {
    const directory = new Directory(Paths.document, "product-photos");
    if (directory.exists) {
      directory.delete();
    }
  } catch {}
}
