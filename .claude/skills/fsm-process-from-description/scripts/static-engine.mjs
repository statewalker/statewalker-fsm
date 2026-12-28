// The engine functions the static check (static.mjs) needs, with no run: engine.mjs's chart and table functions plus
// the library reader, validateLibrary (validate --strict in process) and the data-scope analysis (analyzeLibrary,
// docs/data-scopes.md), bundled once by the CLI's own bundler into <cache>/static-engine.mjs.
//   FSM_CLI: the CLI (packages/fsm.process/scripts/cli.mjs; the sources are its ../src). ENGINE_CACHE: the bundle's
//   folder (check.sh passes <work>/.home/_cli; default: the CLI package's tmp/layers).
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

const newestIn = (dir) => {
  let t = 0;
  for (const f of readdirSync(dir))
    if (f.endsWith(".ts")) t = Math.max(t, statSync(join(dir, f)).mtimeMs);
  return t;
};

export async function loadStaticEngine() {
  const cli = resolve(
    process.env.FSM_CLI ?? join(here, "../../../../packages/fsm.process/scripts/cli.mjs"),
  );
  const src = resolve(dirname(cli), "../src");
  const defs = join(src, "definitions");
  if (!existsSync(join(defs, "scopes.ts")))
    throw new Error(
      `engine sources not found beside the CLI (${defs}): set FSM_CLI to the package's scripts/cli.mjs`,
    );
  const cache = resolve(process.env.ENGINE_CACHE ?? join(dirname(cli), "../tmp/layers"));
  const out = join(cache, "static-engine.mjs");
  const entry = join(cache, "static-engine-entry.ts");
  const text = [
    `export { normalizeChart, compileTable, chartVariableSchemas, validateLibrary, analyzeLibrary, dataFlows, tableEvents } from ${JSON.stringify(join(defs, "index.ts"))};`,
    `export { evaluateTable, evaluateEntry, tableContext, fromCel } from ${JSON.stringify(join(defs, "event-tables.ts"))};`,
    `export { readLibrary } from ${JSON.stringify(join(src, "node", "library.ts"))};`,
    "",
  ].join("\n");
  const stale =
    !existsSync(out) ||
    !existsSync(entry) ||
    readFileSync(entry, "utf8") !== text ||
    statSync(out).mtimeMs <
      Math.max(newestIn(defs), statSync(join(src, "node", "library.ts")).mtimeMs);
  if (stale) {
    mkdirSync(cache, { recursive: true });
    writeFileSync(entry, text);
    const { bundleCli } = await import(pathToFileURL(cli).href);
    await bundleCli(out, entry);
  }
  return import(pathToFileURL(out).href);
}
