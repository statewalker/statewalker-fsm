import { canonicalJson, sha256Hex } from "./hash.ts";
import { KNOWN_BUNDLE_FORMATS } from "./manifest.ts";
import type { BundledMigrationStep } from "./migrations.ts";
import type { StateSurfaces } from "./requests.ts";
import type { ProcessManifest, ProcessState } from "./types.ts";

/** Where a bundle's definition came from; kept beside the hash, never part of it. */
export type Provenance = { repo?: string; commit?: string; tree?: string; path?: string };

/** The manifest of a process bundle: the process's manifest plus what the build adds. */
export type BundleManifest = ProcessManifest & {
  bundleFormat: number;
  /** The definition hash: SHA-256 of the bundle's content (see {@link definitionHash}). */
  hash: string;
  /** SHA-256 of every definition file the bundle was built from, by path in the process folder. */
  inputs: Record<string, string>;
  /**
   * The processes this one may spawn, each with its definition hash: the build pins the closure,
   * so a root's hash names the code of every process its runs can reach.
   */
  spawns: Record<string, string>;
  /**
   * Its migration steps (definitions/migrations.ts), in order, when it has any: what moves a run
   * of an earlier version of the process to this one.
   */
  migrations?: BundledMigrationStep[];
  provenance?: Provenance;
};

/** The built form of one process. */
export type ProcessBundle = {
  manifest: BundleManifest;
  chart: ProcessState;
  /** Prompt name to Markdown. */
  prompts: Record<string, string>;
  /** One ES module exporting `triggers`, `handlers` (by layer) and `scripted`. */
  module: string;
  /** Hand-written surfaces by state (`surfaces/<State>.json`); absent when there are none. */
  surfaces?: Record<string, StateSurfaces>;
};

/** The files of a bundle in its stored form. */
export const BUNDLE_FILES = {
  manifest: "process.json",
  chart: "process.fsm.json",
  module: "process.js",
  prompts: "prompts/",
  surfaces: "surfaces/",
} as const;

/**
 * The definition hash of a bundle: SHA-256 over the canonical JSON of its manifest (without
 * `hash` and `provenance`), chart, prompts, module and hand-written surfaces (when there are
 * any). The manifest's `inputs` make every source file count, even those the bundler leaves no
 * trace of.
 */
export async function definitionHash(bundle: ProcessBundle): Promise<string> {
  const { hash: _hash, provenance: _provenance, ...manifest } = bundle.manifest;
  return sha256Hex(
    canonicalJson({
      manifest,
      chart: bundle.chart,
      prompts: bundle.prompts,
      module: bundle.module,
      ...(bundle.surfaces && Object.keys(bundle.surfaces).length
        ? { surfaces: bundle.surfaces }
        : {}),
    }),
  );
}

/** A bundle as files (see {@link BUNDLE_FILES}), for a host to store and load. */
export function bundleFiles(bundle: ProcessBundle): Record<string, string> {
  const files: Record<string, string> = {
    [BUNDLE_FILES.manifest]: `${JSON.stringify(bundle.manifest, null, 2)}\n`,
    [BUNDLE_FILES.chart]: `${JSON.stringify(bundle.chart, null, 2)}\n`,
    [BUNDLE_FILES.module]: bundle.module,
  };
  for (const [name, text] of Object.entries(bundle.prompts)) {
    files[`${BUNDLE_FILES.prompts}${name}.md`] = text;
  }
  for (const [state, surfaces] of Object.entries(bundle.surfaces ?? {})) {
    files[`${BUNDLE_FILES.surfaces}${state}.json`] = `${JSON.stringify(surfaces, null, 2)}\n`;
  }
  return files;
}

export type BundleLoadErrorCode = "manifest" | "format" | "chart" | "module" | "hash";

/** Why a bundle was refused at load. */
export class BundleLoadError extends Error {
  readonly code: BundleLoadErrorCode;
  constructor(code: BundleLoadErrorCode, message: string) {
    super(message);
    this.name = "BundleLoadError";
    this.code = code;
  }
}

/** A bundle's stored manifest (`process.json`); throws a {@link BundleLoadError} unless it holds an object. */
export function decodeBundleManifest(text: string): BundleManifest {
  let manifest: unknown;
  try {
    manifest = JSON.parse(text);
  } catch (e) {
    throw new BundleLoadError(
      "manifest",
      `${BUNDLE_FILES.manifest} does not parse: ${(e as Error).message}`,
    );
  }
  if (typeof manifest !== "object" || manifest === null || Array.isArray(manifest)) {
    throw new BundleLoadError("manifest", `${BUNDLE_FILES.manifest} must hold an object`);
  }
  return manifest as BundleManifest;
}

/**
 * Reads a bundle back from its files with light checks only: a known bundle format, a chart that
 * parses, and content matching its definition hash (and `options.hash` when given). The build
 * already validated everything else. Throws a {@link BundleLoadError}.
 */
export async function loadBundle(
  files: Record<string, string>,
  options: { hash?: string } = {},
): Promise<ProcessBundle> {
  const parse = (path: string, code: BundleLoadErrorCode) => {
    const text = files[path];
    if (text === undefined) throw new BundleLoadError(code, `${path} is missing`);
    try {
      return JSON.parse(text);
    } catch (e) {
      throw new BundleLoadError(code, `${path} does not parse: ${(e as Error).message}`);
    }
  };
  const text = files[BUNDLE_FILES.manifest];
  if (text === undefined)
    throw new BundleLoadError("manifest", `${BUNDLE_FILES.manifest} is missing`);
  const manifest = decodeBundleManifest(text);
  if (!KNOWN_BUNDLE_FORMATS.includes(manifest.bundleFormat)) {
    throw new BundleLoadError(
      "format",
      `unknown bundle format ${JSON.stringify(manifest.bundleFormat)}; this engine reads ${KNOWN_BUNDLE_FORMATS.join(", ")}`,
    );
  }
  const chart = parse(BUNDLE_FILES.chart, "chart") as ProcessState;
  if (typeof chart !== "object" || chart === null || typeof chart.key !== "string") {
    throw new BundleLoadError("chart", `${BUNDLE_FILES.chart} must hold a state with a key`);
  }
  const module = files[BUNDLE_FILES.module];
  if (module === undefined)
    throw new BundleLoadError("module", `${BUNDLE_FILES.module} is missing`);
  const prompts: Record<string, string> = {};
  for (const [path, text] of Object.entries(files)) {
    if (path.startsWith(BUNDLE_FILES.prompts) && path.endsWith(".md")) {
      prompts[path.slice(BUNDLE_FILES.prompts.length, -3)] = text;
    }
  }
  const surfaces: Record<string, StateSurfaces> = {};
  for (const [path, text] of Object.entries(files)) {
    if (!path.startsWith(BUNDLE_FILES.surfaces) || !path.endsWith(".json")) continue;
    try {
      surfaces[path.slice(BUNDLE_FILES.surfaces.length, -5)] = JSON.parse(text);
    } catch (e) {
      throw new BundleLoadError("chart", `${path} does not parse: ${(e as Error).message}`);
    }
  }
  const bundle: ProcessBundle = {
    manifest,
    chart,
    prompts,
    module,
    ...(Object.keys(surfaces).length ? { surfaces } : {}),
  };
  const actual = await definitionHash(bundle);
  if (actual !== manifest.hash) {
    throw new BundleLoadError(
      "hash",
      `content hash ${actual} does not match the manifest's ${manifest.hash}`,
    );
  }
  if (options.hash !== undefined && options.hash !== actual) {
    throw new BundleLoadError("hash", `bundle ${actual} is not the requested ${options.hash}`);
  }
  return bundle;
}
