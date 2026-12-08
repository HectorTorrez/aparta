import {
  CATEGORY_MAX,
  PRODUCT_IMAGES_MAX,
  PRODUCT_NAME_MAX,
  STOCK_MAX,
} from "@/domain/limits";
import {
  GroupedField,
  GroupedRow,
  GroupedSection,
} from "@/components/grouped";
import { groupedStyles } from "@/components/groupedStyles";
import { Segmented } from "@/components/Segmented";
import { Btn, Chip, FieldError, Icon } from "@/components/ui";
import { normalizeProductImages, productCategories } from "@/domain/products";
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
  persistProductPhotos,
  pickProductPhotos,
} from "@/services/productPhoto";
import { apiUploadProductPhoto } from "@/services/storeApi";
import {
  EMPTY_PRODUCTS,
  useCreateProductMutation,
  useProductsQuery,
} from "@/queries/productQueries";
import { useStoreScope } from "@/queries/useStoreScope";
import { useNotify } from "@/state/ToastProvider";
import { C } from "@/theme";
import { count } from "@/utils/format";
import { sanitizeDecimalInput, sanitizeIntegerInput } from "@/utils/numbers";
import { useCallback, useMemo, useRef, useState } from "react";
import { Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

type TouchedFields = {
  name?: boolean;
  price?: boolean;
  category?: boolean;
  stock?: boolean;
  image?: boolean;
};

const STOCK_MODES = ["single", "multi"] as const;
const STOCK_LABELS = { single: "Pieza única", multi: "Con stock" };

export function ProductForm({ onComplete }: { onComplete: () => void }) {
  const { data: products = EMPTY_PRODUCTS } = useProductsQuery();
  const createProductMutation = useCreateProductMutation();
  const { isFixture, withFreshToken } = useStoreScope();
  const notify = useNotify();
  const [productName, setProductName] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [multiStock, setMultiStock] = useState(false);
  const [stock, setStock] = useState("2");
  const [images, setImages] = useState<string[]>([]);
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [touched, setTouched] = useState<TouchedFields>({});
  const [submitted, setSubmitted] = useState(false);
  const busy = useRef(false);

  const effectiveStock = multiStock ? stock : "1";
  const remainingSlots = PRODUCT_IMAGES_MAX - images.length;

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
        image: images[0] ?? "",
        images,
        stock: effectiveStock,
      }),
    [productName, price, category, images, effectiveStock],
  );

  const visibleError = (field: keyof TouchedFields) =>
    submitted || touched[field] ? fieldErrors[field] : undefined;

  const markTouched = useCallback((field: keyof TouchedFields) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  }, []);

  const choosePhoto = async (source: "gallery" | "camera") => {
    if (busy.current || remainingSlots <= 0) return;
    busy.current = true;
    setPicking(true);
    try {
      const picked = await pickProductPhotos(
        source,
        source === "gallery" ? remainingSlots : 1,
      );
      if (picked.length > 0) {
        setImages((prev) => normalizeProductImages([...prev, ...picked]));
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

  const removePhoto = (index: number) => {
    selectionFeedback();
    setImages((prev) => prev.filter((_, idx) => idx !== index));
    markTouched("image");
  };

  const saveProduct = async () => {
    if (busy.current || saving || createProductMutation.isPending) return;
    setSubmitted(true);
    const input = {
      name: productName,
      price,
      category,
      image: images[0] ?? "",
      images,
      stock: effectiveStock,
    };
    const errors = validateProductFields(input);
    if (hasFieldErrors(errors)) return;
    const result = validateProduct(input);
    if (!result.ok) {
      errorFeedback();
      return notify(result.error, "error");
    }
    const product = createProduct(result.value, Date.now());
    const sourceImages = product.images ?? [product.image];
    setSaving(true);
    try {
      const savedImages = isFixture
        ? persistProductPhotos(sourceImages, product.id)
        : await Promise.all(
            sourceImages.map((uri) =>
              withFreshToken((token) => apiUploadProductPhoto(token, uri)),
            ),
          );
      createProductMutation.mutate({
        ...product,
        image: savedImages[0],
        images: savedImages,
      });
    } catch (cause) {
      errorFeedback();
      setSaving(false);
      return notify(
        cause instanceof Error
          ? cause.message
          : "No pudimos subir las fotos. Intenta de nuevo.",
        "error",
      );
    }
    setSaving(false);
    successFeedback();
    onComplete();
    notify("Producto agregado al catálogo.");
  };

  const imageError = visibleError("image");
  const detailError =
    visibleError("name") ?? visibleError("price") ?? visibleError("category");
  const stockError = visibleError("stock");
  const stockCount = Number(stock) || 0;

  return (
    <>
      <View style={s.photoBlock}>
        {images.length === 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Agregar fotos"
            disabled={picking}
            onPress={() => void choosePhoto("gallery")}
            style={({ pressed }) => [
              s.photo,
              !!imageError && s.photoError,
              pressed && s.pressed,
            ]}
          >
            <Icon
              name="camera-outline"
              size={34}
              color={imageError ? C.danger : C.accent}
            />
          </Pressable>
        ) : (
          <View style={s.photoRow}>
            {images.map((uri, index) => (
              <View key={`${uri}-${index}`} style={s.thumbWrap}>
                <Image
                  source={{ uri }}
                  accessibilityLabel={`Foto ${index + 1} del producto`}
                  style={s.thumbImage}
                  resizeMode="cover"
                />
                {index === 0 ? (
                  <View style={s.primaryBadge}>
                    <Text style={s.primaryBadgeText}>Principal</Text>
                  </View>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Quitar foto ${index + 1}`}
                  hitSlop={8}
                  onPress={() => removePhoto(index)}
                  style={({ pressed }) => [
                    s.removeBtn,
                    pressed && s.pressed,
                  ]}
                >
                  <Icon name="close" size={14} color="#fff" />
                </Pressable>
              </View>
            ))}
            {remainingSlots > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Agregar otra foto"
                disabled={picking}
                onPress={() => void choosePhoto("gallery")}
                style={({ pressed }) => [
                  s.addThumb,
                  pressed && s.pressed,
                ]}
              >
                <Icon name="add" size={26} color={C.accent} />
              </Pressable>
            ) : null}
          </View>
        )}
        <View style={s.photoLinks}>
          <Pressable
            accessibilityRole="button"
            disabled={picking || remainingSlots <= 0}
            hitSlop={8}
            onPress={() => void choosePhoto("gallery")}
          >
            <Text style={[s.link, remainingSlots <= 0 && s.disabled]}>
              {picking
                ? "Optimizando…"
                : images.length > 0
                  ? "Agregar fotos"
                  : "Elegir fotos"}
            </Text>
          </Pressable>
          <Text style={s.dot}>·</Text>
          <Pressable
            accessibilityRole="button"
            disabled={picking || remainingSlots <= 0}
            hitSlop={8}
            onPress={() => void choosePhoto("camera")}
          >
            <Text style={[s.link, remainingSlots <= 0 && s.disabled]}>
              Tomar foto
            </Text>
          </Pressable>
        </View>
        <Text style={s.photoHint}>
          {images.length}/{PRODUCT_IMAGES_MAX} fotos · se optimizan automáticamente
        </Text>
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
        <FieldError message={detailError} />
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
                  <Text style={s.stepValue}>{count(stockCount)}</Text>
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
                      disabled={stockCount >= STOCK_MAX}
                      onPress={() => {
                        selectionFeedback();
                        setStock(String(Math.min(STOCK_MAX, stockCount + 1)));
                        markTouched("stock");
                      }}
                      style={({ pressed }) => [
                        s.stepBtn,
                        pressed && s.pressed,
                        stockCount >= STOCK_MAX && s.disabled,
                      ]}
                    >
                      <Icon name="add" size={18} color={C.dark} />
                    </Pressable>
                  </View>
                </View>
              }
            />
          )}
        </GroupedSection>
        <FieldError message={stockError} />
      </View>

      <Btn
        label={saving ? "Subiendo fotos…" : "Guardar producto"}
        disabled={picking || saving || createProductMutation.isPending}
        onPress={() => void saveProduct()}
      />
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
  photoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  thumbWrap: {
    width: 102,
    height: 102,
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: C.surface,
  },
  thumbImage: { width: "100%", height: "100%" },
  primaryBadge: {
    position: "absolute",
    left: 6,
    bottom: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: "rgba(0,0,0,0.58)",
  },
  primaryBadgeText: { fontSize: 10, fontWeight: "600", color: "#fff" },
  removeBtn: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  addThumb: {
    width: 102,
    height: 102,
    borderRadius: 18,
    backgroundColor: C.surface,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: C.border,
    alignItems: "center",
    justifyContent: "center",
  },
  photoLinks: { flexDirection: "row", alignItems: "center", gap: 8 },
  photoHint: { fontSize: 12, color: C.secondary },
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
