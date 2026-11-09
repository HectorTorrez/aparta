import { Btn, Field } from "@/components/ui";
import { successFeedback } from "@/services/feedback";
import { useStore } from "@/state/StoreProvider";
import { commonStyles } from "@/theme";
import { useState } from "react";
import { StyleSheet, Text } from "react-native";

export function ProductForm({ onComplete }: { onComplete: () => void }) {
  const { setStore, setToast } = useStore();
  const [productName, setProductName] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("Ropa");
  const [image, setImage] = useState("");
  const [error, setError] = useState("");
  return (
    <>
      <Text style={s.body}>
        Dale un lugar a eso que vendes con tanto cariño.
      </Text>
      <Field
        label="Nombre del producto"
        value={productName}
        set={setProductName}
        placeholder="Ej. Tenis blancos"
      />
      <Field
        label="Precio ($)"
        value={price}
        set={setPrice}
        placeholder="0.00"
        numeric
      />
      <Field
        label="Categoría"
        value={category}
        set={setCategory}
        placeholder="Ropa, tenis, postres..."
      />
      <Field
        label="Enlace de la foto (https://)"
        value={image}
        set={setImage}
        placeholder="https://..."
      />
      {error && <Text style={s.error}>{error}</Text>}
      <Btn
        label="Guardar producto"
        icon="add"
        onPress={() => {
          if (
            !productName.trim() ||
            !Number.isFinite(Number(price)) ||
            Number(price) <= 0 ||
            !/^https:\/\/.+/.test(image)
          )
            return setError(
              "Agrega nombre, un precio mayor a cero y una URL de foto con https://.",
            );
          setStore((prev) => ({
            ...prev,
            products: [
              ...prev.products,
              {
                id: `p${Date.now()}`,
                name: productName.trim(),
                price: Number(price),
                image: image.trim(),
                category: category.trim() || "Otros",
                stock: 0,
              },
            ],
          }));
          successFeedback();
          onComplete();
          setToast("Producto agregado a tu catálogo.");
        }}
      />
    </>
  );
}
const s = StyleSheet.create({ ...commonStyles });
