import {
  GroupedField,
  GroupedRow,
  GroupedSection,
  groupedStyles,
} from "@/components/grouped";
import { PERSON_NAME_MAX } from "@/domain/limits";
import { DateField } from "@/components/inputs/DateField";
import {
  Btn,
  Chip,
  FieldError,
  Icon,
  ProductImage,
} from "@/components/ui";
import { filterClients, summarizeClients } from "@/domain/clients";
import { availableProducts } from "@/domain/products";
import { createReservation } from "@/domain/store";
import {
  hasFieldErrors,
  validateReservation,
  validateReservationFields,
} from "@/domain/validation";
import { ProductPicker } from "@/features/products/ProductPicker";
import { selectionFeedback, successFeedback } from "@/services/feedback";
import {
  useProductIndex,
  useStore,
  useStoreActions,
} from "@/state/StoreProvider";
import { useNotify } from "@/state/ToastProvider";
import { C } from "@/theme";
import { today } from "@/utils/dates";
import { money } from "@/utils/format";
import {
  formatAmountInput,
  parseAmount,
  roundCents,
  sanitizeDecimalInput,
} from "@/utils/numbers";
import { formatSalvadorPhone, salvadorLocalDigits } from "@/utils/phone";
import { router } from "expo-router";
import { useCallback, useDeferredValue, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

const openProductForm = () => router.push("/product");

type TouchedFields = {
  client?: boolean;
  phone?: boolean;
  productId?: boolean;
  deposit?: boolean;
  due?: boolean;
};

export function NewReservationForm({
  initialProductId,
  initialClient = "",
  initialPhone = "",
  onComplete,
}: {
  initialProductId?: string;
  initialClient?: string;
  initialPhone?: string;
  onComplete: () => void;
}) {
  const { products, reservations } = useStore();
  const productIndex = useProductIndex();
  const actions = useStoreActions();
  const notify = useNotify();
  const available = useMemo(() => availableProducts(products), [products]);
  const initialSelection = useMemo(() => {
    if (initialProductId) {
      const requested = productIndex.get(initialProductId);
      if (requested && requested.stock > 0) return requested.id;
    }
    return available[0]?.id || "";
  }, [initialProductId, productIndex, available]);
  const [client, setClient] = useState(initialClient);
  const [phone, setPhone] = useState(salvadorLocalDigits(initialPhone));
  const [productId, setProductId] = useState(initialSelection);
  const [amount, setAmount] = useState("");
  const [due, setDue] = useState("");
  const [touched, setTouched] = useState<TouchedFields>({});
  const [submitted, setSubmitted] = useState(false);
  const [pickingProduct, setPickingProduct] = useState(false);

  const day = today();
  const deferredClient = useDeferredValue(client);
  const clients = useMemo(
    () => summarizeClients(reservations),
    [reservations],
  );
  const clientSuggestions = useMemo(() => {
    const trimmed = deferredClient.trim();
    if (trimmed.length < 1) return [];
    const matches = filterClients(clients, trimmed);
    if (
      matches.length === 1 &&
      matches[0].name.toLowerCase() === trimmed.toLowerCase()
    ) {
      return [];
    }
    return matches.slice(0, 3);
  }, [clients, deferredClient]);

  const fieldErrors = useMemo(
    () =>
      validateReservationFields(
        { client, phone, productId, deposit: amount, due },
        productIndex,
        day,
      ),
    [client, phone, productId, amount, due, productIndex, day],
  );

  const visibleError = (field: keyof TouchedFields) =>
    submitted || touched[field] ? fieldErrors[field] : undefined;

  const markTouched = useCallback((field: keyof TouchedFields) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  }, []);

  const selectedProduct = productIndex.get(productId);
  const parsedDeposit = parseAmount(amount);
  const validDeposit =
    Number.isFinite(parsedDeposit) && parsedDeposit > 0 ? parsedDeposit : 0;
  const remaining = selectedProduct
    ? Math.max(0, roundCents(selectedProduct.price - validDeposit))
    : 0;
  const depositChoices = selectedProduct
    ? [0.25, 0.5].map((share) => roundCents(selectedProduct.price * share))
    : [];

  const addReservation = () => {
    setSubmitted(true);
    const currentDay = today();
    const errors = validateReservationFields(
      { client, phone, productId, deposit: amount, due },
      productIndex,
      currentDay,
    );
    if (hasFieldErrors(errors)) return;
    const result = validateReservation(
      { client, phone, productId, deposit: amount, due },
      productIndex,
      currentDay,
    );
    if (!result.ok) return;
    actions.addReservation(
      createReservation(result.value, currentDay, Date.now()),
    );
    successFeedback();
    onComplete();
    notify("Apartado creado.");
  };

  if (!available.length)
    return (
      <View style={s.empty}>
        <View style={s.emptyIcon}>
          <Icon name="bag-handle-outline" size={28} color={C.accent} />
        </View>
        <Text style={s.emptyTitle}>
          {products.length === 0
            ? "Primero agrega un producto"
            : "No hay productos disponibles"}
        </Text>
        <Text style={s.emptyText}>
          {products.length === 0
            ? "Necesitas al menos un producto con foto y precio para crear un apartado."
            : "Todos tus productos están apartados o agotados. Agrega uno nuevo para continuar."}
        </Text>
        <View style={s.stretch}>
          <Btn label="Agregar producto" onPress={openProductForm} />
        </View>
      </View>
    );

  const productError = visibleError("productId");
  const clientError = visibleError("client") ?? visibleError("phone");
  const paymentError = visibleError("deposit") ?? visibleError("due");

  return (
    <>
      <View style={s.section}>
        <GroupedSection header="Producto">
          {selectedProduct ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Producto: ${selectedProduct.name}. Cambiar`}
              onPress={() => {
                selectionFeedback();
                setPickingProduct((open) => !open);
              }}
              style={({ pressed }) => [s.productRow, pressed && s.pressed]}
            >
              <ProductImage uri={selectedProduct.image} style={s.productPhoto} />
              <View style={s.flex}>
                <Text style={s.productName} numberOfLines={1}>
                  {selectedProduct.name}
                </Text>
                <Text style={s.productMeta} numberOfLines={1}>
                  {money(selectedProduct.price)}
                  {selectedProduct.stock === 1
                    ? " · pieza única"
                    : ` · ${selectedProduct.stock} en stock`}
                </Text>
              </View>
              <Text style={s.link}>{pickingProduct ? "Listo" : "Cambiar"}</Text>
            </Pressable>
          ) : (
            <GroupedRow
              label="Elegir producto"
              onPress={() => setPickingProduct(true)}
            />
          )}
        </GroupedSection>
        {(pickingProduct || !selectedProduct) && (
          <View style={s.picker}>
            <ProductPicker
              products={available}
              value={productId}
              onChange={(id) => {
                setProductId(id);
                markTouched("productId");
                setPickingProduct(false);
              }}
              error={productError}
              onCreateProduct={openProductForm}
            />
          </View>
        )}
      </View>

      <View style={s.section}>
        <GroupedSection
          header="Clienta"
          footer="Elige una clienta guardada o escribe una nueva."
        >
          <GroupedField label="Nombre">
            <TextInput
              accessibilityLabel="Nombre de la clienta"
              value={client}
              onChangeText={setClient}
              onBlur={() => markTouched("client")}
              maxLength={PERSON_NAME_MAX}
              placeholder="María López"
              placeholderTextColor={C.tertiary}
              autoCapitalize="words"
              style={[groupedStyles.input, groupedStyles.inputLeft]}
            />
          </GroupedField>
          {clientSuggestions.map((match) => (
            <Pressable
              key={match.name}
              accessibilityRole="button"
              accessibilityLabel={`Usar ${match.name}`}
              onPress={() => {
                selectionFeedback();
                setClient(match.name);
                if (match.phone) setPhone(salvadorLocalDigits(match.phone));
                markTouched("client");
              }}
              style={({ pressed }) => [s.suggestion, pressed && s.pressed]}
            >
              <Icon name="person-circle-outline" size={20} color={C.accent} />
              <Text style={s.suggestionName} numberOfLines={1}>
                {match.name}
              </Text>
              {!!match.phone && (
                <Text style={s.suggestionPhone}>
                  {formatSalvadorPhone(match.phone)}
                </Text>
              )}
            </Pressable>
          ))}
          <GroupedField label="WhatsApp">
            <Text style={s.prefix}>+503</Text>
            <TextInput
              accessibilityLabel="WhatsApp de El Salvador, ocho dígitos"
              value={formatSalvadorPhone(phone)}
              maxLength={9}
              onChangeText={(text) => setPhone(salvadorLocalDigits(text))}
              onBlur={() => markTouched("phone")}
              placeholder="7000 0000"
              placeholderTextColor={C.tertiary}
              keyboardType="phone-pad"
              textContentType="telephoneNumber"
              autoComplete="tel-national"
              style={[groupedStyles.input, groupedStyles.inputLeft]}
            />
          </GroupedField>
        </GroupedSection>
        <FieldError message={clientError} />
      </View>

      <View style={s.section}>
        <GroupedSection
          header="Pago"
          footer={
            selectedProduct
              ? remaining > 0
                ? `Restan ${money(remaining)} después del anticipo.`
                : "Queda pagado por completo."
              : undefined
          }
        >
          <GroupedRow
            label="Precio"
            value={selectedProduct ? money(selectedProduct.price) : "—"}
          />
          <GroupedField label="Anticipo hoy">
            <TextInput
              accessibilityLabel="Anticipo de hoy"
              value={amount}
              onChangeText={(text) => {
                setAmount(sanitizeDecimalInput(text));
                markTouched("deposit");
              }}
              onBlur={() => markTouched("deposit")}
              placeholder="$0"
              placeholderTextColor={C.tertiary}
              keyboardType="decimal-pad"
              style={[groupedStyles.input, s.accentInput]}
            />
          </GroupedField>
          <DateField
            variant="row"
            label="Entrega"
            value={due}
            onChange={(val) => {
              setDue(val);
              markTouched("due");
            }}
            error={visibleError("due")}
          />
        </GroupedSection>
        {selectedProduct && (
          <View style={s.chips}>
            {depositChoices.map((value, index) => (
              <Chip
                key={value}
                label={`${index === 0 ? "25%" : "50%"} · ${money(value)}`}
                selected={amount === formatAmountInput(value)}
                onPress={() => {
                  selectionFeedback();
                  setAmount(formatAmountInput(value));
                  markTouched("deposit");
                }}
              />
            ))}
            <Chip
              label="Pago total"
              selected={amount === formatAmountInput(selectedProduct.price)}
              onPress={() => {
                selectionFeedback();
                setAmount(formatAmountInput(selectedProduct.price));
                markTouched("deposit");
              }}
            />
          </View>
        )}
        <FieldError message={paymentError} />
      </View>

      <Btn label="Crear apartado" onPress={addReservation} />
    </>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  stretch: { alignSelf: "stretch" },
  pressed: { opacity: 0.6 },
  section: { gap: 8 },
  empty: { alignItems: "center", gap: 10, paddingTop: 24 },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: C.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.6,
    color: C.dark,
    textAlign: "center",
  },
  emptyText: {
    fontSize: 17,
    lineHeight: 23,
    color: C.secondary,
    textAlign: "center",
    paddingBottom: 12,
  },
  productRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  productPhoto: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: C.wash,
  },
  productName: {
    fontSize: 17,
    fontWeight: "500",
    letterSpacing: -0.4,
    color: C.dark,
  },
  productMeta: { fontSize: 13, color: C.secondary },
  link: { fontSize: 15, color: C.accent },
  picker: {
    backgroundColor: C.surface,
    borderRadius: 14,
    padding: 12,
  },
  suggestion: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    minHeight: 44,
    backgroundColor: C.accentSoft,
  },
  suggestionName: { flex: 1, fontSize: 15, fontWeight: "500", color: C.dark },
  suggestionPhone: { fontSize: 13, color: C.secondary },
  prefix: { fontSize: 17, letterSpacing: -0.4, color: C.secondary },
  accentInput: { color: C.accent },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 4 },
});
