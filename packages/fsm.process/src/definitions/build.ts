import {
  type BundleManifest,
  definitionHash,
  type ProcessBundle,
  type Provenance,
} from "./bundle.ts";
import type { Bundler, BundlerProblem } from "./bundler.ts";
import { sha256Hex } from "./hash.ts";
import { BUNDLE_FORMAT } from "./manifest.ts";
import { migrationsExport, stepFileOf } from "./migrations.ts";
import { folderOf, isInCodeFolder } from "./source-layout.ts";
import type { BuildIssue, LibraryFiles, ParsedProcess } from "./types.ts";
import { validateLibrary } from "./validate.ts";

export type BuildOptions = {
  bundler: Bundler;
  /** Where the library comes from; each bundle records it with its own folder appended to `path`. */
  provenance?: Provenance;
};

export type BuildResult = {
  valid: boolean;
  issues: BuildIssue[];
  /** One bundle per process, sorted by name; empty unless the whole library is valid. */
  bundles: ProcessBundle[];
};

/** The name of the generated entry module inside a process folder. */
export const ENTRY_FILE = "__entry__.ts";

/**
 * The generated entry of a process's module: `triggers` (every export of `triggers/`),
 * `handlers` by layer (`handlers/<layer>/`), the states' exit handlers (`exits/`), the process's
 * cleanup kinds (`cleanups/`) and `scripted` stand-ins (`scripted/`).
 */
export function generateEntry(sources: Record<string, string>): string {
  const lines: string[] = [];
  const triggers: string[] = [];
  const scripted: string[] = [];
  const exits: string[] = [];
  const cleanups: string[] = [];
  const layers = new Map<string, string[]>();
  const steps = new Map<string, string>();
  Object.keys(sources)
    .sort()
    .forEach((path, i) => {
      const id = `m${i}`;
      const folder = folderOf(path);
      if (folder === "triggers") triggers.push(id);
      else if (folder === "scripted") scripted.push(id);
      else if (folder === "exits") exits.push(id);
      else if (folder === "cleanups") cleanups.push(id);
      else if (folder === "migrations") {
        const step = stepFileOf(path);
        if (step?.kind !== "code") return;
        steps.set(step.id, id);
      } else if (folder === "handlers") {
        const layer = path.split("/")[1];
        layers.set(layer, [...(layers.get(layer) ?? []), id]);
      } else return;
      lines.push(`import * as ${id} from "./${path}";`);
    });
  const spread = (ids: string[]) => `{ ${ids.map((id) => `...${id}`).join(", ")} }`;
  lines.push(`export const triggers = ${spread(triggers)};`);
  lines.push(
    `export const handlers = { ${[...layers]
      .map(([layer, ids]) => `${JSON.stringify(layer)}: ${spread(ids)}`)
      .join(", ")} };`,
  );
  lines.push(`export const exits = ${spread(exits)};`);
  lines.push(`export const cleanups = ${spread(cleanups)};`);
  lines.push(`export const scripted = ${spread(scripted)};`);
  // Only a process with migration steps' code has the export: the others' modules are unchanged.
  const migrations = migrationsExport(steps);
  if (migrations) lines.push(migrations);
  return `${lines.join("\n")}\n`;
}

/** Every file of the code folders: code, and the data files (`lib/data.json`) code may import. */
function bundledFiles(process: ParsedProcess): Record<string, string> {
  return Object.fromEntries(
    Object.entries(process.definitionFiles).filter(([path]) => isInCodeFolder(path)),
  );
}

async function bundleProcess(
  process: ParsedProcess,
  options: BuildOptions,
  /** The definition hash of each process it may spawn. */
  spawns: Record<string, string>,
): Promise<ProcessBundle | BundlerProblem[]> {
  let module: string;
  try {
    module = await options.bundler({
      entry: ENTRY_FILE,
      files: { ...bundledFiles(process), [ENTRY_FILE]: generateEntry(process.sources) },
    });
  } catch (e) {
    return (e as { problems?: BundlerProblem[] }).problems ?? [{ message: (e as Error).message }];
  }
  const inputs: Record<string, string> = {};
  for (const [path, text] of Object.entries(process.definitionFiles)) {
    inputs[path] = await sha256Hex(text);
  }
  const manifest: BundleManifest = {
    ...process.manifest,
    bundleFormat: BUNDLE_FORMAT,
    hash: "",
    inputs,
    spawns,
    ...(process.migrations.length ? { migrations: process.migrations } : {}),
  };
  if (options.provenance) {
    const base = options.provenance.path;
    manifest.provenance = {
      ...options.provenance,
      path: base ? `${base}/${process.name}` : process.name,
    };
  }
  const bundle: ProcessBundle = {
    manifest,
    chart: process.chart,
    prompts: process.prompts,
    module,
    ...(Object.keys(process.surfaces).length ? { surfaces: process.surfaces } : {}),
  };
  manifest.hash = await definitionHash(bundle);
  return bundle;
}

/**
 * Builds a process library: validates all of it ({@link validateLibrary}), then bundles each
 * process (chart, prompts, one ES module) with its definition hash. Portable: the bundler is a
 * port. Any error, in validation or bundling, leaves `bundles` empty.
 */
export async function buildLibrary(
  files: LibraryFiles,
  options: BuildOptions,
): Promise<BuildResult> {
  const validation = validateLibrary(files);
  if (!validation.valid) return { valid: false, issues: validation.issues, bundles: [] };
  const issues = [...validation.issues];
  const bundles: ProcessBundle[] = [];
  // Children first (the validation rejected spawn cycles), so each parent pins their hashes.
  const hashes = new Map<string, string>();
  const order: string[] = [];
  const visit = (name: string) => {
    if (order.includes(name)) return;
    for (const child of validation.processes.get(name)?.spawns ?? []) visit(child);
    order.push(name);
  };
  for (const name of [...validation.processes.keys()].sort()) visit(name);
  for (const name of order) {
    const process = validation.processes.get(name) as ParsedProcess;
    const spawns: Record<string, string> = {};
    // A child that failed to bundle leaves no hash; the parent still bundles, to report its own
    // problems, and the build is invalid anyway.
    for (const child of process.spawns) spawns[child] = hashes.get(child) ?? "";
    const result = await bundleProcess(process, options, spawns);
    if (Array.isArray(result)) {
      for (const p of result) {
        const where = p.file ? `${name}/${p.file}${p.line ? `:${p.line}` : ""}` : name;
        issues.push({
          rule: "B4",
          severity: "error",
          process: name,
          path: [where],
          message: p.message,
        });
      }
    } else {
      hashes.set(name, result.manifest.hash);
      bundles.push(result);
    }
  }
  bundles.sort((a, b) => (a.manifest.name < b.manifest.name ? -1 : 1));
  const valid = !issues.some((i) => i.severity === "error");
  return { valid, issues, bundles: valid ? bundles : [] };
}
