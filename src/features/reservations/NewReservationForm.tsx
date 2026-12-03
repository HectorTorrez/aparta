import { DateField } from "@/components/inputs/DateField";
import { PhoneField } from "@/components/inputs/PhoneField";
import { Btn, Field } from "@/components/ui";
import { createReservation } from "@/domain/store";
import { validateReservation } from "@/domain/validation";
import { ProductPicker } from "@/features/products/ProductPicker";
import { successFeedback } from "@/services/feedback";
import {
  useProductIndex,
  useStore,
  useStoreActions,
} from "@/state/StoreProvider";
import { useNotify } from "@/state/ToastProvider";
import { commonStyles } from "@/theme";
import { today } from "@/utils/dates";
import { money } from "@/utils/format";
import { parseAmount } from "@/utils/numbers";
import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

export function NewReservationForm({
  initialProductId,
  onComplete,
}: {
  initialProductId?: string;
  onComplete: () => void;
}) {
  const { products } = useStore();
  const productIndex = useProductIndex();
  const actions = useStoreActions();
  const notify = useNotify();
  const [client, setClient] = useState("");
  const [phone, setPhone] = useState("");
  const [productId, setProductId] = useState(
    initialProductId || products[0]?.id || "",
  );
  const [amount, setAmount] = useState("");
  const [due, setDue] = useState("");
  const [error, setError] = useState("");
  const addReservation = () => {
    const day = today();
    const result = validateReservation(
      { client, phone, productId, deposit: amount, due },
      productIndex,
      day,
    );
    if (!result.ok) return setError(result.error);
    actions.addReservation(createReservation(result.value, day, Date.now()));
    successFeedback();
    onComplete();
    notify("Apartado creado.");
  };
  const selectedProduct = productIndex.get(productId);
  const deposit = parseAmount(amount);
  if (!products.length)
    return (
      <>
        <Text style={s.sectionHeading}>Primero agrega un producto</Text>
        <Text style={s.body}>
          Necesitas un producto con foto y precio para crear un apartado.
        </Text>
        <Btn
          label="Agregar producto"
          icon="add"
          onPress={() => router.push("/product")}
        />
      </>
    );
  return (
    <>
      <Text style={s.body}>
        Completa estos datos para reservar un producto y llevar el control de
        los pagos de tu cliente.
      </Text>
      <Text style={s.sectionHeading}>1. ¿Para quién es el apartado?</Text>
      <Field
        label="Nombre del cliente"
        value={client}
        set={setClient}
        placeholder="Ej. María Fernández"
      />
      <PhoneField value={phone} onChange={setPhone} />
      <Text style={s.smallLabel}>El teléfono es opcional.</Text>
      <Text style={s.sectionHeading}>2. Elige el producto</Text>
      <ProductPicker
        products={products}
        value={productId}
        onChange={setProductId}
      />
      <Text style={s.sectionHeading}>3. Abono y entrega</Text>
      <Text style={s.body}>
        El abono es opcional; puedes registrar pagos después. Si aún no
        acordaron la entrega, deja la fecha vacía.
      </Text>
      <Field
        label="Primer abono ($, opcional)"
        value={amount}
        set={setAmount}
        placeholder="0.00"
        numeric
      />
      <DateField value={due} onChange={setDue} />
      {selectedProduct && (
        <View style={summaryStyle}>
          <Text style={s.itemTitle}>
            Precio del producto: {money(selectedProduct.price)}
          </Text>
          <Text style={s.body}>
            Saldo después del abono:{" "}
            {money(
              Math.max(0, selectedProduct.price - (deposit > 0 ? deposit : 0)),
            )}
          </Text>
        </View>
      )}
      {!!error && <Text style={s.error}>{error}</Text>}
      <Btn label="Crear apartado" icon="add" onPress={addReservation} />
    </>
  );
}
const s = commonStyles;
const summaryStyle = { gap: 8, paddingVertical: 16 };
