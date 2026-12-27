import { AmountMeter } from "@/components/AmountMeter";
import {
  GroupedField,
  GroupedRow,
  GroupedSection,
} from "@/components/grouped";
import { useGroupedStyles } from "@/components/groupedStyles";
import { DateField } from "@/components/inputs/DateField";
import { PhoneField } from "@/components/inputs/PhoneField";
import { QueryErrorState, QueryLoadingState } from "@/components/QueryState";
import {
  Btn,
  Chip,
  ProductImage,
} from "@/components/ui";
import {
  findClientByPhone,
  suggestClients,
  summarizeClients,
  type ClientSummary,
} from "@/domain/clients";
import { checkAmount } from "@/domain/amountLimit";
import { planDeposit } from "@/domain/depositPlan";
import { PERSON_NAME_MAX } from "@/domain/limits";
import { availableProducts } from "@/domain/products";
import { createReservation } from "@/domain/store";
import type { Product } from "@/domain/types";
import {
  firstFieldError,
  validateReservation,
  validateReservationFields,
} from "@/domain/validation";
import { ProductPicker } from "@/features/products/ProductPicker";
import {
  errorFeedback,
  selectionFeedback,
  successFeedback,
} from "@/services/feedback";
import { EMPTY_CLIENTS, useClientsQuery } from "@/queries/clientQueries";
import {
  EMPTY_PRODUCTS,
  useProductIndex,
  useProductsQuery,
} from "@/queries/productQueries";
import { classifyQueryState } from "@/queries/queryState";
import {
  EMPTY_RESERVATIONS,
  useCreateReservationMutation,
  useReservationsQuery,
} from "@/queries/reservationQueries";
import { useThemeColors, useThemedStyles } from "@/state/ThemeProvider";
import { useNotify } from "@/state/ToastProvider";
import type { ThemeColors } from "@/theme";
import { today } from "@/utils/dates";
import { money } from "@/utils/format";
import { sanitizeDecimalInput } from "@/utils/numbers";
import { formatStoredPhone, storedPhone } from "@/utils/phone";
import { router } from "expo-router";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

const openProductForm = () => router.push("/product");

function NoProductsAvailable({ hasProducts }: { hasProducts: boolean }) {
  const s = useThemedStyles(createStyles);
  return (
    <View style={s.empty}>
      <Text style={s.emptyTitle}>
        {hasProducts
          ? "No hay productos disponibles"
          : "Primero agrega un producto"}
      </Text>
      <Text style={s.emptyText}>
        {hasProducts
          ? "Todos están agotados. Agrega uno nuevo para continuar."
          : "Después podrás apartarlo para tu cliente."}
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
  onSelect,
}: {
  available: Product[];
  selected: Product | undefined;
  productId: string;
  onSelect: (id: string) => void;
}) {
  const s = useThemedStyles(createStyles);
  const [picking, setPicking] = useState(false);
  const showPicker = picking || !selected;
  return (
    <View style={s.section}>
      <GroupedSection header="Producto" required>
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
              </Text>
            </View>
            <Text style={s.link}>{picking ? "Listo" : "Cambiar"}</Text>
          </Pressable>
        ) : (
          <GroupedRow label="Elegir producto" onPress={() => setPicking(true)} />
        )}
      </GroupedSection>
      {showPicker ? (
        <ProductPicker
          products={available}
          value={productId}
          onChange={(id) => {
            onSelect(id);
            setPicking(false);
          }}
          onCreateProduct={openProductForm}
        />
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
  const s = useThemedStyles(createStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Usar ${match.name}`}
      onPress={() => onPick(match)}
      style={({ pressed }) => [s.suggestion, pressed && s.pressed]}
    >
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
  onClientChange,
  onPhoneChange,
}: {
  client: string;
  phone: string;
  onClientChange: (value: string) => void;
  onPhoneChange: (value: string) => void;
}) {
  const colors = useThemeColors();
  const groupedStyles = useGroupedStyles();
  const s = useThemedStyles(createStyles);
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
  };

  return (
    <View style={s.section}>
      <GroupedSection header="Cliente">
        <GroupedField label="Nombre" required>
          <TextInput
            accessibilityLabel="Nombre del cliente"
            value={client}
            onChangeText={onClientChange}
            maxLength={PERSON_NAME_MAX}
            placeholder="María López"
            placeholderTextColor={colors.tertiary}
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
        />
        {phoneMatch ? (
          <ClientSuggestion match={phoneMatch} onPick={pickSuggestion} />
        ) : null}
      </GroupedSection>
    </View>
  );
}

function PaymentSection({
  product,
  amount,
  due,
  dueError,
  onAmountChange,
  onDueChange,
}: {
  product: Product | undefined;
  amount: string;
  due: string;
  dueError?: string;
  onAmountChange: (value: string) => void;
  onDueChange: (value: string) => void;
}) {
  const colors = useThemeColors();
  const groupedStyles = useGroupedStyles();
  const s = useThemedStyles(createStyles);
  const plan = product ? planDeposit(product.price, amount) : null;
  const over = plan?.check.status === "over";

  const changeAmount = (text: string) => {
    const next = sanitizeDecimalInput(text);
    if (
      product &&
      !over &&
      checkAmount(product.price, next).status === "over"
    ) {
      errorFeedback();
    }
    onAmountChange(next);
  };

  return (
    <View style={s.section}>
      <GroupedSection header="Pago">
        <GroupedField label="Anticipo hoy">
          <TextInput
            accessibilityLabel="Anticipo de hoy"
            value={amount}
            onChangeText={changeAmount}
            placeholder="$0"
            placeholderTextColor={colors.tertiary}
            keyboardType="decimal-pad"
            style={[groupedStyles.input, s.accentInput, over && s.overInput]}
          />
        </GroupedField>
        {plan ? (
          <View style={s.meter}>
            <AmountMeter check={plan.check} message={plan.footer} />
          </View>
        ) : null}
        <DateField
          variant="row"
          label="Entrega"
          value={due}
          onChange={onDueChange}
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
                onAmountChange(choice.input);
              }}
            />
          ))}
        </View>
      ) : null}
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
  const productsQuery = useProductsQuery();
  const products = productsQuery.data ?? EMPTY_PRODUCTS;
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

  const addReservation = () => {
    if (createReservationMutation.isPending) return;
    setSubmitted(true);
    const currentDay = today();
    const fieldError = firstFieldError(
      validateReservationFields(draft, productIndex, currentDay),
      ["productId", "client", "phone", "deposit", "due"],
    );
    if (fieldError) {
      errorFeedback();
      notify(fieldError, "error");
      return;
    }
    const result = validateReservation(draft, productIndex, currentDay);
    if (!result.ok) {
      errorFeedback();
      notify(result.error, "error");
      return;
    }
    const existingIds = new Set(existingReservations.map((item) => item.id));
    createReservationMutation.mutate(
      createReservation(result.value, currentDay, Date.now(), existingIds),
    );
    successFeedback();
    onComplete();
    notify("Apartado creado.");
  };

  const productsState = classifyQueryState(productsQuery, {
    hasData: productsQuery.data !== undefined,
    isEmpty: available.length === 0,
    fallbackError: "No pudimos cargar tus productos.",
  });

  if (productsState.view === "loading") {
    return <QueryLoadingState label="Cargando productos..." />;
  }
  if (productsState.view === "error") {
    return (
      <QueryErrorState
        message={
          productsState.errorMessage ?? "No pudimos cargar tus productos."
        }
        onRetry={() => void productsQuery.refetch()}
      />
    );
  }
  if (productsState.view === "empty") {
    return <NoProductsAvailable hasProducts={products.length > 0} />;
  }

  const selectedProduct = productIndex.get(productId);

  return (
    <>
      <ProductSection
        available={available}
        selected={selectedProduct}
        productId={productId}
        onSelect={setProductId}
      />
      <ClientSection
        client={client}
        phone={phone}
        onClientChange={setClient}
        onPhoneChange={setPhone}
      />
      <PaymentSection
        product={selectedProduct}
        amount={amount}
        due={due}
        dueError={submitted ? fieldErrors.due : undefined}
        onAmountChange={setAmount}
        onDueChange={setDue}
      />
      <Btn
        label="Crear apartado"
        disabled={createReservationMutation.isPending}
        onPress={addReservation}
      />
    </>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  stretch: { alignSelf: "stretch" },
  pressed: { opacity: 0.6 },
  section: { gap: 8 },
  empty: { alignItems: "center", gap: 10, paddingTop: 24 },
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
  overInput: { color: C.danger },
  meter: { paddingHorizontal: 16, paddingVertical: 12 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 4 },
  });
