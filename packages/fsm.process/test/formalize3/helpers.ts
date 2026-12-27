import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  compile,
  loadModel,
} from "../../docs/from-description-to-run/formalize3/compiler/compile.ts";
import type { Model } from "../../docs/from-description-to-run/formalize3/compiler/model.ts";
import { type LibraryValidation, validateLibrary } from "../../src/definitions/index.ts";

const talkFile = fileURLToPath(
  new URL(
    "../../docs/from-description-to-run/formalize3/examples/talk/model.json",
    import.meta.url,
  ),
);

/** A fresh copy of the worked example's model (docs/…/formalize3/examples/talk). */
export function talkModel(): Model {
  const { model, problems } = loadModel(talkFile);
  if (!model || problems.length) throw new Error(`the talk example: ${problems.join("; ")}`);
  return model;
}

export type Compiled = Awaited<ReturnType<typeof compile>> & {
  /** What the engine's own validator says of the compiled library. */
  validation: LibraryValidation;
  /** A generated JSON file, parsed. */
  // biome-ignore lint/suspicious/noExplicitAny: generated JSON of any shape
  read(path: string): any;
  /** The generated paths by name. */
  // biome-ignore lint/suspicious/noExplicitAny: generated JSON of any shape
  paths: Record<string, any>;
};

let cache: string | undefined;
/** Removes the bundle of the engine's table functions the compiler's replay made. */
export function dropCache() {
  if (cache) rmSync(cache, { recursive: true, force: true });
  cache = undefined;
}

/** Compiles a model and validates the library with the engine, with nothing written but the cache. */
export async function compiled(model: Model): Promise<Compiled> {
  cache ??= mkdtempSync(join(tmpdir(), "formalize3-"));
  const out = await compile(model, cache, "source.md");
  const library = Object.fromEntries(
    Object.entries(out.files)
      .filter(([path]) => path.startsWith("processes/"))
      .map(([path, text]) => [path.slice("processes/".length), text]),
  );
  const read = (path: string) => JSON.parse(out.files[path]);
  const paths = Object.fromEntries(
    Object.keys(out.files)
      .filter((path) => path.startsWith("paths/"))
      .map((path) => [path.slice("paths/".length, -".json".length), read(path)]),
  );
  return { ...out, validation: validateLibrary(library), read, paths };
}

/** The leaf of a compiled chart with this key. */
// biome-ignore lint/suspicious/noExplicitAny: a chart as authored
export function leaf(chart: any, key: string): any {
  if (chart.key === key) return chart;
  for (const s of chart.states ?? []) {
    const found = leaf(s, key);
    if (found) return found;
  }
  return undefined;
}
