// Text decoding has one definition, `utf8Text`/`utf8Decode`/`utf8Lines` in src/core/extents.ts
// (statewalker-fsm#273): a module-level streaming TextDecoder shared by reads in flight mixed one
// file's bytes into another's text. This guard fails when any other module makes a decoder again.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "../..");
const SRC = join(ROOT, "src");
const HOME = "src/core/extents.ts";

function* sources(dir: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* sources(path);
    else if (/\.(ts|tsx)$/.test(entry.name)) yield path;
  }
}

/** The lines of `src` that make a TextDecoder or decode in streaming mode, outside extents.ts. */
function offenders(): string[] {
  const out: string[] = [];
  for (const path of sources(SRC)) {
    const rel = relative(ROOT, path);
    if (rel === HOME) continue;
    readFileSync(path, "utf8")
      .split("\n")
      .forEach((line, i) => {
        if (/\bTextDecoder\b/.test(line) || /stream:\s*true/.test(line)) {
          out.push(`${rel}:${i + 1}: ${line.trim()}`);
        }
      });
  }
  return out;
}

it("no module but src/core/extents.ts makes a TextDecoder or decodes in streaming mode", () => {
  expect(offenders()).toEqual([]);
});
