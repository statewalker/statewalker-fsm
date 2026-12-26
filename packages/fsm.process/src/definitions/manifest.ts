import type { ProcessManifest } from "./types.ts";

/** Bundle format versions this engine reads and writes. */
export const BUNDLE_FORMAT = 1;
export const KNOWN_BUNDLE_FORMATS: readonly number[] = [BUNDLE_FORMAT];

const MANIFEST_FIELDS = new Set([
  "$schema",
  "name",
  "version",
  "description",
  "parameters",
  "imports",
  "exports",
  "bundleFormat",
  "limits",
  "childIdWidth",
]);
const LIMIT_FIELDS = new Set(["spawnsPerState", "instancesPerRun", "concurrency", "exitTimeout"]);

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
  for (const side of ["imports", "exports"] as const) {
    if (m[side] !== undefined) problems.push(...interfaceProblems(side, m[side]));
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
        if (!LIMIT_FIELDS.has(key)) problems.push(`unknown limit "${key}"`);
        else if (!isPositiveInteger(v)) problems.push(`limit ${key} must be a positive integer`);
      }
    }
  }
  if (m.childIdWidth !== undefined && !isChildIdWidth(m.childIdWidth)) {
    problems.push(`childIdWidth must be an integer from 1 to ${MAX_CHILD_ID_WIDTH}`);
  }
  return problems;
}

const INTERFACE_KINDS = { imports: ["files", "shared"], exports: ["shared"] } as const;
const PATH_FIELDS: Record<string, string[]> = {
  files: ["path", "description", "required"],
  shared: ["path", "description", "merge"],
};

/** The problems of a manifest's `imports` or `exports` (docs/data-scopes.md). */
function interfaceProblems(side: "imports" | "exports", value: unknown): string[] {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return [`${side} must be an object`];
  }
  const kinds: readonly string[] = INTERFACE_KINDS[side];
  const problems: string[] = [];
  for (const [kind, list] of Object.entries(value as Record<string, unknown>)) {
    if (!kinds.includes(kind)) {
      problems.push(`unknown field "${side}.${kind}" (${kinds.join(", ")})`);
      continue;
    }
    if (!Array.isArray(list)) {
      problems.push(`${side}.${kind} must be an array`);
      continue;
    }
    const fields = PATH_FIELDS[kind] ?? [];
    list.forEach((entry, i) => {
      const e = entry as Record<string, unknown>;
      if (typeof e !== "object" || e === null || Array.isArray(e) || typeof e.path !== "string") {
        problems.push(`${side}.${kind}[${i}] must be an object with a string path`);
        return;
      }
      for (const key of Object.keys(e)) {
        if (!fields.includes(key)) {
          problems.push(`${side}.${kind}[${i}] has an unknown field "${key}"`);
        }
      }
      if (e.merge !== undefined && (side !== "exports" || typeof e.merge !== "boolean")) {
        problems.push(`${side}.${kind}[${i}].merge must be a boolean, on an export`);
      }
    });
  }
  return problems;
}

export function isManifest(value: unknown, folder: string): value is ProcessManifest {
  return manifestProblems(value, folder).length === 0;
}
