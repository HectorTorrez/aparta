import { cn } from "cn";
import { PRODUCT_IMAGES_MAX } from "@domain/limits";
import { productCategories } from "@domain/products";
import { createProduct } from "@domain/store";
import { validateProduct, validateProductFields } from "@domain/validation";
import { createFileRoute } from "@tanstack/react-router";
import { thumbnailUrl } from "@utils/images";
import { sanitizeDecimalInput, sanitizeIntegerInput } from "@utils/numbers";
import { ImagePlus, X } from "lucide-react";
import { useMemo, useState } from "react";
import {
  fieldErrors,
  Form,
  revalidateAfterSubmit,
  useAppForm,
} from "@/components/form";
import { BackLink } from "@/components/BackLink";
import { PageHeader } from "@/components/display";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FieldError, FieldLegend, FieldSet } from "@/components/ui/field";
import { errorMessage } from "@/lib/errors";
import { notify } from "@/lib/toast";
import { usePhotoUpload } from "@/queries/billing";
import { useCreateProduct, useProducts } from "@/queries/products";

export const Route = createFileRoute("/_panel/productos/nuevo")({
  head: () => ({ meta: [{ title: "Agregar producto" }] }),
  component: NewProduct,
});

function NewProduct() {
  const products = useProducts();
  const categories = useMemo(() => productCategories(products), [products]);
  const navigate = Route.useNavigate();
  const create = useCreateProduct();
  const form = useAppForm({
    defaultValues: {
      name: "",
      price: "",
      category: "",
      stock: "1",
      image: "",
      images: [] as string[],
    },
    validationLogic: revalidateAfterSubmit,
    validators: {
      onDynamic: ({ value }) => fieldErrors(validateProductFields(value)),
    },
    onSubmit: async ({ value }) => {
      const valid = validateProduct(value);
      if (!valid.ok) {
        notify(valid.error, "error");
        return;
      }
      try {
        await create.mutateAsync(createProduct(valid.value, Date.now()));
      } catch {
        return;
      }
      notify("Producto guardado.");
      await navigate({ to: "/productos", replace: true });
    },
  });
  return (
    <div className="mx-auto max-w-xl">
      <BackLink to="/productos">Productos</BackLink>
      <PageHeader title="Agregar producto" />
      <Card>
        <CardContent>
          <Form onSubmit={form.handleSubmit}>
            <form.AppField name="images">
              {(field) => (
                <form.Subscribe
                  selector={(state) => state.fieldMeta.image?.errors[0]}
                >
                  {(error) => (
                    <PhotosField
                      photos={field.state.value}
                      error={error as string | undefined}
                      onChange={(photos) => field.handleChange(photos)}
                    />
                  )}
                </form.Subscribe>
              )}
            </form.AppField>
            <form.AppField name="image">{() => null}</form.AppField>
            <form.AppField name="name">
              {(field) => (
                <field.TextField
                  label="Nombre"
                  placeholder="Sombrero de palma"
                />
              )}
            </form.AppField>
            <div className="grid gap-5 sm:grid-cols-2">
              <form.AppField name="price">
                {(field) => (
                  <field.TextField
                    label="Precio en dólares"
                    inputMode="decimal"
                    placeholder="0.00"
                    clean={sanitizeDecimalInput}
                  />
                )}
              </form.AppField>
              <form.AppField name="stock">
                {(field) => (
                  <field.TextField
                    label="Cantidad disponible"
                    inputMode="numeric"
                    clean={sanitizeIntegerInput}
                  />
                )}
              </form.AppField>
            </div>
            <form.AppField name="category">
              {(field) => (
                <field.TextField
                  label="Categoría"
                  optional
                  placeholder="Otros"
                  list="categorias"
                />
              )}
            </form.AppField>
            <datalist id="categorias">
              {categories.map((category) => (
                <option key={category} value={category} />
              ))}
            </datalist>
            <form.AppForm>
              <form.SubmitButton
                label="Guardar producto"
                busyLabel="Guardando…"
              />
            </form.AppForm>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}

function PhotosField({
  photos,
  error,
  onChange,
}: {
  photos: string[];
  error?: string;
  onChange: (photos: string[]) => void;
}) {
  const upload = usePhotoUpload();
  const [uploading, setUploading] = useState(false);
  const addPhotos = async (files: File[]) => {
    setUploading(true);
    try {
      const added = await Promise.all(
        files.slice(0, PRODUCT_IMAGES_MAX - photos.length).map(upload),
      );
      onChange([...photos, ...added]);
    } catch (cause) {
      notify(errorMessage(cause, "No pudimos subir la foto."), "error");
    } finally {
      setUploading(false);
    }
  };
  return (
    <FieldSet className="gap-2">
      <FieldLegend variant="label">
        Fotos
        <span className="font-normal text-muted-foreground">
          {" "}
          (hasta {PRODUCT_IMAGES_MAX})
        </span>
      </FieldLegend>
      <div className="flex flex-wrap gap-3">
        {photos.map((photo, index) => (
          <div key={photo} className="relative">
            <img
              src={thumbnailUrl(photo, 320)}
              alt={`Foto ${index + 1}`}
              className="size-24 rounded-xl object-cover"
            />
            <Button
              size="icon-xs"
              aria-label={`Quitar foto ${index + 1}`}
              onClick={() => onChange(photos.filter((item) => item !== photo))}
              className="absolute -top-2 -right-2 size-8 rounded-full"
            >
              <X />
            </Button>
          </div>
        ))}
        {photos.length < PRODUCT_IMAGES_MAX && (
          <label
            className={cn(
              "grid size-24 cursor-pointer place-items-center content-center gap-1 rounded-xl border border-dashed text-sm font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2",
              error
                ? "border-destructive text-destructive"
                : "border-input hover:bg-muted",
              uploading && "pointer-events-none opacity-60",
            )}
          >
            <ImagePlus size={22} aria-hidden />
            {uploading ? "Subiendo…" : "Agregar"}
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={uploading}
              className="sr-only"
              onChange={(event) => {
                const files = [...(event.target.files ?? [])];
                event.target.value = "";
                if (files.length > 0) void addPhotos(files);
              }}
            />
          </label>
        )}
      </div>
      {error && <FieldError>Agrega al menos una foto.</FieldError>}
    </FieldSet>
  );
}
