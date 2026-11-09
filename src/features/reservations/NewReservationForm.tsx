import { Btn, Field, Icon } from "@/components/ui";
import { money, Reservation } from "@/data";
import { useStore } from "@/state/StoreProvider";
import { C, commonStyles } from "@/theme";
import { today } from "@/utils/dates";
import { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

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
      return setError(
        "Usa una fecha válida, a partir de hoy, con formato AAAA-MM-DD.",
      );
    const next: Reservation = {
      id: `AP-${Date.now().toString().slice(-6)}`,
      client: client.trim(),
      phone: phone.trim(),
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
      <Field
        label="WhatsApp (opcional)"
        value={phone}
        set={setPhone}
        placeholder="503 7000 0000"
      />
      <Text style={s.fieldLabel}>Producto</Text>
      <View style={s.productPicker}>
        {store.products.map((p) => (
          <Pressable
            key={p.id}
            onPress={() => setProductId(p.id)}
            style={[
              s.pickProduct,
              p.id === productId && {
                borderColor: C.purple,
                backgroundColor: "#f7f4fe",
              },
            ]}
          >
            <Image source={{ uri: p.image }} style={s.pickImage} />
            <View style={{ flex: 1 }}>
              <Text style={s.itemTitle}>{p.name}</Text>
              <Text style={s.smallLabel}>{money(p.price)}</Text>
            </View>
            <Icon
              name={p.id === productId ? "radio-button-on" : "radio-button-off"}
              size={19}
              color={p.id === productId ? C.purple : "#ccc"}
            />
          </Pressable>
        ))}
      </View>
      <Field
        label="Primer abono ($)"
        value={amount}
        set={setAmount}
        placeholder="0.00"
        numeric
      />
      <Field
        label="Fecha de entrega (opcional)"
        value={due}
        set={setDue}
        placeholder="AAAA-MM-DD"
      />
      {error && <Text style={s.error}>{error}</Text>}
      <Btn label="Crear apartado" icon="add" onPress={addReservation} />
    </>
  );
}
const s = StyleSheet.create({
  ...commonStyles,
  productPicker: { gap: 8 },
  pickProduct: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 9,
    borderWidth: 1,
    borderColor: "#eee9f4",
    borderRadius: 8,
  },
  pickImage: { width: 39, height: 39, borderRadius: 6 },
});
