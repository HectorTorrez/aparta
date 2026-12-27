import { PRO_FEATURES, PRO_PRICING, type BillingCycle } from "@domain/plans";
import { Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { ButtonLink, cx } from "@/components/ui";
import { BrandReceiptPreview } from "@/features/pro/BrandReceiptPreview";
import { FeatureList } from "@/features/pro/FeatureList";
import { PlanPrice } from "@/features/pro/PlanPrice";
import { rememberProIntent } from "@/lib/browser";
import { HERO_CARDS, QUESTIONS, SAMPLE_BRAND, STEPS } from "./content";

const FREE_FEATURES = PRO_FEATURES.filter((feature) => feature.freeIncluded);
const PAID_FEATURES = PRO_FEATURES.filter((feature) => !feature.freeIncluded);

function Band({
  id,
  wash,
  children,
}: {
  id?: string;
  wash?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className={cx("scroll-mt-4 py-16 sm:py-24", wash && "bg-wash")}
    >
      <div className="mx-auto max-w-6xl px-5">{children}</div>
    </section>
  );
}

function BandTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{children}</h2>
  );
}

function HeroCards() {
  return (
    <div aria-hidden className="relative h-73">
      {HERO_CARDS.map((card, index) => (
        <div
          key={card.client}
          className="absolute inset-x-0 h-31 rounded-3xl p-5 text-white shadow-[0_-4px_18px_rgb(0_0_0/0.35)]"
          style={{ top: index * 84, backgroundColor: card.color }}
        >
          <div className="flex justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold">{card.client}</p>
              <p className="truncate text-sm text-white/80">{card.product}</p>
            </div>
            <div className="text-right">
              <p className="text-xl font-bold tabular-nums">{card.owed}</p>
              <p className="text-sm text-white/80">por pagar</p>
            </div>
          </div>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/25">
            <div
              className="h-full rounded-full bg-white"
              style={{ width: `${card.ratio * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function Hero() {
  return (
    <header className="bg-[#17171a] text-white">
      <div className="mx-auto max-w-6xl px-5">
        <nav className="flex items-center justify-between py-5">
          <span className="text-3xl font-bold tracking-tighter">aparta</span>
          <Link
            to="/login"
            className="-mr-2 rounded-lg px-2 py-3 font-semibold outline-white hover:underline"
          >
            Iniciar sesión
          </Link>
        </nav>
        <div className="grid items-center gap-12 pt-8 pb-20 lg:grid-cols-2 lg:gap-16 lg:pt-16 lg:pb-28">
          <div>
            <h1 className="text-4xl leading-[1.08] font-bold tracking-tight sm:text-6xl">
              La cuenta de tus apartados, siempre al día
            </h1>
            <p className="mt-5 max-w-lg text-lg text-white/85">
              Registra abonos, revisa cuánto te deben y envía el saldo a tus
              clientes por WhatsApp.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <ButtonLink
                to="/register"
                variant="inverse"
                className="px-6 outline-white"
              >
                Crear cuenta gratis
              </ButtonLink>
              <a
                href="#precios"
                className="rounded-lg px-2 py-3 font-semibold outline-white hover:underline"
              >
                Ver precios
              </a>
            </div>
          </div>
          <HeroCards />
        </div>
      </div>
    </header>
  );
}

function Pricing() {
  const [cycle, setCycle] = useState<BillingCycle>("annual");
  return (
    <Band id="precios">
      <BandTitle>Precios</BandTitle>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <article className="flex flex-col gap-6 rounded-3xl border border-line bg-surface p-6 sm:p-8">
          <h3 className="text-2xl font-bold tracking-tight">Gratis</h3>
          <p className="text-ink-soft">
            Todo para llevar tus apartados, sin fecha de vencimiento.
          </p>
          <FeatureList features={FREE_FEATURES} />
          <ButtonLink to="/register" variant="secondary" className="mt-auto">
            Crear cuenta gratis
          </ButtonLink>
        </article>
        <article className="flex flex-col gap-6 rounded-3xl border-2 border-ink bg-surface p-6 sm:p-8">
          <h3 className="text-2xl font-bold tracking-tight">Pro</h3>
          <PlanPrice cycle={cycle} onChange={setCycle} />
          <p className="font-semibold">Todo lo gratis, y además:</p>
          <FeatureList features={PAID_FEATURES} />
          <ButtonLink
            to="/register"
            className="mt-auto"
            onClick={rememberProIntent}
          >
            Probar {PRO_PRICING.trialDays} días gratis
          </ButtonLink>
        </article>
      </div>
    </Band>
  );
}

export function Landing() {
  return (
    <>
      <Hero />
      <main>
        <Band>
          <BandTitle>Del anticipo a la entrega</BandTitle>
          <ol className="mt-8 grid gap-8 md:grid-cols-3">
            {STEPS.map((step) => (
              <li key={step.title} className="border-t-2 border-ink pt-4">
                <h3 className="text-lg font-semibold">{step.title}</h3>
                <p className="mt-1.5 text-ink-soft">{step.body}</p>
              </li>
            ))}
          </ol>
        </Band>
        <Band wash>
          <div className="grid items-center gap-10 md:grid-cols-2">
            <div>
              <BandTitle>Tu cliente ve tu tienda</BandTitle>
              <p className="mt-4 max-w-lg text-ink-soft">
                Con Pro, el enlace del apartado lleva tu logo, tu color y un
                mensaje tuyo. Tu cliente lo abre sin instalar nada.
              </p>
            </div>
            <div className="grid justify-items-center">
              <BrandReceiptPreview
                storeName="Tienda Aurora"
                brand={SAMPLE_BRAND}
              />
            </div>
          </div>
        </Band>
        <Pricing />
        <Band wash>
          <BandTitle>Preguntas</BandTitle>
          <dl className="mt-8 grid gap-x-12 gap-y-8 md:grid-cols-2">
            {QUESTIONS.map((item) => (
              <div key={item.question}>
                <dt className="text-lg font-semibold">{item.question}</dt>
                <dd className="mt-1.5 text-ink-soft">{item.answer}</dd>
              </div>
            ))}
          </dl>
        </Band>
      </main>
      <footer className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-8">
        <span className="text-xl font-bold tracking-tighter">aparta</span>
        <Link
          to="/privacy-policy"
          className="py-2.5 text-[0.9375rem] text-ink-soft hover:underline"
        >
          Política de privacidad
        </Link>
      </footer>
    </>
  );
}
