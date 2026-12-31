import {
  BRAND_MESSAGE_MAX,
  isSameBrand,
  type StoreBrand,
} from "@domain/brand";
import { useState } from "react";
import { FieldFrame } from "@/components/FieldFrame";
import { cn } from "cn";
import { ColorSwatches } from "./ColorSwatches";
import { Textarea } from "@/components/ui/textarea";
import { Button, buttonVariants } from "@/components/ui/button";
import { BRAND_COLUMNS, BRAND_PREVIEW } from "@/features/panel/sharedClasses";
import { errorMessage } from "@/lib/errors";
import { notify } from "@/lib/toast";
import { usePhotoUpload, useSaveBrand } from "@/queries/billing";
import { BrandReceiptPreview } from "./BrandReceiptPreview";

export function BrandEditor({
  storeName,
  saved,
}: {
  storeName: string;
  saved: StoreBrand;
}) {
  const save = useSaveBrand();
  const upload = usePhotoUpload();
  const [draft, setDraft] = useState(saved);
  const [uploading, setUploading] = useState(false);
  const update = (change: Partial<StoreBrand>) =>
    setDraft((current) => ({ ...current, ...change }));
  const chooseLogo = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      update({ logoUrl: await upload(file) });
    } catch (cause) {
      notify(errorMessage(cause, "No pudimos leer la imagen."), "error");
    } finally {
      setUploading(false);
    }
  };
  return (
    <div className={BRAND_COLUMNS}>
      <div className="grid content-start gap-5">
        <div className="flex flex-wrap gap-2">
          <label
            className={cn(
              buttonVariants({ variant: "secondary" }),
              "cursor-pointer has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
            )}
          >
            {uploading
              ? "Subiendo…"
              : draft.logoUrl
                ? "Cambiar logo"
                : "Subir logo"}
            <input
              type="file"
              accept="image/*"
              disabled={uploading}
              className="sr-only"
              onChange={(event) => {
                void chooseLogo(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </label>
          {draft.logoUrl && (
            <Button variant="ghost" onClick={() => update({ logoUrl: "" })}>
              Quitar logo
            </Button>
          )}
        </div>
        <ColorSwatches
          value={draft.color}
          onChange={(color) => update({ color })}
        />
        <FieldFrame
          id="mensaje"
          label="Mensaje para tu cliente"
          optional
          hint={`${draft.message.length} de ${BRAND_MESSAGE_MAX}`}
        >
          <Textarea
            id="mensaje"
            rows={3}
            maxLength={BRAND_MESSAGE_MAX}
            value={draft.message}
            placeholder="Entregamos de lunes a sábado"
            onChange={(event) => update({ message: event.target.value })}
          />
        </FieldFrame>
        <Button
          className="lg:justify-self-start"
          disabled={save.isPending || uploading || isSameBrand(draft, saved)}
          onClick={() => save.mutate(draft, { onSuccess: setDraft })}
        >
          {save.isPending ? "Guardando…" : "Guardar marca"}
        </Button>
      </div>
      <div className={BRAND_PREVIEW}>
        <BrandReceiptPreview storeName={storeName} brand={draft} />
      </div>
    </div>
  );
}
