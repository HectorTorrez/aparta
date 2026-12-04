import { CATEGORY_MAX, PRODUCT_NAME_MAX } from "@/domain/limits";
import { Btn, Chip, Field, FieldError, Icon } from "@/components/ui";
import { productCategories } from "@/domain/products";
import { createProduct } from "@/domain/store";
import {
  hasFieldErrors,
  validateProduct,
  validateProductFields,
} from "@/domain/validation";
import {
  errorFeedback,
  selectionFeedback,
  successFeedback,
} from "@/services/feedback";
import {
  persistProductPhoto,
  pickProductPhoto,
} from "@/services/productPhoto";
import { useStore, useStoreActions } from "@/state/StoreProvider";
import { useNotify } from "@/state/ToastProvider";
import { C, commonStyles } from "@/theme";
import { sanitizeIntegerInput } from "@/utils/numbers";
import { useCallback, useMemo, useRef, useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";

type TouchedFields = {
  name?: boolean;
  price?: boolean;
  stock?: boolean;
  image?: boolean;
};

const QUICK_STOCK = ["2", "5", "10", "20"];

export function ProductForm({ onComplete }: { onComplete: () => void }) {
  const { products } = useStore();
  const actions = useStoreActions();
  const notify = useNotify();
  const [productName, setProductName] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [multiStock, setMultiStock] = useState(false);
  const [stock, setStock] = useState("2");
  const [image, setImage] = useState("");
  const [picking, setPicking] = useState(false);
  const [touched, setTouched] = useState<TouchedFields>({});
  const [submitted, setSubmitted] = useState(false);
  const busy = useRef(false);

  const effectiveStock = multiStock ? stock : "1";

  const existingCategories = useMemo(
    () => productCategories(products).slice(0, 6),
    [products],
  );

  const fieldErrors = useMemo(
    () =>
      validateProductFields({
        name: productName,
        price,
        category,
        image,
        stock: effectiveStock,
      }),
    [productName, price, category, image, effectiveStock],
  );

  const visibleError = (field: keyof TouchedFields) =>
    submitted || touched[field] ? fieldErrors[field] : undefined;

  const markTouched = useCallback((field: keyof TouchedFields) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  }, []);

  const choosePhoto = async (source: "gallery" | "camera") => {
    if (busy.current) return;
    busy.current = true;
    setPicking(true);
    try {
      const photo = await pickProductPhoto(source);
      if (photo) {
        setImage(photo);
        markTouched("image");
      }
    } catch (cause) {
      errorFeedback();
      notify(
        cause instanceof Error
          ? cause.message
          : "No pudimos abrir la foto. Intenta de nuevo o elige otra de la galería.",
        "error",
      );
    } finally {
      busy.current = false;
      setPicking(false);
    }
  };

  const saveProduct = () => {
    if (busy.current) return;
    setSubmitted(true);
    const errors = validateProductFields({
      name: productName,
      price,
      category,
      image,
      stock: effectiveStock,
    });
    if (hasFieldErrors(errors)) return;
    const result = validateProduct({
      name: productName,
      price,
      category,
      image,
      stock: effectiveStock,
    });
    if (!result.ok) {
      errorFeedback();
      return notify(result.error, "error");
    }
    const product = createProduct(result.value, Date.now());
    try {
      actions.addProduct({
        ...product,
        image: persistProductPhoto(product.image, product.id),
      });
    } catch {
      errorFeedback();
      return notify("No pudimos guardar la foto. Intenta de nuevo.", "error");
    }
    successFeedback();
    onComplete();
    notify("Producto agregado al catálogo.");
  };

  const imageError = visibleError("image");

  return (
    <>
      <View style={s.card}>
        <View style={s.cardHead}>
          <Text style={s.sectionHeading}>Foto del producto</Text>
          <Text style={s.smallLabel}>
            Así tus clientes reconocerán el producto en sus apartados.
          </Text>
        </View>
        {image ? (
          <Image
            source={{ uri: image }}
            accessibilityLabel="Foto seleccionada del producto"
            style={s.preview}
            resizeMode="cover"
          />
        ) : (
          <View style={[s.placeholder, !!imageError && s.placeholderError]}>
            <View style={s.placeholderIcon}>
              <Icon
                name="image-outline"
                size={28}
                color={imageError ? C.danger : C.secondary}
              />
            </View>
            <Text style={s.placeholderTitle}>Agrega una foto</Text>
            <Text style={s.smallLabel}>
              Elige de tu galería o tómala con la cámara
            </Text>
          </View>
        )}
        <View style={s.photoButtons}>
          <View style={s.flex}>
            <Btn
              label={picking ? "Preparando…" : image ? "Cambiar" : "Galería"}
              icon="images-outline"
              secondary
              small
              disabled={picking}
              onPress={() => void choosePhoto("gallery")}
            />
          </View>
          <View style={s.flex}>
            <Btn
              label="Cámara"
              icon="camera-outline"
              secondary
              small
              disabled={picking}
              onPress={() => void choosePhoto("camera")}
            />
          </View>
        </View>
        <FieldError message={imageError} />
      </View>

      <View style={s.card}>
        <Text style={s.sectionHeading}>Detalles del producto</Text>
        <Field
          label="Nombre del producto"
          maxLength={PRODUCT_NAME_MAX}
          value={productName}
          set={setProductName}
          placeholder="Ej. Tenis blancos"
          error={visibleError("name")}
          onBlur={() => markTouched("name")}
        />
        <Field
          label="Precio de venta"
          value={price}
          set={setPrice}
          placeholder="35.00"
          prefix="$"
          numeric
          error={visibleError("price")}
          onBlur={() => markTouched("price")}
        />
        <View style={s.stockGroup}>
          <Text style={s.fieldLabel}>Disponibilidad</Text>
          <View style={s.chips}>
            <Chip
              label="Pieza única (1)"
              selected={!multiStock}
              onPress={() => {
                selectionFeedback();
                setMultiStock(false);
              }}
            />
            <Chip
              label="Varios en stock"
              selected={multiStock}
              onPress={() => {
                selectionFeedback();
                setMultiStock(true);
              }}
            />
          </View>
          {multiStock ? (
            <>
              <Field
                label="Cantidad disponible"
                value={stock}
                set={(val) => setStock(sanitizeIntegerInput(val))}
                placeholder="Ej. 5"
                error={visibleError("stock")}
                onBlur={() => markTouched("stock")}
              />
              <View style={s.chips}>
                {QUICK_STOCK.map((qty) => (
                  <Chip
                    key={qty}
                    label={`${qty} uds.`}
                    selected={stock === qty}
                    onPress={() => {
                      selectionFeedback();
                      setStock(qty);
                      markTouched("stock");
                    }}
                  />
                ))}
              </View>
            </>
          ) : (
            <Text style={s.smallLabel}>
              Al apartarse se marcará automáticamente como agotado.
            </Text>
          )}
        </View>
        <Field
          label="Categoría"
          maxLength={CATEGORY_MAX}
          value={category}
          set={setCategory}
          placeholder="Ej. Calzado, Ropa, Accesorios"
          optional
          helper="Si la dejas vacía se guardará en «Otros»."
        />
        {existingCategories.length > 0 && (
          <View style={s.chips}>
            {existingCategories.map((cat) => (
              <Chip
                key={cat}
                label={cat}
                selected={category.trim().toLowerCase() === cat.toLowerCase()}
                onPress={() => {
                  selectionFeedback();
                  setCategory(cat);
                }}
              />
            ))}
          </View>
        )}
      </View>

      <Btn
        label="Guardar producto"
        icon="checkmark-circle-outline"
        tone="accent"
        disabled={picking}
        onPress={saveProduct}
      />
    </>
  );
}

const s = StyleSheet.create({
  ...commonStyles,
  flex: { flex: 1 },
  card: {
    backgroundColor: C.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 18,
    gap: 14,
  },
  cardHead: { gap: 4 },
  preview: {
    width: "100%",
    height: 200,
    borderRadius: 14,
    backgroundColor: C.wash,
  },
  placeholder: {
    height: 200,
    padding: 20,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: C.border,
    borderRadius: 14,
    backgroundColor: C.bg,
  },
  placeholderError: {
    borderColor: C.danger,
    backgroundColor: C.dangerSoft,
  },
  placeholderIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: C.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  placeholderTitle: { fontSize: 15, fontWeight: "600", color: C.dark },
  photoButtons: { flexDirection: "row", gap: 10 },
  stockGroup: { gap: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
