import { CATEGORY_MAX, PRODUCT_NAME_MAX } from "@/domain/limits";
import {
  GroupedField,
  GroupedRow,
  GroupedSection,
} from "@/components/grouped";
import { groupedStyles } from "@/components/groupedStyles";
import { Segmented } from "@/components/Segmented";
import { Btn, Chip, FieldError, Icon } from "@/components/ui";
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
import {
  useCreateProductMutation,
  useProductsQuery,
} from "@/queries/productQueries";
import { useNotify } from "@/state/ToastProvider";
import { C } from "@/theme";
import { sanitizeDecimalInput, sanitizeIntegerInput } from "@/utils/numbers";
import { useCallback, useMemo, useRef, useState } from "react";
import { Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

type TouchedFields = {
  name?: boolean;
  price?: boolean;
  stock?: boolean;
  image?: boolean;
};

const STOCK_MODES = ["single", "multi"] as const;
const STOCK_LABELS = { single: "Pieza única", multi: "Con stock" };

export function ProductForm({ onComplete }: { onComplete: () => void }) {
  const { data: products = [] } = useProductsQuery();
  const createProductMutation = useCreateProductMutation();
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
      createProductMutation.mutate({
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
  const detailError =
    visibleError("name") ?? visibleError("price") ?? visibleError("stock");
  const stockCount = Number(stock) || 0;

  return (
    <>
      <View style={s.photoBlock}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={image ? "Cambiar foto" : "Agregar foto"}
          disabled={picking}
          onPress={() => void choosePhoto("gallery")}
          style={({ pressed }) => [
            s.photo,
            !!imageError && s.photoError,
            pressed && s.pressed,
          ]}
        >
          {image ? (
            <Image
              source={{ uri: image }}
              accessibilityLabel="Foto seleccionada del producto"
              style={s.photoImage}
              resizeMode="cover"
            />
          ) : (
            <Icon
              name="camera-outline"
              size={34}
              color={imageError ? C.danger : C.accent}
            />
          )}
        </Pressable>
        <View style={s.photoLinks}>
          <Pressable
            accessibilityRole="button"
            disabled={picking}
            hitSlop={8}
            onPress={() => void choosePhoto("gallery")}
          >
            <Text style={s.link}>
              {picking ? "Preparando…" : image ? "Cambiar foto" : "Elegir foto"}
            </Text>
          </Pressable>
          <Text style={s.dot}>·</Text>
          <Pressable
            accessibilityRole="button"
            disabled={picking}
            hitSlop={8}
            onPress={() => void choosePhoto("camera")}
          >
            <Text style={s.link}>Tomar foto</Text>
          </Pressable>
        </View>
        <FieldError message={imageError} />
      </View>

      <View style={s.section}>
        <GroupedSection>
          <GroupedField label="Nombre">
            <TextInput
              accessibilityLabel="Nombre del producto"
              value={productName}
              onChangeText={setProductName}
              onBlur={() => markTouched("name")}
              maxLength={PRODUCT_NAME_MAX}
              placeholder="Sombrero de palma"
              placeholderTextColor={C.tertiary}
              style={groupedStyles.input}
            />
          </GroupedField>
          <GroupedField label="Precio">
            <TextInput
              accessibilityLabel="Precio de venta"
              value={price}
              onChangeText={(text) => setPrice(sanitizeDecimalInput(text))}
              onBlur={() => markTouched("price")}
              placeholder="$0.00"
              placeholderTextColor={C.tertiary}
              keyboardType="decimal-pad"
              style={groupedStyles.input}
            />
          </GroupedField>
          <GroupedField label="Categoría">
            <TextInput
              accessibilityLabel="Categoría"
              value={category}
              onChangeText={setCategory}
              maxLength={CATEGORY_MAX}
              placeholder="Otros"
              placeholderTextColor={C.tertiary}
              style={groupedStyles.input}
            />
          </GroupedField>
        </GroupedSection>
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

      <View style={s.section}>
        <GroupedSection
          header="Inventario"
          footer={
            multiStock
              ? "Al apartarlo se descuenta una pieza. En 0 ya no aparece al crear apartados."
              : "Al apartarse se marcará automáticamente como agotado."
          }
        >
          <GroupedRow
            label="Tipo"
            right={
              <Segmented
                compact
                options={STOCK_MODES}
                value={multiStock ? "multi" : "single"}
                labels={STOCK_LABELS}
                onChange={(mode) => setMultiStock(mode === "multi")}
              />
            }
          />
          {multiStock && (
            <GroupedRow
              label="Existencias"
              right={
                <View style={s.stepper}>
                  <Text style={s.stepValue}>{stockCount}</Text>
                  <View style={s.stepButtons}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Restar una unidad"
                      disabled={stockCount <= 1}
                      onPress={() => {
                        selectionFeedback();
                        setStock(sanitizeIntegerInput(String(Math.max(1, stockCount - 1))));
                        markTouched("stock");
                      }}
                      style={({ pressed }) => [
                        s.stepBtn,
                        pressed && s.pressed,
                        stockCount <= 1 && s.disabled,
                      ]}
                    >
                      <Icon name="remove" size={18} color={C.dark} />
                    </Pressable>
                    <View style={s.stepDivider} />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Sumar una unidad"
                      onPress={() => {
                        selectionFeedback();
                        setStock(String(stockCount + 1));
                        markTouched("stock");
                      }}
                      style={({ pressed }) => [s.stepBtn, pressed && s.pressed]}
                    >
                      <Icon name="add" size={18} color={C.dark} />
                    </Pressable>
                  </View>
                </View>
              }
            />
          )}
        </GroupedSection>
        <FieldError message={detailError} />
      </View>

      <Btn label="Guardar producto" disabled={picking} onPress={saveProduct} />
    </>
  );
}

const s = StyleSheet.create({
  section: { gap: 8 },
  photoBlock: { alignItems: "center", gap: 10 },
  photo: {
    width: 150,
    height: 150,
    borderRadius: 24,
    backgroundColor: C.surface,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  photoError: { borderWidth: 1.5, borderColor: C.danger },
  photoImage: { width: "100%", height: "100%" },
  photoLinks: { flexDirection: "row", alignItems: "center", gap: 8 },
  link: { fontSize: 15, fontWeight: "500", color: C.accent },
  dot: { fontSize: 15, color: C.tertiary },
  pressed: { opacity: 0.55 },
  disabled: { opacity: 0.35 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 4 },
  stepper: { flexDirection: "row", alignItems: "center", gap: 12 },
  stepValue: {
    fontSize: 17,
    letterSpacing: -0.4,
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
  stepButtons: {
    flexDirection: "row",
    alignItems: "center",
    height: 32,
    borderRadius: 8,
    backgroundColor: C.fill,
  },
  stepBtn: {
    width: 46,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  stepDivider: { width: 1, height: 18, backgroundColor: C.tertiary },
});
