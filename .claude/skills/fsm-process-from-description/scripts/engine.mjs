// The engine's chart and table functions for the layer checks (routes.mjs, cases.mjs, paths-needed.mjs), with no run:
// normalizeChart, compileTable, chartVariableSchemas, tableContext, evaluateTable from the package's sources, bundled
// once by the CLI's own bundler into <cache>/engine.mjs (the sources read workspace packages through their `source`
// export condition, which only a bundle resolves).
//   FSM_CLI: the CLI (packages/fsm.process/scripts/cli.mjs; the sources are its ../src). ENGINE_CACHE: the folder for
//   the bundle (check.sh passes <work>/.home/_cli; default: the CLI package's tmp/layers).
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

export async function loadEngine() {
  const cli = resolve(
    process.env.FSM_CLI ?? join(here, "../../../../packages/fsm.process/scripts/cli.mjs"),
  );
  const src = resolve(dirname(cli), "../src/definitions");
  if (!existsSync(join(src, "event-tables.ts")))
    throw new Error(
      `engine sources not found beside the CLI (${src}): set FSM_CLI to the package's scripts/cli.mjs`,
    );
  const cache = resolve(process.env.ENGINE_CACHE ?? join(dirname(cli), "../tmp/layers"));
  const out = join(cache, "engine.mjs");
  const newest = Math.max(
    statSync(join(src, "event-tables.ts")).mtimeMs,
    statSync(join(src, "index.ts")).mtimeMs,
  );
  const entry = join(cache, "engine-entry.ts");
  // evaluateEntry: cases.mjs walks routes (smoke.mjs's walker) for the data each route leaves at a leaf
  const text = [
    `export { normalizeChart, compileTable, chartVariableSchemas } from ${JSON.stringify(join(src, "index.ts"))};`,
    `export { evaluateTable, evaluateEntry, tableContext } from ${JSON.stringify(join(src, "event-tables.ts"))};`,
    "",
  ].join("\n");
  if (
    !existsSync(out) ||
    statSync(out).mtimeMs < newest ||
    !existsSync(entry) ||
    readFileSync(entry, "utf8") !== text
  ) {
    mkdirSync(cache, { recursive: true });
    writeFileSync(entry, text);
    const { bundleCli } = await import(pathToFileURL(cli).href);
    await bundleCli(out, entry);
  }
  return import(pathToFileURL(out).href);
}
