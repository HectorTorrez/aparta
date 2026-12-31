import { cn } from "cn";
import { ShieldCheck, Smartphone, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ButtonLink";
import { Wordmark } from "@/components/display";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { BrandDemo } from "./BrandDemo";
import { QUESTIONS } from "./content";
import { LandingNav } from "./LandingNav";
import { PanelPreview } from "./PanelPreview";
import { PaymentDemo } from "./PaymentDemo";
import { Pricing } from "./Pricing";
import { Steps } from "./Steps";

function Band({
  id,
  raised,
  children,
}: {
  id?: string;
  raised?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className={cn(
        "scroll-mt-16 py-18 sm:py-28",
        raised && "bg-secondary dark:bg-[#131316]",
      )}
    >
      <div className="mx-auto max-w-6xl px-5">{children}</div>
    </section>
  );
}

function BandTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-3xl font-bold tracking-tight sm:text-5xl">
      {children}
    </h2>
  );
}

function Hero() {
  return (
    <header className="dark bg-[#17171a] text-foreground">
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pt-12 pb-20 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pt-20 lg:pb-28">
        <div>
          <h1 className="text-[2.75rem] leading-[1.04] font-bold tracking-tight sm:text-6xl lg:text-7xl">
            Lleva la cuenta de tus apartados
          </h1>
          <p className="mt-6 text-lg text-white/80 sm:text-xl">
            Registra abonos, revisa cuánto te deben y envía el saldo a tus
            clientes por WhatsApp.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <ButtonLink to="/register" size="lg">
              Crear cuenta gratis
            </ButtonLink>
            <Button variant="ghost" size="lg" asChild>
              <a href="#precios">Ver precios</a>
            </Button>
          </div>
        </div>
        <PaymentDemo />
      </div>
    </header>
  );
}

function TrustStrip() {
  const items = [
    { icon: Smartphone, text: "Funciona en web, iOS y Android" },
    { icon: ShieldCheck, text: "Pagos seguros con Wompi, sin cobros automáticos" },
    { icon: Sparkles, text: "Ideal para boutiques, joyerías, zapaterías y tiendas en WhatsApp" },
  ];
  return (
    <div className="border-b border-border/60 bg-background">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-5 py-5 text-sm text-muted-foreground">
        {items.map(({ icon: Icon, text }) => (
          <p key={text} className="flex items-center gap-2 font-medium">
            <Icon size={16} aria-hidden className="shrink-0 text-foreground" />
            <span>{text}</span>
          </p>
        ))}
      </div>
    </div>
  );
}

function PanelBand() {
  return (
    <Band>
      <BandTitle>Mira cuánto te deben y qué falta entregar</BandTitle>
      <div className="mt-10">
        <PanelPreview />
      </div>
    </Band>
  );
}

function Questions() {
  return (
    <Band id="preguntas">
      <div className="grid gap-8 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
        <BandTitle>Preguntas</BandTitle>
        <Accordion
          type="single"
          collapsible
          className="border-y border-input/40"
        >
          {QUESTIONS.map((item) => (
            <AccordionItem
              key={item.question}
              value={item.question}
              className="border-input/40"
            >
              <AccordionTrigger>{item.question}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                {item.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </Band>
  );
}

function Closing() {
  return (
    <footer className="dark bg-[#17171a] text-foreground">
      <div className="mx-auto max-w-6xl px-5 pt-20 pb-8 sm:pt-28">
        <div className="flex flex-col items-start gap-8 lg:flex-row lg:items-end lg:justify-between">
          <h2 className="text-4xl leading-[1.08] font-bold tracking-tight sm:text-6xl">
            Crea tu primer apartado
          </h2>
          <ButtonLink to="/register" size="lg">
            Crear cuenta gratis
          </ButtonLink>
        </div>
        <div className="mt-20 flex flex-wrap items-center justify-between gap-4 border-t border-white/12 pt-6">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Wordmark />
            <span className="text-sm text-muted-foreground">
              © 2026 Aparta · soporte@aparta.app
            </span>
          </div>
          <div className="-mx-4 flex flex-wrap">
            <ButtonLink
              to="/login"
              variant="link"
              className="text-muted-foreground"
            >
              Iniciar sesión
            </ButtonLink>
            <ButtonLink
              to="/soporte"
              variant="link"
              className="text-muted-foreground"
            >
              Soporte
            </ButtonLink>
            <ButtonLink
              to="/terminos"
              variant="link"
              className="text-muted-foreground"
            >
              Términos
            </ButtonLink>
            <ButtonLink
              to="/privacy-policy"
              variant="link"
              className="text-muted-foreground"
            >
              Privacidad
            </ButtonLink>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function Landing() {
  return (
    <>
      <LandingNav />
      <Hero />
      <TrustStrip />
      <main>
        <PanelBand />
        <Band id="como-funciona" raised>
          <BandTitle>Cómo funciona</BandTitle>
          <Steps />
        </Band>
        <Band id="tu-marca">
          <BrandDemo />
        </Band>
        <Band id="precios" raised>
          <BandTitle>Precios</BandTitle>
          <Pricing />
        </Band>
        <Questions />
      </main>
      <Closing />
    </>
  );
}
