import type { ProcessLimits, ProcessManifest } from "./types.ts";

/** Bundle format versions this engine reads and writes. */
export const BUNDLE_FORMAT = 1;
export const KNOWN_BUNDLE_FORMATS: readonly number[] = [BUNDLE_FORMAT];

const MANIFEST_FIELDS = new Set([
  "$schema",
  "name",
  "version",
  "description",
  "parameters",
  "bundleFormat",
  "limits",
  "childIdWidth",
]);
/**
 * The limits, each a positive integer: counts, and milliseconds (the exit deadline,
 * statewalker-fsm#150; the step budget of the process's calls, statewalker-fsm#190).
 */
const LIMIT_FIELDS = [
  "spawnsPerState",
  "instancesPerRun",
  "concurrency",
  "exitTimeout",
  "stepWallMs",
  "stepCpuMs",
] as const;
const isLimit = (key: string): key is (typeof LIMIT_FIELDS)[number] =>
  (LIMIT_FIELDS as readonly string[]).includes(key);

/** The widest child id segment a process may declare (`childIdWidth`; core/layout.ts pads them). */
export const MAX_CHILD_ID_WIDTH = 9;

/** Whether `width` is a child id segment width a process may declare. */
export const isChildIdWidth = (width: unknown): width is number =>
  typeof width === "number" && Number.isInteger(width) && width >= 1 && width <= MAX_CHILD_ID_WIDTH;

const isPositiveInteger = (v: unknown) => typeof v === "number" && Number.isInteger(v) && v > 0;

/** The problems of a parsed `process.json` found in folder `folder`; empty when it is valid. */
export function manifestProblems(value: unknown, folder: string): string[] {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return ["process.json must hold an object"];
  }
  const m = value as Record<string, unknown>;
  const problems: string[] = [];
  for (const key of Object.keys(m)) {
    if (!MANIFEST_FIELDS.has(key)) problems.push(`unknown field "${key}"`);
  }
  if (m.name !== folder) problems.push(`name must be "${folder}", the name of its folder`);
  if (!isPositiveInteger(m.version)) problems.push("version must be a positive integer");
  if (typeof m.description !== "string" || !m.description.trim()) {
    problems.push("description must be a non-empty string");
  }
  if (m.parameters !== undefined) {
    const p = m.parameters as Record<string, unknown>;
    if (typeof p !== "object" || p === null || Array.isArray(p) || p.type !== "object") {
      problems.push('parameters must be a JSON Schema of type "object"');
    }
  }
  if (m.bundleFormat !== undefined && !KNOWN_BUNDLE_FORMATS.includes(m.bundleFormat as number)) {
    problems.push(`unknown bundle format ${JSON.stringify(m.bundleFormat)}`);
  }
  if (m.limits !== undefined) {
    const l = m.limits as Record<string, unknown>;
    if (typeof l !== "object" || l === null || Array.isArray(l)) {
      problems.push("limits must be an object");
    } else {
      for (const [key, v] of Object.entries(l)) {
        if (!isLimit(key)) problems.push(`unknown limit "${key}"`);
        else if (!isPositiveInteger(v)) problems.push(`limit ${key} must be a positive integer`);
      }
    }
  }
  if (m.childIdWidth !== undefined && !isChildIdWidth(m.childIdWidth)) {
    problems.push(`childIdWidth must be an integer from 1 to ${MAX_CHILD_ID_WIDTH}`);
  }
  return problems;
}

export function isManifest(value: unknown, folder: string): value is ProcessManifest {
  return manifestProblems(value, folder).length === 0;
}

/** A manifest's limits, read: each a positive integer. */
export type ManifestLimits = ProcessLimits;

/**
 * The limits a manifest sets: the one reader of `limits`. A value that is not a positive integer
 * is left out (the build validated the manifest; a stored bundle is read lightly).
 */
export function manifestLimits(manifest: Pick<ProcessManifest, "limits">): ManifestLimits {
  const out: ManifestLimits = {};
  const limits = manifest.limits as Record<string, unknown> | undefined;
  if (typeof limits !== "object" || limits === null) return out;
  for (const key of LIMIT_FIELDS) {
    const value = limits[key];
    if (isPositiveInteger(value)) out[key] = value as number;
  }
  return out;
}
