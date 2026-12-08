import {
  GroupedField,
  GroupedRow,
  GroupedSection,
} from "@/components/grouped";
import { groupedStyles } from "@/components/groupedStyles";
import { DateField } from "@/components/inputs/DateField";
import { PhoneField } from "@/components/inputs/PhoneField";
import {
  Btn,
  Chip,
  FieldError,
  Icon,
  ProductImage,
} from "@/components/ui";
import {
  findClientByPhone,
  suggestClients,
  summarizeClients,
  type ClientSummary,
} from "@/domain/clients";
import { planDeposit } from "@/domain/depositPlan";
import { PERSON_NAME_MAX } from "@/domain/limits";
import { availableProducts } from "@/domain/products";
import { createReservation } from "@/domain/store";
import type { Product } from "@/domain/types";
import {
  hasFieldErrors,
  validateReservation,
  validateReservationFields,
} from "@/domain/validation";
import { ProductPicker } from "@/features/products/ProductPicker";
import { selectionFeedback, successFeedback } from "@/services/feedback";
import { EMPTY_CLIENTS, useClientsQuery } from "@/queries/clientQueries";
import {
  EMPTY_PRODUCTS,
  useProductIndex,
  useProductsQuery,
} from "@/queries/productQueries";
import {
  EMPTY_RESERVATIONS,
  useCreateReservationMutation,
  useReservationsQuery,
} from "@/queries/reservationQueries";
import { useNotify } from "@/state/ToastProvider";
import { C } from "@/theme";
import { today } from "@/utils/dates";
import { count, money } from "@/utils/format";
import { sanitizeDecimalInput } from "@/utils/numbers";
import { formatStoredPhone, storedPhone } from "@/utils/phone";
import { router } from "expo-router";
import { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

const openProductForm = () => router.push("/product");

type TouchedFields = {
  client?: boolean;
  phone?: boolean;
  productId?: boolean;
  deposit?: boolean;
  due?: boolean;
};

type TouchField = (field: keyof TouchedFields) => void;

const stockLabel = (product: Product) =>
  product.stock === 1 ? " · pieza única" : ` · ${count(product.stock)} en stock`;

function NoProductsAvailable({ hasProducts }: { hasProducts: boolean }) {
  return (
    <View style={s.empty}>
      <View style={s.emptyIcon}>
        <Icon name="bag-handle-outline" size={28} color={C.accent} />
      </View>
      <Text style={s.emptyTitle}>
        {hasProducts
          ? "No hay productos disponibles"
          : "Primero agrega un producto"}
      </Text>
      <Text style={s.emptyText}>
        {hasProducts
          ? "Todos tus productos están apartados o agotados. Agrega uno nuevo para continuar."
          : "Necesitas al menos un producto con foto y precio para crear un apartado."}
      </Text>
      <View style={s.stretch}>
        <Btn label="Agregar producto" onPress={openProductForm} />
      </View>
    </View>
  );
}

function ProductSection({
  available,
  selected,
  productId,
  error,
  onSelect,
}: {
  available: Product[];
  selected: Product | undefined;
  productId: string;
  error?: string;
  onSelect: (id: string) => void;
}) {
  const [picking, setPicking] = useState(false);
  const showPicker = picking || !selected;
  return (
    <View style={s.section}>
      <GroupedSection header="Producto">
        {selected ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Producto: ${selected.name}. Cambiar`}
            onPress={() => {
              selectionFeedback();
              setPicking((open) => !open);
            }}
            style={({ pressed }) => [s.productRow, pressed && s.pressed]}
          >
            <ProductImage uri={selected.image} style={s.productPhoto} />
            <View style={s.flex}>
              <Text style={s.productName} numberOfLines={1}>
                {selected.name}
              </Text>
              <Text style={s.productMeta} numberOfLines={1}>
                {money(selected.price)}
                {stockLabel(selected)}
              </Text>
            </View>
            <Text style={s.link}>{picking ? "Listo" : "Cambiar"}</Text>
          </Pressable>
        ) : (
          <GroupedRow label="Elegir producto" onPress={() => setPicking(true)} />
        )}
      </GroupedSection>
      {showPicker ? (
        <View style={s.picker}>
          <ProductPicker
            products={available}
            value={productId}
            onChange={(id) => {
              onSelect(id);
              setPicking(false);
            }}
            error={error}
            onCreateProduct={openProductForm}
          />
        </View>
      ) : null}
    </View>
  );
}

function ClientSuggestion({
  match,
  onPick,
}: {
  match: ClientSummary;
  onPick: (match: ClientSummary) => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Usar ${match.name}`}
      onPress={() => onPick(match)}
      style={({ pressed }) => [s.suggestion, pressed && s.pressed]}
    >
      <Icon name="person-circle-outline" size={20} color={C.accent} />
      <Text style={s.suggestionName} numberOfLines={1}>
        {match.name}
      </Text>
      {match.phone ? (
        <Text style={s.suggestionPhone}>{formatStoredPhone(match.phone)}</Text>
      ) : null}
    </Pressable>
  );
}

function ClientSection({
  client,
  phone,
  error,
  onClientChange,
  onPhoneChange,
  touch,
}: {
  client: string;
  phone: string;
  error?: string;
  onClientChange: (value: string) => void;
  onPhoneChange: (value: string) => void;
  touch: TouchField;
}) {
  const { data: registeredClients = EMPTY_CLIENTS } = useClientsQuery();
  const { data: reservations = EMPTY_RESERVATIONS } = useReservationsQuery();
  const deferredClient = useDeferredValue(client);
  const deferredPhone = useDeferredValue(phone);
  const clients = useMemo(
    () => summarizeClients(reservations, registeredClients),
    [reservations, registeredClients],
  );
  const suggestions = useMemo(
    () => suggestClients(clients, deferredClient),
    [clients, deferredClient],
  );
  const phoneMatch = useMemo(() => {
    const match = findClientByPhone(clients, deferredPhone);
    if (!match) return undefined;
    if (match.name.toLowerCase() === client.trim().toLowerCase()) {
      return undefined;
    }
    return match;
  }, [clients, deferredPhone, client]);

  const pickSuggestion = (match: ClientSummary) => {
    selectionFeedback();
    onClientChange(match.name);
    if (match.phone) onPhoneChange(`+${match.phone}`);
    touch("client");
  };

  return (
    <View style={s.section}>
      <GroupedSection
        header="Cliente"
        footer="Elige un cliente guardado o escribe uno nuevo. El teléfono evita duplicados."
      >
        <GroupedField label="Nombre">
          <TextInput
            accessibilityLabel="Nombre del cliente"
            value={client}
            onChangeText={onClientChange}
            onBlur={() => touch("client")}
            maxLength={PERSON_NAME_MAX}
            placeholder="María López"
            placeholderTextColor={C.tertiary}
            autoCapitalize="words"
            style={[groupedStyles.input, groupedStyles.inputLeft]}
          />
        </GroupedField>
        {suggestions.map((match) => (
          <ClientSuggestion key={match.key} match={match} onPick={pickSuggestion} />
        ))}
        <PhoneField
          variant="row"
          value={phone}
          onChange={onPhoneChange}
          onBlur={() => touch("phone")}
        />
        {phoneMatch ? (
          <ClientSuggestion match={phoneMatch} onPick={pickSuggestion} />
        ) : null}
      </GroupedSection>
      <FieldError message={error} />
    </View>
  );
}

function PaymentSection({
  product,
  amount,
  due,
  dueError,
  error,
  onAmountChange,
  onDueChange,
  touch,
}: {
  product: Product | undefined;
  amount: string;
  due: string;
  dueError?: string;
  error?: string;
  onAmountChange: (value: string) => void;
  onDueChange: (value: string) => void;
  touch: TouchField;
}) {
  const plan = product ? planDeposit(product.price, amount) : null;

  const changeAmount = (value: string) => {
    onAmountChange(value);
    touch("deposit");
  };

  return (
    <View style={s.section}>
      <GroupedSection header="Pago" footer={plan?.footer}>
        <GroupedRow
          label="Precio"
          value={product ? money(product.price) : "—"}
        />
        <GroupedField label="Anticipo hoy">
          <TextInput
            accessibilityLabel="Anticipo de hoy"
            value={amount}
            onChangeText={(text) => changeAmount(sanitizeDecimalInput(text))}
            onBlur={() => touch("deposit")}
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
          onChange={(value) => {
            onDueChange(value);
            touch("due");
          }}
          error={dueError}
        />
      </GroupedSection>
      {plan ? (
        <View style={s.chips}>
          {plan.choices.map((choice) => (
            <Chip
              key={choice.label}
              label={choice.label}
              selected={amount === choice.input}
              onPress={() => {
                selectionFeedback();
                changeAmount(choice.input);
              }}
            />
          ))}
        </View>
      ) : null}
      <FieldError message={error} />
    </View>
  );
}

function initialProductFor(
  initialProductId: string | undefined,
  productIndex: ReadonlyMap<string, Product>,
  available: Product[],
) {
  const requested = initialProductId
    ? productIndex.get(initialProductId)
    : undefined;
  if (requested && requested.stock > 0) return requested.id;
  return available[0]?.id || "";
}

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
  const { data: products = EMPTY_PRODUCTS } = useProductsQuery();
  const { data: existingReservations = EMPTY_RESERVATIONS } = useReservationsQuery();
  const productIndex = useProductIndex();
  const createReservationMutation = useCreateReservationMutation();
  const notify = useNotify();
  const available = useMemo(() => availableProducts(products), [products]);
  const [client, setClient] = useState(initialClient);
  const [phone, setPhone] = useState(() => {
    const normalized = storedPhone(initialPhone);
    return normalized ? `+${normalized}` : "";
  });
  const [productId, setProductId] = useState(() =>
    initialProductFor(initialProductId, productIndex, available),
  );
  const [amount, setAmount] = useState("");
  const [due, setDue] = useState("");
  const [touched, setTouched] = useState<TouchedFields>({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const current = productIndex.get(productId);
    if (current && current.stock > 0) return;
    const fallback = initialProductFor(initialProductId, productIndex, available);
    if (fallback && fallback !== productId) {
      setProductId(fallback);
    }
  }, [available, initialProductId, productId, productIndex]);

  const day = today();
  const draft = { client, phone, productId, deposit: amount, due };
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

  const markTouched = useCallback<TouchField>((field) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  }, []);

  const addReservation = () => {
    if (createReservationMutation.isPending) return;
    setSubmitted(true);
    const currentDay = today();
    if (hasFieldErrors(validateReservationFields(draft, productIndex, currentDay))) {
      return;
    }
    const result = validateReservation(draft, productIndex, currentDay);
    if (!result.ok) return;
    const existingIds = new Set(existingReservations.map((item) => item.id));
    createReservationMutation.mutate(
      createReservation(result.value, currentDay, Date.now(), existingIds),
    );
    successFeedback();
    onComplete();
    notify("Apartado creado.");
  };

  if (!available.length) {
    return <NoProductsAvailable hasProducts={products.length > 0} />;
  }

  const selectedProduct = productIndex.get(productId);

  return (
    <>
      <ProductSection
        available={available}
        selected={selectedProduct}
        productId={productId}
        error={visibleError("productId")}
        onSelect={(id) => {
          setProductId(id);
          markTouched("productId");
        }}
      />
      <ClientSection
        client={client}
        phone={phone}
        error={visibleError("client") ?? visibleError("phone")}
        onClientChange={setClient}
        onPhoneChange={setPhone}
        touch={markTouched}
      />
      <PaymentSection
        product={selectedProduct}
        amount={amount}
        due={due}
        dueError={visibleError("due")}
        error={visibleError("deposit") ?? visibleError("due")}
        onAmountChange={setAmount}
        onDueChange={setDue}
        touch={markTouched}
      />
      <Btn
        label="Crear apartado"
        disabled={createReservationMutation.isPending}
        onPress={addReservation}
      />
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
  accentInput: { color: C.accent },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 4 },
});
