import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import test from "node:test";

const IMPORT = /(?:from\s+|import\s+|import\()["']([^"']+)["']/g;
const SALES_COPY =
  /Aparta Pro|Wompi|wompi\.sv|PRO_PRICING|billing\/checkouts|d[ií]as gratis|SubscriptionSection|Suscripci[oó]n/;

const listRoutes = (directory: string): string[] =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return listRoutes(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });

function resolveImport(
  from: string,
  specifier: string,
  platform: string,
): string | null {
  const base = specifier.startsWith("@/")
    ? join("src", specifier.slice(2))
    : specifier.startsWith(".")
      ? normalize(join(dirname(from), specifier))
      : null;
  if (!base) return null;
  const extensions = [platform, "native", ""].flatMap((name) =>
    ["ts", "tsx"].map((type) => (name ? `.${name}.${type}` : `.${type}`)),
  );
  const candidates = [
    base,
    ...extensions.map((extension) => `${base}${extension}`),
    ...extensions.map((extension) => join(base, `index${extension}`)),
  ];
  return (
    candidates.find((path) => existsSync(path) && statSync(path).isFile()) ??
    null
  );
}

function reachableFiles(platform: string): Set<string> {
  const pending = listRoutes("app");
  const visited = new Set<string>();
  while (pending.length > 0) {
    const path = pending.pop();
    if (!path || visited.has(path)) continue;
    visited.add(path);
    for (const [, specifier] of readFileSync(path, "utf8").matchAll(IMPORT)) {
      const next = resolveImport(path, specifier, platform);
      if (next) pending.push(next);
    }
  }
  return visited;
}

for (const platform of ["ios", "android"]) {
  test(`la app de ${platform} no incluye precios, compras ni llamados a pagar`, () => {
    const files = reachableFiles(platform);
    assert.ok(files.has("src/features/profile/ProfileForm.tsx"));
    assert.ok(files.has("src/features/brand/BrandForm.tsx"));
    assert.deepEqual(
      [...files].filter((path) => SALES_COPY.test(readFileSync(path, "utf8"))),
      [],
    );
  });
}

test("el detector reconoce los textos de venta de la web", () => {
  for (const path of [
    "web/src/features/landing/content.ts",
    "web/src/routes/_panel/pro.tsx",
  ])
    assert.match(readFileSync(path, "utf8"), SALES_COPY);
});
