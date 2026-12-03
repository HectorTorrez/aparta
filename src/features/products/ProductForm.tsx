import { Btn, Field, Icon } from "@/components/ui";
import { successFeedback } from "@/services/feedback";
import { persistProductPhoto, pickProductPhoto } from "@/services/productPhoto";
import { createProduct } from "@/domain/store";
import { validateProduct } from "@/domain/validation";
import { useStoreActions } from "@/state/StoreProvider";
import { useNotify } from "@/state/ToastProvider";
import { C, commonStyles } from "@/theme";
import { useRef, useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";

export function ProductForm({ onComplete }: { onComplete: () => void }) {
  const actions = useStoreActions();
  const notify = useNotify();
  const [productName, setProductName] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [image, setImage] = useState("");
  const [error, setError] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [picking, setPicking] = useState(false);
  const busy = useRef(false);
  const choosePhoto = async (source: "gallery" | "camera") => {
    if (busy.current) return;
    busy.current = true;
    setPicking(true);
    setPhotoError("");
    try {
      const photo = await pickProductPhoto(source);
      if (photo) setImage(photo);
    } catch (cause) {
      setPhotoError(
        cause instanceof Error
          ? cause.message
          : "No pudimos abrir la foto. Intenta de nuevo o elige otra de la galería.",
      );
    } finally {
      busy.current = false;
      setPicking(false);
    }
  };
  const saveProduct = () => {
    if (busy.current) return;
    const result = validateProduct({
      name: productName,
      price,
      category,
      image,
    });
    if (!result.ok) return setError(result.error);
    const product = createProduct(result.value, Date.now());
    try {
      actions.addProduct({
        ...product,
        image: persistProductPhoto(product.image, product.id),
      });
    } catch {
      return setError("No pudimos guardar la foto. Intenta de nuevo.");
    }
    successFeedback();
    onComplete();
    notify("Producto agregado. Ya puedes crear un apartado con él.");
  };
  return (
    <>
      <Text style={s.body}>
        Agrega una foto, el nombre y el precio para ofrecer este producto en tus
        apartados.
      </Text>
      <View style={s.photoSection}>
        <Text style={s.sectionHeading}>Foto del producto</Text>
        {image ? (
          <Image
            source={{ uri: image }}
            accessibilityLabel="Foto seleccionada del producto"
            style={s.preview}
            resizeMode="contain"
          />
        ) : (
          <View style={s.placeholder}>
            <Icon name="image-outline" size={36} color={C.secondary} />
            <Text style={s.body}>Así tus clientes reconocerán el producto</Text>
          </View>
        )}
        <Btn
          label={image ? "Cambiar desde galería" : "Elegir de galería"}
          icon="images-outline"
          secondary
          disabled={picking}
          onPress={() => void choosePhoto("gallery")}
        />
        <Btn
          label="Tomar foto"
          icon="camera-outline"
          secondary
          disabled={picking}
          onPress={() => void choosePhoto("camera")}
        />
        {picking && (
          <Text accessibilityLiveRegion="polite" style={s.body}>
            Abriendo o preparando la foto…
          </Text>
        )}
        <Text style={s.smallLabel}>
          En el celular puedes usar la cámara. Si no está disponible, elige una
          imagen de tu galería.
        </Text>
        {!!photoError && (
          <Text accessibilityRole="alert" style={s.error}>
            {photoError}
          </Text>
        )}
      </View>
      <Text style={s.sectionHeading}>Información del producto</Text>
      <Field
        label="Nombre del producto"
        value={productName}
        set={setProductName}
        placeholder="Ej. Tenis blancos"
      />
      <Field
        label="Precio de venta ($)"
        value={price}
        set={setPrice}
        placeholder="Ej. 35.00"
        numeric
      />
      <Field
        label="Categoría (opcional)"
        value={category}
        set={setCategory}
        placeholder="Ej. Ropa, tenis, postres"
      />
      {!!error && (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      )}
      <Btn
        label="Guardar producto"
        icon="checkmark"
        disabled={picking}
        onPress={saveProduct}
      />
    </>
  );
}
const s = StyleSheet.create({
  ...commonStyles,
  photoSection: { gap: 12 },
  preview: {
    width: "100%",
    height: 220,
    borderRadius: 12,
    backgroundColor: C.wash,
  },
  placeholder: {
    minHeight: 150,
    padding: 24,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: C.border,
    borderRadius: 12,
    backgroundColor: C.surface,
  },
});
