import { PRO_FEATURES, PRO_PRICING, type BillingCycle } from "@domain/plans";
import { useState } from "react";
import { ButtonLink } from "@/components/ButtonLink";
import { MoneyAmount } from "@/components/display";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FeatureList } from "@/features/pro/FeatureList";
import { PlanPrice } from "@/features/pro/PlanPrice";
import { rememberProIntent } from "@/lib/browser";

const FREE_FEATURES = PRO_FEATURES.filter((feature) => feature.freeIncluded);
const PAID_FEATURES = PRO_FEATURES.filter((feature) => !feature.freeIncluded);

const PLAN_CARD = "text-base sm:[--card-spacing:--spacing(8)]";
const PLAN_FOOTER = "mt-auto border-0 bg-transparent pt-0";

export function Pricing() {
  const [cycle, setCycle] = useState<BillingCycle>("annual");
  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-2">
      <Card className={PLAN_CARD}>
        <CardHeader>
          <CardTitle role="heading" aria-level={3} className="text-2xl">
            Gratis
          </CardTitle>
          <CardDescription className="text-base">
            Para empezar y llevar tus apartados al día.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
          <MoneyAmount value={0} className="text-5xl" />
          <FeatureList features={FREE_FEATURES} />
        </CardContent>
        <CardFooter className={PLAN_FOOTER}>
          <ButtonLink
            to="/register"
            variant="secondary"
            size="lg"
            className="w-full"
          >
            Crear cuenta gratis
          </ButtonLink>
        </CardFooter>
      </Card>
      <Card className={`dark bg-[#17171a] ${PLAN_CARD}`}>
        <CardHeader>
          <CardTitle role="heading" aria-level={3} className="text-2xl">
            Pro
          </CardTitle>
          <CardDescription className="text-base">
            Para cerrar el mes en minutos y llevar control en Excel.
          </CardDescription>
          <CardAction>
            <Badge variant="secondary">Sin renovación automática</Badge>
          </CardAction>
        </CardHeader>
        <CardContent className="grid gap-6">
          <PlanPrice cycle={cycle} onChange={setCycle} />
          <p className="font-semibold">Todo lo del plan gratis y:</p>
          <FeatureList features={PAID_FEATURES} />
        </CardContent>
        <CardFooter className={PLAN_FOOTER}>
          <ButtonLink
            to="/register"
            size="lg"
            className="w-full"
            onClick={rememberProIntent}
          >
            Probar {PRO_PRICING.trialDays} días gratis
          </ButtonLink>
        </CardFooter>
      </Card>
    </div>
  );
}
