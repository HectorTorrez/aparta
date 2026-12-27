import { checkAmount, paymentMessage } from "@domain/amountLimit";
import { balance, createPayment } from "@domain/reservations";
import type { Reservation } from "@domain/types";
import { validatePayment, validatePaymentField } from "@domain/validation";
import { buildWhatsAppReminder, whatsAppUrl } from "@domain/whatsapp";
import { today } from "@utils/dates";
import { money } from "@utils/format";
import { formatAmountInput, quickPaymentAmounts, sanitizeDecimalInput } from "@utils/numbers";
import { AmountMeter } from "@/components/AmountMeter";
import { fieldErrors, Form, revalidateAfterSubmit, useAppForm } from "@/components/form";
import { Modal } from "@/components/Modal";
import { Button } from "@/components/ui/button";
import { notify, notifyWithLink } from "@/lib/toast";
import { useProductIndex } from "@/queries/products";
import { useProfile } from "@/queries/profile";
import { useRecordPayment } from "@/queries/reservations";

export function PaymentModal({
  reservation,
  onClose,
}: {
  reservation: Reservation;
  onClose: () => void;
}) {
  const record = useRecordPayment();
  const { name: storeName } = useProfile();
  const product = useProductIndex().get(reservation.productId);
  const remaining = balance(reservation);
  const form = useAppForm({
    defaultValues: { amount: "" },
    validationLogic: revalidateAfterSubmit,
    validators: {
      onDynamic: ({ value }) =>
        fieldErrors({ amount: validatePaymentField(value.amount, reservation) }),
    },
    onSubmit: async ({ value }) => {
      const amount = validatePayment(value.amount, reservation);
      if (!amount.ok) return;
      const payment = createPayment(amount.value, today(), Date.now());
      try {
        await record.mutateAsync({ id: reservation.id, payment });
      } catch {
        return;
      }
      const updated = {
        ...reservation,
        payments: [...reservation.payments, payment],
      };
      const message = `Abono de ${money(payment.amount)} registrado.`;
      const href = whatsAppUrl(
        reservation.phone,
        buildWhatsAppReminder(storeName, updated, product),
      );
      if (href) notifyWithLink(message, { label: "Enviar saldo", href });
      else notify(message);
      onClose();
    },
  });
  const choices = [
    ...quickPaymentAmounts(remaining).map((value) => ({
      value,
      label: money(value),
    })),
    { value: remaining, label: `Liquidar ${money(remaining)}` },
  ];
  return (
    <Modal
      title="Registrar abono"
      description={`${reservation.client} debe ${money(remaining)}.`}
      onClose={onClose}
    >
      <Form onSubmit={form.handleSubmit}>
        <form.AppField name="amount">
          {(field) => {
            const check = checkAmount(remaining, field.state.value);
            const message = paymentMessage(remaining, check);
            return (
              <div className="grid gap-3">
                <field.TextField
                  label="Monto en dólares"
                  inputMode="decimal"
                  autoComplete="off"
                  autoFocus
                  placeholder="0.00"
                  clean={sanitizeDecimalInput}
                  hint={message}
                  liveError={check.status === "over" ? message : undefined}
                />
                <AmountMeter check={check} />
              </div>
            );
          }}
        </form.AppField>
        <div className="flex flex-wrap gap-2">
          {choices.map((choice) => (
            <Button
              key={choice.label}
              variant="secondary"
              onClick={() =>
                form.setFieldValue("amount", formatAmountInput(choice.value))
              }
            >
              {choice.label}
            </Button>
          ))}
        </div>
        <form.AppForm>
          <form.SubmitButton label="Registrar abono" busyLabel="Registrando…" />
        </form.AppForm>
      </Form>
    </Modal>
  );
}
