import { BRAND_COLORS, BRAND_MESSAGE_MAX, isSameBrand, receiptColor, type StoreBrand } from "@domain/billing";
import { useState } from "react";
import { FieldFrame } from "@/components/form";
import { Button } from "@/components/ui";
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
    <div className="grid gap-8 md:grid-cols-2">
      <div className="grid content-start gap-5">
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex min-h-11 cursor-pointer items-center rounded-xl bg-wash px-4 text-[0.9375rem] font-semibold hover:bg-line has-focus-visible:outline-2 has-focus-visible:outline-offset-2">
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
            <Button variant="quiet" onClick={() => update({ logoUrl: "" })}>
              Quitar logo
            </Button>
          )}
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Color</legend>
          <div className="flex flex-wrap gap-1">
            {BRAND_COLORS.map((color) => (
              <label
                key={color.label}
                title={color.label}
                className="cursor-pointer rounded-full border-2 border-transparent p-1 has-checked:border-ink has-focus-visible:outline-2"
              >
                <input
                  type="radio"
                  name="color"
                  aria-label={color.label}
                  className="sr-only"
                  checked={color.value === draft.color}
                  onChange={() => update({ color: color.value })}
                />
                <span
                  className="block size-9 rounded-full border border-white/20"
                  style={{ backgroundColor: receiptColor(color.value) }}
                />
              </label>
            ))}
          </div>
        </fieldset>
        <FieldFrame
          id="mensaje"
          label="Mensaje para tu cliente"
          optional
          hint={`${draft.message.length} de ${BRAND_MESSAGE_MAX}`}
        >
          <textarea
            id="mensaje"
            rows={3}
            maxLength={BRAND_MESSAGE_MAX}
            value={draft.message}
            placeholder="Entregamos de lunes a sábado"
            onChange={(event) => update({ message: event.target.value })}
            className="w-full rounded-xl border border-control bg-surface px-3.5 py-2.5 text-base placeholder:text-ink-muted"
          />
        </FieldFrame>
        <Button
          disabled={save.isPending || uploading || isSameBrand(draft, saved)}
          onClick={() => save.mutate(draft, { onSuccess: setDraft })}
        >
          {save.isPending ? "Guardando…" : "Guardar marca"}
        </Button>
      </div>
      <div className="grid content-start justify-items-center">
        <BrandReceiptPreview storeName={storeName} brand={draft} />
      </div>
    </div>
  );
}
