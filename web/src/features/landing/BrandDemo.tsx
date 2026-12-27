import { STORE_NAME_MAX } from "@domain/limits";
import { useState } from "react";
import { FieldFrame } from "@/components/form";
import { Input } from "@/components/ui/input";
import { BrandReceiptPreview } from "@/features/pro/BrandReceiptPreview";
import { ColorSwatches } from "@/features/pro/ColorSwatches";
import { DEMO_STORE, SAMPLE_BRAND } from "./content";

export function BrandDemo() {
  const [storeName, setStoreName] = useState("");
  const [color, setColor] = useState(SAMPLE_BRAND.color);
  return (
    <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
      <div>
        <h2 className="text-3xl font-bold tracking-tight sm:text-5xl">
          Tu cliente ve tu tienda
        </h2>
        <p className="mt-4 max-w-lg text-lg text-muted-foreground">
          Con Pro, el enlace del apartado lleva tu logo, tu color y un mensaje
          tuyo. Tu cliente lo abre sin instalar nada.
        </p>
        <div className="mt-8 grid max-w-sm gap-6">
          <FieldFrame
            id="demo-tienda"
            label="Prueba con el nombre de tu tienda"
          >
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
