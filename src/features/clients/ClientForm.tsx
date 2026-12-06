import { GroupedField, GroupedSection } from "@/components/grouped";
import { groupedStyles } from "@/components/groupedStyles";
import { PhoneField } from "@/components/inputs/PhoneField";
import { QueryErrorState, QueryLoadingState } from "@/components/QueryState";
import { Btn, FieldError } from "@/components/ui";
import {
  collectClientPhones,
  findClientProfile,
  phoneClientKey,
  type ClientProfile,
} from "@/domain/clients";
import { PERSON_NAME_MAX } from "@/domain/limits";
import { createClient } from "@/domain/store";
import {
  hasFieldErrors,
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
import { avatarColor } from "@/screens/avatarColor";
import { errorFeedback, successFeedback } from "@/services/feedback";
import { useFixture } from "@/state/fixtureMode";
import { useNotify } from "@/state/ToastProvider";
import { C } from "@/theme";
import { today } from "@/utils/dates";
import { cleanName, count, initials } from "@/utils/format";
import { storedPhone } from "@/utils/phone";
import { useCallback, useMemo, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

type TouchedFields = {
  name?: boolean;
  phone?: boolean;
};

function clientFormFooter(profile: ClientProfile | undefined): string {
  if (!profile) {
    return "El número de teléfono identifica a cada cliente para que no se repitan registros.";
  }
  const reservationCount = profile.reservations.length;
  if (reservationCount === 0) {
    return "El número de teléfono identifica a cada cliente para evitar duplicados.";
  }
  const plural = reservationCount !== 1 ? "s" : "";
  return `El número de teléfono identifica al cliente para evitar duplicados. Los cambios también se actualizarán en sus ${count(reservationCount)} apartado${plural}.`;
}

function resolveHeroKey(
  name: string,
  phone: string,
  profile: ClientProfile | undefined,
): string {
  const normalizedPhone = storedPhone(phone);
  if (normalizedPhone) return phoneClientKey(normalizedPhone);
  return profile?.key ?? (cleanName(name) || "new-client");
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

function ClientFormHero({
  name,
  colorKey,
}: {
  name: string;
  colorKey: string;
}) {
  const cleaned = cleanName(name);
  const label = cleaned || "Nuevo cliente";
  return (
    <View style={s.hero}>
      <View style={[s.avatar, { backgroundColor: avatarColor(colorKey) }]}>
        <Text style={s.initials}>{initials(label) || "?"}</Text>
      </View>
      <Text style={s.heroName} numberOfLines={1}>
        {label}
      </Text>
    </View>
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

  const [name, setName] = useState(profile?.name ?? "");
  const [phone, setPhone] = useState(() =>
    profile?.phone ? `+${profile.phone}` : "",
  );
  const [touched, setTouched] = useState<TouchedFields>({});
  const [submitted, setSubmitted] = useState(false);

  const isEditing = profile !== undefined;
  const currentPhone = profile?.phone ?? "";

  const fieldErrors = useMemo(
    () => validateClientFields({ name, phone }, existingPhones, currentPhone),
    [name, phone, existingPhones, currentPhone],
  );

  const visibleError = (field: keyof TouchedFields) =>
    submitted || touched[field] ? fieldErrors[field] : undefined;

  const markTouched = useCallback((field: keyof TouchedFields) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  }, []);

  const dirty = isFormDirty(name, phone, profile);

  const handleSubmit = () => {
    setSubmitted(true);
    const errors = validateClientFields(
      { name, phone },
      existingPhones,
      currentPhone,
    );
    if (hasFieldErrors(errors)) {
      errorFeedback();
      return;
    }
    const result = validateClient({ name, phone }, existingPhones, currentPhone);
    if (!result.ok) {
      errorFeedback();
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
  const heroKey = resolveHeroKey(name, phone, profile);

  return (
    <>
      <ClientFormHero name={name} colorKey={heroKey} />

      <View style={s.section}>
        <GroupedSection header="Datos del cliente" footer={footerText}>
          <GroupedField label="Nombre">
            <TextInput
              accessibilityLabel="Nombre del cliente"
              value={name}
              onChangeText={setName}
              onBlur={() => markTouched("name")}
              maxLength={PERSON_NAME_MAX}
              placeholder="María López"
              placeholderTextColor={C.tertiary}
              autoCapitalize="words"
              style={[groupedStyles.input, groupedStyles.inputLeft]}
            />
          </GroupedField>
          <PhoneField
            variant="row"
            value={phone}
            onChange={setPhone}
            onBlur={() => markTouched("phone")}
          />
        </GroupedSection>
        <FieldError message={visibleError("name") ?? visibleError("phone")} />
      </View>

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
  const fixture = useFixture();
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
    ignoreStale: fixture !== "real",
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

const s = StyleSheet.create({
  section: { gap: 8 },
  hero: { alignItems: "center", gap: 8, paddingTop: 4 },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  initials: { fontSize: 28, fontWeight: "600", color: "#fff" },
  heroName: {
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.6,
    color: C.dark,
    textAlign: "center",
  },
  missing: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 48,
    gap: 8,
  },
  missingTitle: { fontSize: 20, fontWeight: "700", color: C.dark },
  missingText: { fontSize: 16, color: C.secondary, textAlign: "center" },
});
