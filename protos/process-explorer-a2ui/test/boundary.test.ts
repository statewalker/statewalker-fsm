// PROTOTYPE the one dependency rule between the folders: src/ (engine, debugger, A2UI, view) knows
// no process; src-processes/ depends on src/, never the reverse.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { test } from "vitest";

const root = resolve(import.meta.dirname, "..");
const src = join(root, "src");

test("nothing under src/ imports from outside src/ but packages", () => {
  const offenders: string[] = [];
  for (const file of readdirSync(src, { recursive: true, encoding: "utf8" })) {
    if (!/\.(ts|tsx)$/.test(file)) continue;
    const path = join(src, file);
    for (const [, spec] of readFileSync(path, "utf8").matchAll(
      /(?:from|import)\s*\(?\s*["']([^"']+)["']/g,
    )) {
      const target = spec.startsWith(".")
        ? resolve(dirname(path), spec)
        : spec.startsWith("@/")
          ? join(src, spec.slice(2))
          : undefined;
      if (target && relative(src, target).startsWith("..")) offenders.push(`${file} → ${spec}`);
    }
  }
  assert.deepEqual(offenders, []);
});
