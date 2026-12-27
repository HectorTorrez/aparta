import { balance, createPayment } from "@domain/reservations";
import type { Reservation } from "@domain/types";
import { validatePayment, validatePaymentField } from "@domain/validation";
import { today } from "@utils/dates";
import { money } from "@utils/format";
import { formatAmountInput, quickPaymentAmounts, sanitizeDecimalInput } from "@utils/numbers";
import { fieldErrors, Form, revalidateAfterSubmit, useAppForm } from "@/components/form";
import { Modal } from "@/components/Modal";
import { Button } from "@/components/ui";
import { notify } from "@/lib/toast";
import { useRecordPayment } from "@/queries/reservations";

export function PaymentModal({
  reservation,
  onClose,
}: {
  reservation: Reservation;
  onClose: () => void;
}) {
  const record = useRecordPayment();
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
      notify(`Abono de ${money(payment.amount)} registrado.`);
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
    <Modal title="Registrar abono" onClose={onClose}>
      <p className="mb-5 text-ink-soft">
        {reservation.client} debe {money(remaining)}.
      </p>
      <Form onSubmit={form.handleSubmit}>
        <form.AppField name="amount">
          {(field) => (
            <field.TextField
              label="Monto en dólares"
              inputMode="decimal"
              autoComplete="off"
              autoFocus
              placeholder="0.00"
              clean={sanitizeDecimalInput}
            />
          )}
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
          <form.SubmitButton label="Guardar abono" busyLabel="Guardando…" />
        </form.AppForm>
      </Form>
    </Modal>
  );
}
