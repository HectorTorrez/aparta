import type { QueryClient } from "@tanstack/react-query";
import { TanStackDevtools } from "@tanstack/react-devtools";
import { ReactQueryDevtoolsPanel } from "@tanstack/react-query-devtools";
import {
  createRootRouteWithContext,
  HeadContent,
  Outlet,
  ScriptOnce,
  Scripts,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";
import { followSystemTheme, themeScript } from "@/features/theme/theme";
import styles from "@/styles.css?url";
import latinFont from "@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2?url";

const DEVTOOLS = [
  { name: "Router", render: <TanStackRouterDevtoolsPanel /> },
  { name: "Query", render: <ReactQueryDevtoolsPanel /> },
];

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        content:
          "width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content",
      },
      { title: "Aparta" },
      {
        name: "description",
        content:
          "Aparta lleva la cuenta de los apartados, abonos y clientes de tu negocio.",
      },
      { name: "color-scheme", content: "light dark" },
      {
        name: "theme-color",
        media: "(prefers-color-scheme: light)",
        content: "#f5f5f7",
      },
      {
        name: "theme-color",
        media: "(prefers-color-scheme: dark)",
        content: "#0b0b0d",
      },
    ],
    links: [
      {
        rel: "preload",
        href: latinFont,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      { rel: "stylesheet", href: styles },
      { rel: "icon", href: "/icon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/icon.png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
    ],
  }),
  shellComponent: Document,
  component: Root,
});

function Root() {
  useEffect(followSystemTheme, []);
  return (
    <>
      <Outlet />
      <Toaster mobileOffset={{ bottom: 96 }} />
    </>
  );
}

function Document({ children }: { children: ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <HeadContent />
        <ScriptOnce>{themeScript}</ScriptOnce>
      </head>
      <body>
        {children}
        {import.meta.env.DEV && <TanStackDevtools plugins={DEVTOOLS} />}
        <Scripts />
      </body>
    </html>
  );
}
