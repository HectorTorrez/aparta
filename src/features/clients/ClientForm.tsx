import { GroupedField, GroupedSection } from "@/components/grouped";
import { useGroupedStyles } from "@/components/groupedStyles";
import { PhoneField } from "@/components/inputs/PhoneField";
import { QueryErrorState, QueryLoadingState } from "@/components/QueryState";
import { Btn } from "@/components/ui";
import {
  collectClientPhones,
  findClientProfile,
  phoneClientKey,
  type ClientProfile,
} from "@/domain/clients";
import { PERSON_NAME_MAX } from "@/domain/limits";
import { createClient } from "@/domain/store";
import {
  firstFieldError,
  validateClient,
  validateClientFields,
} from "@/domain/validation";
import {
  EMPTY_CLIENTS,
  useClientsQuery,
  useCreateClientMutation,
  useUpdateClientMutation,
} from "@/queries/clientQueries";
import { classifyQueryState, combineQueryStates } from "@/queries/queryState";
import {
  EMPTY_RESERVATIONS,
  useReservationsQuery,
} from "@/queries/reservationQueries";
import { errorFeedback, successFeedback } from "@/services/feedback";
import { useThemeColors, useThemedStyles } from "@/state/ThemeProvider";
import { useNotify } from "@/state/ToastProvider";
import type { ThemeColors } from "@/theme";
import { today } from "@/utils/dates";
import { cleanName, count } from "@/utils/format";
import { storedPhone } from "@/utils/phone";
import { useCallback, useMemo, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

function clientFormFooter(
  profile: ClientProfile | undefined,
): string | undefined {
  const reservationCount = profile?.reservations.length ?? 0;
  if (reservationCount === 0) return undefined;
  if (reservationCount === 1) return "El cambio también se verá en su apartado.";
  return `El cambio también se verá en sus ${count(reservationCount)} apartados.`;
}

function isFormDirty(
  name: string,
  phone: string,
  profile: ClientProfile | undefined,
): boolean {
  if (!profile) {
    return name.trim().length > 0 || phone.trim().length > 0;
  }
  return (
    cleanName(name) !== profile.name || storedPhone(phone) !== profile.phone
  );
}

function ClientFormFields({
  profile,
  existingPhones,
  onComplete,
}: {
  profile?: ClientProfile;
  existingPhones: ReadonlySet<string>;
  onComplete: (nextKey: string) => void;
}) {
  const createClientMutation = useCreateClientMutation();
  const updateClientMutation = useUpdateClientMutation();
  const notify = useNotify();
  const colors = useThemeColors();
  const groupedStyles = useGroupedStyles();

  const [name, setName] = useState(profile?.name ?? "");
  const [phone, setPhone] = useState(() =>
    profile?.phone ? `+${profile.phone}` : "",
  );

  const isEditing = profile !== undefined;
  const currentPhone = profile?.phone ?? "";

  const dirty = isFormDirty(name, phone, profile);

  const handleSubmit = () => {
    const fieldError = firstFieldError(
      validateClientFields({ name, phone }, existingPhones, currentPhone),
      ["name", "phone"],
    );
    if (fieldError) {
      errorFeedback();
      notify(fieldError, "error");
      return;
    }
    const result = validateClient({ name, phone }, existingPhones, currentPhone);
    if (!result.ok) {
      errorFeedback();
      notify(result.error, "error");
      return;
    }

    const day = today();
    if (profile) {
      updateClientMutation.mutate({
        id: profile.id ?? `c${Date.now()}`,
        previousKey: profile.key,
        previousClient: profile.id ? undefined : profile.name,
        name: result.value.name,
        phone: result.value.phone,
        createdAt: profile.since || day,
      });
      successFeedback();
      onComplete(phoneClientKey(result.value.phone));
      notify("Cliente actualizado.");
      return;
    }

    const client = createClient(result.value, day, Date.now());
    createClientMutation.mutate(client);
    successFeedback();
    onComplete(phoneClientKey(client.phone));
    notify("Cliente guardado.");
  };

  const footerText = clientFormFooter(profile);

  return (
    <>
      <GroupedSection footer={footerText}>
        <GroupedField label="Nombre" required>
          <TextInput
            accessibilityLabel="Nombre del cliente"
            value={name}
            onChangeText={setName}
            maxLength={PERSON_NAME_MAX}
            placeholder="María López"
            placeholderTextColor={colors.tertiary}
            autoCapitalize="words"
            style={[groupedStyles.input, groupedStyles.inputLeft]}
          />
        </GroupedField>
        <PhoneField
          variant="row"
          required
          value={phone}
          onChange={setPhone}
        />
      </GroupedSection>

      <Btn
        label={isEditing ? "Guardar cambios" : "Guardar cliente"}
        disabled={isEditing && !dirty}
        onPress={handleSubmit}
      />
    </>
  );
}

export function ClientForm({
  clientKey,
  onComplete,
}: {
  clientKey?: string;
  onComplete: (nextKey: string) => void;
}) {
  const s = useThemedStyles(createStyles);
  const clientsQuery = useClientsQuery();
  const reservationsQuery = useReservationsQuery();
  const clients = clientsQuery.data ?? EMPTY_CLIENTS;
  const reservations = reservationsQuery.data ?? EMPTY_RESERVATIONS;
  const day = today();

  const existingPhones = useMemo(
    () => collectClientPhones(clients, reservations),
    [clients, reservations],
  );

  const profile = useMemo(
    () =>
      clientKey
        ? findClientProfile(reservations, clientKey, day, clients)
        : undefined,
    [clientKey, reservations, day, clients],
  );

  const combined = combineQueryStates([clientsQuery, reservationsQuery]);
  const hasData =
    clientsQuery.data !== undefined && reservationsQuery.data !== undefined;
  const queryState = classifyQueryState(combined, {
    hasData,
    isEmpty: false,
    fallbackError: "No pudimos cargar los datos del cliente.",
  });

  const handleRetry = useCallback(() => {
    void Promise.all([clientsQuery.refetch(), reservationsQuery.refetch()]);
  }, [clientsQuery, reservationsQuery]);

  if (queryState.view === "loading") {
    return <QueryLoadingState label="Cargando cliente..." />;
  }

  if (queryState.view === "error") {
    return (
      <QueryErrorState
        message={
          queryState.errorMessage ?? "No pudimos cargar los datos del cliente."
        }
        onRetry={handleRetry}
      />
    );
  }

  if (clientKey && !profile) {
    return (
      <View style={s.missing}>
        <Text style={s.missingTitle}>No encontramos a este cliente</Text>
        <Text style={s.missingText}>
          Vuelve a la lista de clientes e intenta de nuevo.
        </Text>
      </View>
    );
  }

  return (
    <ClientFormFields
      key={profile?.key ?? "new"}
      profile={profile}
      existingPhones={existingPhones}
      onComplete={onComplete}
    />
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
  missing: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 48,
    gap: 8,
  },
  missingTitle: { fontSize: 20, fontWeight: "700", color: C.dark },
  missingText: { fontSize: 16, color: C.secondary, textAlign: "center" },
  });
