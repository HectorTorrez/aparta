import { STORE_NAME_MAX } from "@domain/limits";
import { useState } from "react";
import { FieldFrame } from "@/components/FieldFrame";
import { Input } from "@/components/ui/input";
import { BrandReceiptPreview } from "@/features/brand/BrandReceiptPreview";
import { ColorSwatches } from "@/features/brand/ColorSwatches";
import { DEMO_STORE, SAMPLE_BRAND } from "./content";

export function BrandDemo() {
  const [storeName, setStoreName] = useState("");
  const [color, setColor] = useState(SAMPLE_BRAND.color);
  return (
    <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
      <div>
        <h2 className="text-3xl font-bold tracking-tight sm:text-5xl">
          Pon tu marca en los enlaces
        </h2>
        <p className="mt-4 text-lg text-muted-foreground">
          Tu cliente consulta su saldo en una página con tu logo, tu color y un
          mensaje tuyo. Es gratis.
        </p>
        <div className="mt-8 grid max-w-sm gap-6">
          <FieldFrame id="demo-tienda" label="Nombre de tu negocio">
            <Input
              id="demo-tienda"
              value={storeName}
              maxLength={STORE_NAME_MAX}
              autoComplete="off"
              placeholder={DEMO_STORE}
              onChange={(event) => setStoreName(event.target.value)}
            />
          </FieldFrame>
          <ColorSwatches value={color} onChange={setColor} />
        </div>
      </div>
      <div className="grid justify-items-center">
        <BrandReceiptPreview
          storeName={storeName.trim() || DEMO_STORE}
          brand={{ ...SAMPLE_BRAND, color }}
        />
      </div>
    </div>
  );
}
