import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";

const directory = "src/components/arc";

test("los componentes de Arc conservan su licencia MIT", () => {
  const license = readFileSync(`${directory}/LICENSE`, "utf8");
  assert.match(license, /Copyright \(c\) 2026 Elia Kuratli/);
  assert.match(license, /Permission is hereby granted, free of charge/);
});

test("los componentes de Arc toman colores y fuentes del tema de Aparta", () => {
  const theme = readFileSync(`${directory}/theme.ts`, "utf8");
  assert.match(theme, /from "\.\.\/\.\.\/state\/ThemeProvider"/);
  for (const name of readdirSync(directory).filter((file) =>
    file.endsWith(".tsx"),
  ))
    assert.doesNotMatch(
      readFileSync(`${directory}/${name}`, "utf8"),
      /ThemeContext|Inter_/,
      name,
    );
});
