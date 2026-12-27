import { clientKey, collectClientPhones, type ClientProfile } from "@domain/clients";
import { createClient } from "@domain/store";
import { validateClient, validateClientFields } from "@domain/validation";
import { today } from "@utils/dates";
import { useMemo } from "react";
import { fieldErrors, Form, revalidateAfterSubmit, useAppForm } from "@/components/form";
import { Modal } from "@/components/Modal";
import { notify } from "@/lib/toast";
import { useClients, useCreateClient, useUpdateClient } from "@/queries/clients";
import { useReservations } from "@/queries/reservations";

export function ClientModal({
  profile,
  onClose,
  onSaved,
}: {
  profile?: ClientProfile;
  onClose: () => void;
  onSaved: (key: string) => void;
}) {
  const clients = useClients();
  const reservations = useReservations();
  const create = useCreateClient();
  const update = useUpdateClient();
  const phones = useMemo(
    () => collectClientPhones(clients, reservations),
    [clients, reservations],
  );
  const form = useAppForm({
    defaultValues: {
      name: profile?.name ?? "",
      phone: profile?.phone ? `+${profile.phone}` : "",
    },
    validationLogic: revalidateAfterSubmit,
    validators: {
      onDynamic: ({ value }) =>
        fieldErrors(validateClientFields(value, phones, profile?.phone)),
    },
    onSubmit: async ({ value }) => {
      const valid = validateClient(value, phones, profile?.phone);
      if (!valid.ok) return;
      const now = Date.now();
      try {
        if (profile)
          await update.mutateAsync({
            id: profile.id ?? `c${now}`,
            previousKey: profile.key,
            previousClient: profile.id ? undefined : profile.name,
            createdAt: profile.since || today(),
            ...valid.value,
          });
        else await create.mutateAsync(createClient(valid.value, today(), now));
      } catch {
        return;
      }
      notify(profile ? "Cliente actualizado." : "Cliente guardado.");
      onSaved(clientKey(valid.value));
    },
  });
  return (
    <Modal
      title={profile ? "Editar cliente" : "Agregar cliente"}
      onClose={onClose}
    >
      <Form onSubmit={form.handleSubmit}>
        <form.AppField name="name">
          {(field) => (
            <field.TextField
              label="Nombre"
              autoComplete="off"
              placeholder="María López"
            />
          )}
        </form.AppField>
        <form.AppField name="phone">
          {(field) => <field.PhoneField label="WhatsApp" />}
        </form.AppField>
        <form.AppForm>
          <form.SubmitButton
            label={profile ? "Guardar cambios" : "Guardar cliente"}
            busyLabel="Guardando…"
          />
        </form.AppForm>
      </Form>
    </Modal>
  );
}
