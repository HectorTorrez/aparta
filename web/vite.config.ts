import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

const fromHere = (path: string) =>
  fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@domain": fromHere("../src/domain"),
      "@utils": fromHere("../src/utils"),
      "@queries": fromHere("../src/queries"),
      "@": fromHere("./src"),
    },
  },
  server: { fs: { allow: [fromHere("."), fromHere("../src")] } },
  plugins: [tailwindcss(), tanstackStart(), nitro(), viteReact()],
});
