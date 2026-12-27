import { Link } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import { ButtonLink } from "@/components/ButtonLink";
import { Wordmark } from "@/components/display";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const SECTIONS = [
  { href: "#como-funciona", label: "Cómo funciona" },
  { href: "#tu-marca", label: "Tu marca" },
  { href: "#precios", label: "Precios" },
  { href: "#preguntas", label: "Preguntas" },
];

function MobileMenu() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label="Abrir menú"
          className="md:hidden"
        >
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent className="dark">
        <SheetHeader>
          <SheetTitle>
            <Wordmark />
          </SheetTitle>
          <SheetDescription className="sr-only">
            Secciones de la página
          </SheetDescription>
        </SheetHeader>
        <nav aria-label="Secciones" className="grid px-2">
          {SECTIONS.map((section) => (
            <SheetClose key={section.href} asChild>
              <a
                href={section.href}
                className="rounded-lg px-3 py-3.5 text-lg font-semibold hover:bg-muted"
              >
                {section.label}
              </a>
            </SheetClose>
          ))}
        </nav>
        <div className="mt-auto grid gap-2 p-4">
          <ButtonLink to="/register" size="lg">
            Crear cuenta gratis
          </ButtonLink>
          <ButtonLink to="/login" size="lg" variant="secondary">
            Iniciar sesión
          </ButtonLink>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function LandingNav() {
  return (
    <div className="dark sticky top-0 z-40 border-b border-white/8 bg-[#17171a] text-foreground">
      <div className="mx-auto flex h-17 max-w-6xl items-center gap-2 px-5">
        <Link to="/" className="mr-auto rounded-md">
          <Wordmark className="text-3xl" />
        </Link>
        <nav aria-label="Secciones" className="hidden md:flex">
          {SECTIONS.map((section) => (
            <Button key={section.href} variant="ghost" asChild>
              <a href={section.href} className="text-muted-foreground">
                {section.label}
              </a>
            </Button>
          ))}
        </nav>
        <ButtonLink
          to="/login"
          variant="ghost"
          className="max-md:hidden md:ml-4"
        >
          Iniciar sesión
        </ButtonLink>
        <ButtonLink to="/register">Crear cuenta</ButtonLink>
        <MobileMenu />
      </div>
    </div>
  );
}
