import { DateField } from "@/components/inputs/DateField";
import { PhoneField } from "@/components/inputs/PhoneField";
import { Btn, Chip, Field, Icon } from "@/components/ui";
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
import { C, cardElevation, commonStyles } from "@/theme";
import { today } from "@/utils/dates";
import { money } from "@/utils/format";
import { formatAmountInput, parseAmount, roundCents } from "@/utils/numbers";
import { formatSalvadorPhone, salvadorLocalDigits } from "@/utils/phone";
import { router } from "expo-router";
import { useCallback, useDeferredValue, useMemo, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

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
  onComplete,
}: {
  initialProductId?: string;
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
  const [client, setClient] = useState("");
  const [phone, setPhone] = useState("");
  const [productId, setProductId] = useState(initialSelection);
  const [amount, setAmount] = useState("");
  const [due, setDue] = useState("");
  const [touched, setTouched] = useState<TouchedFields>({});
  const [submitted, setSubmitted] = useState(false);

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
  const ratio =
    selectedProduct && selectedProduct.price > 0
      ? Math.min(1, validDeposit / selectedProduct.price)
      : 0;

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
      <View style={s.emptyCard}>
        <View style={s.emptyIcon}>
          <Icon name="pricetag-outline" size={28} color={C.accent} />
        </View>
        <Text style={s.sectionHeading}>
          {products.length === 0
            ? "Primero agrega un producto"
            : "No hay productos disponibles"}
        </Text>
        <Text style={[s.body, s.centerText]}>
          {products.length === 0
            ? "Necesitas al menos un producto con foto y precio para crear un apartado."
            : "Todos tus productos están apartados o agotados. Agrega uno nuevo para continuar."}
        </Text>
        <Btn
          label="Agregar producto"
          icon="add"
          tone="accent"
          onPress={openProductForm}
        />
      </View>
    );

  return (
    <>
      <View style={s.card}>
        <View style={s.stepHeader}>
          <View style={s.stepBadge}>
            <Text style={s.stepNumber}>1</Text>
          </View>
          <View style={s.flex}>
            <Text style={s.sectionHeading}>Cliente</Text>
            <Text style={s.smallLabel}>¿Para quién es este apartado?</Text>
          </View>
        </View>
        <Field
          label="Nombre del cliente"
          value={client}
          set={setClient}
          placeholder="Ej. María Fernández"
          autoCapitalize="words"
          error={visibleError("client")}
          onBlur={() => markTouched("client")}
        />
        {clientSuggestions.length > 0 && (
          <View style={s.suggestions}>
            <Text style={s.suggestionLabel}>Clientes frecuentes</Text>
            {clientSuggestions.map((match) => (
              <Pressable
                key={match.name}
                accessibilityRole="button"
                onPress={() => {
                  selectionFeedback();
                  setClient(match.name);
                  if (match.phone) setPhone(salvadorLocalDigits(match.phone));
                  markTouched("client");
                }}
                style={({ pressed }) => [
                  s.suggestionRow,
                  pressed && s.pressed,
                ]}
              >
                <Icon name="person-outline" size={16} color={C.accent} />
                <Text style={s.suggestionName}>{match.name}</Text>
                {!!match.phone && (
                  <Text style={s.suggestionPhone}>
                    +503 {formatSalvadorPhone(match.phone)}
                  </Text>
                )}
              </Pressable>
            ))}
          </View>
        )}
        <PhoneField
          value={phone}
          onChange={setPhone}
          error={visibleError("phone")}
          onBlur={() => markTouched("phone")}
        />
      </View>

      <View style={s.card}>
        <View style={s.stepHeader}>
          <View style={s.stepBadge}>
            <Text style={s.stepNumber}>2</Text>
          </View>
          <View style={s.flex}>
            <Text style={s.sectionHeading}>Producto</Text>
            <Text style={s.smallLabel}>
              Busca o selecciona del catálogo
            </Text>
          </View>
        </View>
        <ProductPicker
          products={available}
          value={productId}
          onChange={(id) => {
            setProductId(id);
            markTouched("productId");
          }}
          error={visibleError("productId")}
          onCreateProduct={openProductForm}
        />
      </View>

      <View style={s.card}>
        <View style={s.stepHeader}>
          <View style={s.stepBadge}>
            <Text style={s.stepNumber}>3</Text>
          </View>
          <View style={s.flex}>
            <Text style={s.sectionHeading}>Abono y entrega</Text>
            <Text style={s.smallLabel}>
              Puedes registrar pagos o la fecha después
            </Text>
          </View>
        </View>
        <Field
          label="Primer abono"
          value={amount}
          set={(val) => {
            setAmount(val);
            markTouched("deposit");
          }}
          placeholder="0.00"
          prefix="$"
          numeric
          optional
          error={visibleError("deposit")}
          onBlur={() => markTouched("deposit")}
        />
        {selectedProduct && (
          <View style={s.quickRow}>
            <Chip
              label="Sin abono"
              selected={amount === ""}
              onPress={() => {
                selectionFeedback();
                setAmount("");
              }}
            />
            <Chip
              label={`25% (${money(roundCents(selectedProduct.price * 0.25))})`}
              selected={
                amount === formatAmountInput(selectedProduct.price * 0.25)
              }
              onPress={() => {
                selectionFeedback();
                setAmount(formatAmountInput(selectedProduct.price * 0.25));
                markTouched("deposit");
              }}
            />
            <Chip
              label={`50% (${money(roundCents(selectedProduct.price * 0.5))})`}
              selected={
                amount === formatAmountInput(selectedProduct.price * 0.5)
              }
              onPress={() => {
                selectionFeedback();
                setAmount(formatAmountInput(selectedProduct.price * 0.5));
                markTouched("deposit");
              }}
            />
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
        <DateField
          value={due}
          onChange={(val) => {
            setDue(val);
            markTouched("due");
          }}
          error={visibleError("due")}
        />
      </View>

      {selectedProduct && (
        <View style={s.summaryCard}>
          <View style={s.summaryTop}>
            <Image
              source={{ uri: selectedProduct.image }}
              style={s.summaryImage}
            />
            <View style={s.flex}>
              <Text style={s.summaryLabel}>Resumen del apartado</Text>
              <Text style={s.summaryProduct} numberOfLines={1}>
                {selectedProduct.name}
              </Text>
            </View>
          </View>
          <View style={s.summaryGrid}>
            <View style={s.summaryCol}>
              <Text style={s.summaryCaption}>Precio</Text>
              <Text
                style={s.summaryValue}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.72}
              >
                {money(selectedProduct.price)}
              </Text>
            </View>
            <View style={s.summaryCol}>
              <Text style={s.summaryCaption}>Abono</Text>
              <Text
                style={[s.summaryValue, { color: C.green }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.72}
              >
                {money(validDeposit)}
              </Text>
            </View>
            <View style={s.summaryCol}>
              <Text style={s.summaryCaption}>Saldo</Text>
              <Text
                style={[s.summaryValue, { color: C.accent }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.72}
              >
                {money(remaining)}
              </Text>
            </View>
          </View>
          <View style={s.progress}>
            <View style={[s.progressFill, { width: `${ratio * 100}%` }]} />
          </View>
        </View>
      )}

      <Btn
        label="Crear apartado"
        icon="checkmark-circle-outline"
        tone="accent"
        onPress={addReservation}
      />
    </>
  );
}

const s = StyleSheet.create({
  ...commonStyles,
  flex: { flex: 1 },
  pressed: { opacity: 0.7 },
  emptyCard: {
    backgroundColor: C.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 28,
    alignItems: "center",
    gap: 14,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: C.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  centerText: { textAlign: "center" },
  card: {
    backgroundColor: C.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 18,
    gap: 16,
    ...cardElevation,
  },
  stepHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  stepBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: C.dark,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumber: { color: "#fff", fontSize: 14, fontWeight: "700" },
  suggestions: {
    backgroundColor: C.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.borderSubtle,
    padding: 8,
    gap: 4,
  },
  suggestionLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: C.secondary,
    paddingHorizontal: 6,
    paddingBottom: 2,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  suggestionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: C.surface,
  },
  suggestionName: { flex: 1, fontSize: 14, fontWeight: "600", color: C.dark },
  suggestionPhone: { fontSize: 12, color: C.secondary },
  quickRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  summaryCard: {
    backgroundColor: C.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 18,
    gap: 14,
    ...cardElevation,
  },
  summaryTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  summaryImage: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: C.wash,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: C.secondary,
    textTransform: "uppercase",
    letterSpacing: 0.7,
  },
  summaryProduct: { fontSize: 15, fontWeight: "600", color: C.dark },
  summaryGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 12,
    borderTopWidth: 1,
    borderColor: C.borderSubtle,
    gap: 8,
  },
  summaryCol: { gap: 4 },
  summaryCaption: { fontSize: 12, color: C.secondary },
  summaryValue: {
    fontSize: 18,
    fontWeight: "700",
    color: C.dark,
    fontVariant: ["tabular-nums"],
  },
});
