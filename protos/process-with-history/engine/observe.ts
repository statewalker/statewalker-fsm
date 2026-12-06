// Observation: snapshot the declared outputs of a state before its stage, diff them after.
// Triggers decide from the diff and the files, never from what an executor says it did.

import type { Changes, IoSpec } from "../contract/context.ts";

type Vars = Record<string, unknown>;

import { globToRegExp, type Workspace } from "./workspace.ts";

export type Snapshot = { files: Map<string, string>; variables: Map<string, string> };

export function snapshot(io: IoSpec | undefined, workspace: Workspace, vars: Vars): Snapshot {
  const files = new Map<string, string>();
  for (const spec of io?.files ?? []) {
    for (const path of workspace.glob(spec.path)) {
      const hash = workspace.hash(path);
      if (hash) files.set(path, hash);
    }
  }
  const variables = new Map<string, string>();
  for (const spec of io?.variables ?? [])
    variables.set(spec.name, JSON.stringify(vars[spec.name] ?? null));
  return { files, variables };
}

export function diff(before: Snapshot, after: Snapshot): Changes {
  const changes: Changes = { files: [], variables: [] };
  for (const [path, hash] of after.files) {
    const old = before.files.get(path);
    if (old === undefined) changes.files.push({ path, change: "added" });
    else if (old !== hash) changes.files.push({ path, change: "modified" });
  }
  for (const path of before.files.keys()) {
    if (!after.files.has(path)) changes.files.push({ path, change: "removed" });
  }
  for (const [name, value] of after.variables) {
    const old = before.variables.get(name) ?? "null";
    if (old !== value)
      changes.variables.push({ name, before: JSON.parse(old), after: JSON.parse(value) });
  }
  return changes;
}

/** Added or modified files matching a pattern. */
export function changedFiles(changes: Changes, pattern: string): string[] {
  const re = globToRegExp(pattern);
  return changes.files.filter((f) => f.change !== "removed" && re.test(f.path)).map((f) => f.path);
}

/** Required inputs that are missing: file patterns with no match, variables unset. */
export function missingInputs(io: IoSpec | undefined, workspace: Workspace, vars: Vars): string[] {
  const missing: string[] = [];
  for (const spec of io?.files ?? []) {
    if (spec.required && workspace.glob(spec.path).length === 0) missing.push(spec.path);
  }
  for (const spec of io?.variables ?? []) {
    if (spec.required && (vars[spec.name] === undefined || vars[spec.name] === null))
      missing.push(`$${spec.name}`);
  }
  return missing;
}
