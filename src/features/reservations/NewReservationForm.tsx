import { DateField } from "@/components/inputs/DateField";
import { PhoneField } from "@/components/inputs/PhoneField";
import { storedSalvadorPhone } from "@/utils/phone";
import { Btn, Field } from "@/components/ui";
import { Reservation } from "@/data";
import { ProductPicker } from "@/features/products/ProductPicker";
import { successFeedback } from "@/services/feedback";
import { useStore } from "@/state/StoreProvider";
import { commonStyles } from "@/theme";
import { today } from "@/utils/dates";
import { useState } from "react";
import { Text } from "react-native";

export function NewReservationForm({
  initialProductId,
  onComplete,
}: {
  initialProductId?: string;
  onComplete: () => void;
}) {
  const { store, setStore, setToast } = useStore();
  const [client, setClient] = useState("");
  const [phone, setPhone] = useState("");
  const [productId, setProductId] = useState(
    initialProductId || store.products[0]?.id || "",
  );
  const [amount, setAmount] = useState("");
  const [due, setDue] = useState("");
  const [error, setError] = useState("");
  const addReservation = () => {
    const product = store.products.find((p) => p.id === productId);
    const deposit = Number(amount || 0);
    if (!client.trim() || !product)
      return setError("Escribe el nombre del cliente y elige un producto.");
    if (!Number.isFinite(deposit) || deposit < 0 || deposit > product.price)
      return setError("El abono debe estar entre $0 y el precio del producto.");
    if (
      due &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(due) ||
        Number.isNaN(Date.parse(due)) ||
        new Date(due).toISOString().slice(0, 10) !== due ||
        due < today())
    )
      return setError("Elige una fecha de entrega a partir de hoy.");
    if (phone && phone.length !== 8)
      return setError(
        "Escribe los 8 dígitos del teléfono o deja el campo vacío.",
      );
    const next: Reservation = {
      id: `AP-${Date.now().toString().slice(-6)}`,
      client: client.trim(),
      phone: storedSalvadorPhone(phone),
      productId,
      total: product.price,
      date: today(),
      due,
      payments: deposit
        ? [{ id: `${Date.now()}`, amount: deposit, date: today() }]
        : [],
    };
    setStore((prev) => ({
      ...prev,
      reservations: [next, ...prev.reservations],
    }));
    successFeedback();
    onComplete();
    setToast("¡Apartado creado! Todo quedó registrado.");
  };
  return (
    <>
      <Text style={s.body}>Un apartado hoy, una venta más cerca.</Text>
      <Field
        label="Nombre del cliente"
        value={client}
        set={setClient}
        placeholder="Ej. María Fernández"
      />
      <PhoneField value={phone} onChange={setPhone} />
      <Text style={s.fieldLabel}>Producto</Text>
      <ProductPicker
        products={store.products}
        value={productId}
        onChange={setProductId}
      />
      <Field
        label="Primer abono ($)"
        value={amount}
        set={setAmount}
        placeholder="0.00"
        numeric
      />
      <DateField value={due} onChange={setDue} />
      {error && <Text style={s.error}>{error}</Text>}
      <Btn label="Crear apartado" icon="add" onPress={addReservation} />
    </>
  );
}
const s = commonStyles;
