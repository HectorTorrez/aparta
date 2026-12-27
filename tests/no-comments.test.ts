import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import ts from "typescript";

const roots = ["app", "src", "tests", "scripts", "web/src", "web/tests"];
const generatedFile = /\.gen\.ts$/;
const sourceFile = /\.(c|m)?(j|t)sx?$/;

function listFiles(directory: string): string[] {
  let entries;
  try {
    entries = readdirSync(directory, { withFileTypes: true });
  } catch {
    return [];
  }
  return entries.flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return listFiles(path);
    return sourceFile.test(entry.name) && !generatedFile.test(entry.name)
      ? [path]
      : [];
  });
}

export function findComments(path: string, text: string) {
  const file = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
  const found = new Map<number, string>();
  const collect = (ranges: ts.CommentRange[] | undefined) => {
    for (const range of ranges ?? [])
      found.set(range.pos, text.slice(range.pos, range.end));
  };
  const visit = (node: ts.Node) => {
    if (
      node.kind >= ts.SyntaxKind.FirstToken &&
      node.kind <= ts.SyntaxKind.LastToken
    ) {
      collect(ts.getLeadingCommentRanges(text, node.pos));
      collect(ts.getTrailingCommentRanges(text, node.end));
    }
    if (ts.isJsxText(node)) return;
    node.getChildren(file).forEach(visit);
  };
  visit(file);
  collect(ts.getLeadingCommentRanges(text, file.endOfFileToken.pos));
  return [...found.entries()].map(([pos, comment]) => ({
    line: file.getLineAndCharacterOfPosition(pos).line + 1,
    comment,
  }));
}

test("el detector encuentra comentarios de línea, bloque y JSX, pero no URLs ni regex", () => {
  const sample = [
    'const url = "https://example.com"; // nota',
    "const pattern = /^https?:\\/\\//;",
    "/* bloque */",
    "const view = <View>{/* jsx */}</View>;",
  ].join("\n");
  assert.deepEqual(
    findComments("sample.tsx", sample).map((item) => item.comment),
    ["// nota", "/* bloque */", "/* jsx */"],
  );
});

test("el código del proyecto no tiene comentarios", () => {
  const files = ["index.ts", ...roots.flatMap(listFiles)];
  const offenders = files.flatMap((path) =>
    findComments(path, readFileSync(path, "utf8")).map(
      ({ line, comment }) => `${path}:${line} ${comment.split("\n")[0]}`,
    ),
  );
  assert.deepEqual(offenders, []);
});
