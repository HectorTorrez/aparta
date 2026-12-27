import { receiptColor, type StoreBrand } from "@domain/brand";
import { initials } from "@utils/format";
import { thumbnailUrl } from "@utils/images";

export function BrandReceiptPreview({
  storeName,
  brand,
}: {
  storeName: string;
  brand: StoreBrand;
}) {
  const backgroundColor = receiptColor(brand.color);
  return (
    <figure
      aria-label="Ejemplo del enlace que recibe tu cliente"
      className="grid w-full max-w-90 gap-3.5 rounded-3xl bg-[#f5f5f7] p-4.5 text-[#17171a] ring-1 ring-black/8"
    >
      <div className="flex items-center gap-3">
        {brand.logoUrl ? (
          <img
            src={thumbnailUrl(brand.logoUrl, 160)}
            alt=""
            className="size-12 rounded-xl object-cover"
          />
        ) : (
          <span
            className="grid size-12 shrink-0 place-items-center rounded-xl font-bold text-white transition-colors duration-500"
            style={{ backgroundColor }}
          >
            {initials(storeName)}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate font-bold">{storeName}</p>
          <p className="text-sm text-[#5b5b64]">Apartado de Lucía Pérez</p>
        </div>
      </div>
      <div className="rounded-2xl p-4.5 text-white transition-colors duration-500" style={{ backgroundColor }}>
        <p className="text-[0.9375rem] font-semibold">Bolso de cuero</p>
        <p className="mt-2 text-3xl font-bold tracking-tight">$20.00</p>
        <p className="text-sm text-white/85">Pagado $45.00 de $65.00</p>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/25">
          <div className="h-full w-[69%] bg-white" />
        </div>
      </div>
      {brand.message.trim() && (
        <p className="rounded-2xl bg-white p-3.5 text-sm break-words">
          {brand.message}
        </p>
      )}
    </figure>
  );
}
