import { ScrollViewStyleReset } from "expo-router/html";
import type { PropsWithChildren } from "react";

const mobileNativeCss = `
html, body, #root {
  height: 100%;
  background-color: #F2F2F7;
  overscroll-behavior-y: none;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  -webkit-tap-highlight-color: transparent;
  -webkit-text-size-adjust: 100%;
}
@media (prefers-color-scheme: dark) {
  html, body, #root {
    background-color: #000000;
  }
}
a, button, input, select, textarea, [role="button"], [role="tab"], [role="radio"] {
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
@media (hover: hover) {
  [role="button"]:hover, [role="tab"]:hover, [role="radio"]:hover {
    cursor: pointer;
  }
}
`;

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="es">
      <head>
        <meta charSet="utf-8" />
        <meta name="referrer" content="no-referrer" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, viewport-fit=cover"
        />
        <meta name="theme-color" content="#F6F5F0" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: mobileNativeCss }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
