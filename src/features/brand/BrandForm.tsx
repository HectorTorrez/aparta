import { GroupedRow, GroupedSection } from "@/components/grouped";
import { Btn } from "@/components/ui";
import {
  BRAND_MESSAGE_MAX,
  isSameBrand,
  type StoreBrand,
} from "@/domain/brand";
import { useSaveBrandMutation } from "@/queries/brandQueries";
import { extractErrorMessage } from "@/queries/queryState";
import { useStoreScope } from "@/queries/useStoreScope";
import { errorFeedback, successFeedback } from "@/services/feedback";
import { pickLogo } from "@/services/productPhoto";
import { apiUploadPhoto } from "@/services/storeApi";
import { useThemeColors, useThemedStyles } from "@/state/ThemeProvider";
import { useNotify } from "@/state/ToastProvider";
import type { ThemeColors } from "@/theme";
import { useState } from "react";
import { StyleSheet, TextInput } from "react-native";
import { BrandReceiptPreview } from "./BrandReceiptPreview";
import { ColorSwatches } from "./ColorSwatches";

export function BrandForm({
  saved,
  storeName,
  onComplete,
}: {
  saved: StoreBrand;
  storeName: string;
  onComplete: () => void;
}) {
  const saveBrand = useSaveBrandMutation();
  const { withFreshToken } = useStoreScope();
  const notify = useNotify();
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const [draft, setDraft] = useState(saved);
  const [picking, setPicking] = useState(false);
  const [uploading, setUploading] = useState(false);
  const saving = uploading || saveBrand.isPending;
  const update = (change: Partial<StoreBrand>) =>
    setDraft((current) => ({ ...current, ...change }));

  const fail = (cause: unknown, fallback: string) => {
    errorFeedback();
    notify(extractErrorMessage(cause, fallback), "error");
  };

  const chooseLogo = async () => {
    setPicking(true);
    try {
      const logoUrl = await pickLogo();
      if (logoUrl) update({ logoUrl });
    } catch (cause) {
      fail(cause, "No pudimos abrir la imagen. Intenta con otra.");
    } finally {
      setPicking(false);
    }
  };

  const uploadLogo = async () => {
    if (!draft.logoUrl) return "";
    setUploading(true);
    try {
      return await withFreshToken((token) =>
        apiUploadPhoto(token, draft.logoUrl),
      );
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    try {
      const brand = { ...draft, logoUrl: await uploadLogo() };
      setDraft(brand);
      saveBrand.mutate(brand, {
        onSuccess: () => {
          successFeedback();
          onComplete();
          notify("Tu marca ya aparece en los enlaces de tus clientes.");
        },
      });
    } catch (cause) {
      fail(cause, "No pudimos subir tu logo. Intenta de nuevo.");
    }
  };

  const locked = picking || saving;

  return (
    <>
      <BrandReceiptPreview storeName={storeName} brand={draft} />

      <GroupedSection header="Logo">
        <GroupedRow
          label={
            picking
              ? "Cargando…"
              : draft.logoUrl
                ? "Cambiar logo"
                : "Elegir logo"
          }
          onPress={locked ? undefined : () => void chooseLogo()}
        />
        {draft.logoUrl ? (
          <GroupedRow
            label="Quitar logo"
            danger
            chevron={false}
            onPress={locked ? undefined : () => update({ logoUrl: "" })}
          />
        ) : null}
      </GroupedSection>

      <GroupedSection header="Color">
        <ColorSwatches
          value={draft.color}
          onChange={(color) => update({ color })}
        />
      </GroupedSection>

      <GroupedSection
        header="Mensaje para tu cliente (opcional)"
        footer={`${draft.message.length} de ${BRAND_MESSAGE_MAX}`}
      >
        <TextInput
          accessibilityLabel="Mensaje para tu cliente"
          value={draft.message}
          onChangeText={(message) => update({ message })}
          maxLength={BRAND_MESSAGE_MAX}
          multiline
          placeholder="Entregamos de lunes a sábado"
          placeholderTextColor={colors.tertiary}
          style={s.message}
        />
      </GroupedSection>

      <Btn
        label={saving ? "Guardando…" : "Guardar marca"}
        loading={saving}
        disabled={locked || isSameBrand(draft, saved)}
        onPress={() => void save()}
      />
    </>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    message: {
      minHeight: 96,
      paddingHorizontal: 16,
      paddingVertical: 14,
      fontSize: 17,
      letterSpacing: -0.4,
      color: C.dark,
      textAlignVertical: "top",
    },
  });
