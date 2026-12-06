// Migrating a dump to a changed process definition, like a database migration.
//
// A dump says where the run stands in the chart it was made with: the resume point (a stack of
// state keys and the event its leaf yielded), the event that entered each state, counters by
// state key, and variables. When the definition changed:
//   1. if the dump's hash equals the definition's, nothing to do;
//   2. apply the process's migrations (migrations/*.ts) in file order, from the dump's version
//      (or a prefix of its hash) up to the definition's version;
//   3. if the resume point is still not valid in the new chart, try the automatic remap: a state
//      whose key exists once in the new chart moves to its new path;
//   4. check the result: the stack is a path of the new chart ending at a leaf, and for an
//      `after` point the leaf declares the event and its parent has a transition for it.
// What cannot be settled this way an agent can write as a new migration file (writeMigrationWithAgent),
// which the author reviews and commits with the process, as with a generated DB migration.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Files, MigrateFn, ProcessDump, ResumePoint } from "../contract/context.ts";
import type { AgentCli } from "./agents/cli.ts";
import { definitionRef } from "./definition.ts";
import { indexStates } from "./runtime.ts";
import type { ProcessDefinition, ProcessStateConfig } from "./types.ts";

export type Migration = {
  file: string;
  from: number | string;
  to: number;
  description?: string;
  states?: Record<string, string>;
  events?: Record<string, string>;
  migrate?: MigrateFn;
};

export async function loadMigrations(processDir: string): Promise<Migration[]> {
  const dir = join(processDir, "migrations");
  if (!existsSync(dir)) return [];
  const out: Migration[] = [];
  for (const name of readdirSync(dir)
    .filter((f) => f.endsWith(".ts") && !f.endsWith(".d.ts"))
    .sort()) {
    const file = join(dir, name);
    // Imported from a copy named by its content, so a migration rewritten during this run loads fresh.
    const text = readFileSync(file, "utf8");
    const copy = join(
      tmpdir(),
      `process-migration-${createHash("sha1").update(text).digest("hex").slice(0, 16)}.ts`,
    );
    if (!existsSync(copy)) writeFileSync(copy, text);
    const mod = (await import(pathToFileURL(copy).href)) as Partial<Migration>;
    if (mod.from === undefined || typeof mod.to !== "number")
      throw new Error(`${name}: a migration exports \`from\` and \`to\``);
    out.push({
      file,
      from: mod.from,
      to: mod.to,
      description: mod.description,
      states: mod.states,
      events: mod.events,
      migrate: mod.migrate,
    });
  }
  return out;
}

/** What is wrong with a resume point in a chart (empty: it is valid). */
export function checkResumePoint(
  config: ProcessStateConfig,
  at: ResumePoint | undefined,
  failureEvent = "failed",
): string[] {
  if (!at) return [];
  const where = at.stack.join("/");
  if (at.stack[0] !== config.key) return [`${where}: the chart's root is ${config.key}`];
  let node = config;
  let parent: ProcessStateConfig | undefined;
  for (const key of at.stack.slice(1)) {
    const child = node.states?.find((s) => s.key === key);
    if (!child) return [`${where}: ${node.key} has no state ${key}`];
    parent = node;
    node = child;
  }
  if (!parent || node.states?.length) return [`${where}: not a leaf`];
  if (at.mode === "enter") return [];
  const declared = Object.keys(node.events ?? {});
  const problems: string[] = [];
  if (at.event !== failureEvent && !declared.includes(at.event))
    problems.push(`${where}: does not declare event "${at.event}"`);
  const handled = (parent.transitions ?? []).some(
    ([from, event]) => (from === node.key || from === "*") && (event === at.event || event === "*"),
  );
  if (!handled)
    problems.push(`${where}: ${parent.key} has no transition for ${node.key} on "${at.event}"`);
  return problems;
}

function pathsByKey(config: ProcessStateConfig): Map<string, string[][]> {
  const m = new Map<string, string[][]>();
  for (const n of indexStates(config)) m.set(n.key, [...(m.get(n.key) ?? []), n.path]);
  return m;
}

/** Rename by the longest mapped prefix of the path. */
function remapPath(stack: string[], states: Record<string, string>): string[] {
  for (let i = stack.length; i > 0; i--) {
    const target = states[stack.slice(0, i).join("/")];
    if (target !== undefined) return [...target.split("/"), ...stack.slice(i)];
  }
  return stack;
}

function renameKeys<T>(record: Record<string, T>, renames: Map<string, string>): Record<string, T> {
  return Object.fromEntries(Object.entries(record).map(([k, v]) => [renames.get(k) ?? k, v]));
}

async function applyMigration(
  dump: ProcessDump,
  m: Migration,
  files: Files,
  log: (s: string) => void,
): Promise<ProcessDump> {
  let d = dump;
  if (m.states) {
    const keyRenames = new Map(
      Object.entries(m.states).map(([a, b]) => [
        a.split("/").at(-1) as string,
        b.split("/").at(-1) as string,
      ]),
    );
    if (d.at) d.at = { ...d.at, stack: remapPath(d.at.stack, m.states) };
    d.entered = renameKeys(d.entered, keyRenames);
    d.counters = {
      attempts: renameKeys(d.counters.attempts, keyRenames),
      visits: renameKeys(d.counters.visits, keyRenames),
      reasons: renameKeys(d.counters.reasons, keyRenames),
      ...(d.counters.lastLeaf
        ? { lastLeaf: keyRenames.get(d.counters.lastLeaf) ?? d.counters.lastLeaf }
        : {}),
    };
  }
  if (m.events && d.at?.mode === "after") {
    const leaf = d.at.stack.at(-1) as string;
    const renamed = m.events[`${leaf}:${d.at.event}`];
    if (renamed) d.at = { ...d.at, event: renamed };
  }
  if (m.migrate) d = (await m.migrate(d, { files, log })) ?? d;
  d.definition = { ...d.definition, version: m.to, hash: `migrated:${m.file.split("/").at(-1)}` };
  return d;
}

export type MigrationResult = {
  dump: ProcessDump;
  changed: boolean;
  applied: string[];
  notes: string[];
  problems: string[];
};

/** Bring a dump to the given definition. Never throws on an invalid result: read `problems`. */
export async function migrateDump(
  dump: ProcessDump,
  def: ProcessDefinition,
  files: Files,
  options: { auto?: boolean } = {},
): Promise<MigrationResult> {
  const ref = definitionRef(def);
  const notes: string[] = [];
  const applied: string[] = [];
  if (dump.definition.hash === ref.hash)
    return { dump, changed: false, applied, notes, problems: [] };
  let d: ProcessDump = structuredClone(dump);
  const migrations = await loadMigrations(def.dir);
  for (let guard = 0; guard < 100; guard++) {
    const byHash = migrations.find(
      (m) =>
        typeof m.from === "string" &&
        d.definition.hash.startsWith(m.from) &&
        !applied.includes(m.file),
    );
    const byVersion = migrations.find(
      (m) =>
        m.from === d.definition.version && m.to > d.definition.version && !applied.includes(m.file),
    );
    const m = byHash ?? byVersion;
    if (!m) break;
    d = await applyMigration(d, m, files, (s) => notes.push(s));
    applied.push(m.file);
    notes.push(`applied ${m.file.split("/").at(-1)}${m.description ? `: ${m.description}` : ""}`);
  }
  const problems: string[] = [];
  if (d.definition.version > ref.version)
    problems.push(
      `the dump is at version ${d.definition.version}, the definition at ${ref.version}`,
    );

  if (options.auto !== false && d.at && checkResumePoint(def.config, d.at).length) {
    const byKey = pathsByKey(def.config);
    const leaf = d.at.stack.at(-1) as string;
    const candidates = byKey.get(leaf) ?? [];
    if (candidates.length === 1 && candidates[0].join("/") !== d.at.stack.join("/")) {
      notes.push(`auto: ${d.at.stack.join("/")} → ${candidates[0].join("/")}`);
      d.at = { ...d.at, stack: candidates[0] };
    }
  }
  problems.push(...checkResumePoint(def.config, d.at));

  // Counters of states the chart no longer has are dropped: they could only mislead the triggers.
  const keys = new Set(indexStates(def.config).map((n) => n.key));
  for (const field of ["attempts", "visits", "reasons"] as const)
    for (const k of Object.keys(d.counters[field]))
      if (!keys.has(k)) {
        delete d.counters[field][k];
        notes.push(`dropped ${field} of ${k}`);
      }
  d.entered = Object.fromEntries(Object.entries(d.entered).filter(([k]) => keys.has(k)));
  d.definition = ref;
  return { dump: d, changed: true, applied, notes: [...new Set(notes)], problems };
}

export function migrationFileName(def: ProcessDefinition, dump: ProcessDump): string {
  const dir = join(def.dir, "migrations");
  const n = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".ts")).length + 1 : 1;
  return `migrations/${String(n).padStart(3, "0")}-from-${dump.definition.hash.slice(0, 8)}.ts`;
}

export function migrationPrompt(args: {
  def: ProcessDefinition;
  dump: ProcessDump;
  oldChart?: ProcessStateConfig;
  problems: string[];
  file: string;
}): string {
  const { def, dump, oldChart, problems, file } = args;
  const outline = (c: ProcessStateConfig) =>
    indexStates(c)
      .map(
        (n) =>
          `${"  ".repeat(n.path.length - 1)}${n.key}${n.isLeaf ? `  events: ${Object.keys(n.config.events ?? {}).join(", ")}` : ""}`,
      )
      .join("\n");
  return [
    `# Write a migration for the process ${def.name}`,
    "",
    "A run of this process was dumped with an older definition. Resuming it with the current definition",
    "fails. Write ONE TypeScript file that migrates the dump, then reply with a JSON object.",
    "",
    "## Why the resume fails",
    "",
    ...problems.map((p) => `- ${p}`),
    "",
    "## The dump (.process/state.json)",
    "",
    "```json",
    JSON.stringify(
      {
        definition: dump.definition,
        step: dump.step,
        at: dump.at,
        entered: dump.entered,
        counters: dump.counters,
        varNames: Object.keys(dump.vars),
      },
      null,
      2,
    ),
    "```",
    "",
    ...(oldChart ? ["## The old chart (outline)", "", "```", outline(oldChart), "```", ""] : []),
    "## The current chart (outline)",
    "",
    "```",
    outline(def.config),
    "```",
    "",
    "The full current chart is `process.fsm.json` in the current directory; read it and the triggers if you need to.",
    "",
    "## The file to write",
    "",
    `Write \`${file}\` (relative to the current directory) and nothing else. It exports:`,
    "",
    "```ts",
    'import type { MigrateFn } from "../../../contract/context.ts";',
    "",
    `export const from = "${dump.definition.hash.slice(0, 12)}";   // the dump's definition hash prefix (or its version number)`,
    `export const to = ${(def.config as { version?: number }).version ?? 1};                      // the current chart's version`,
    'export const description = "<what changed and how the run is carried over>";',
    "// Optional: full old path → full new path, '/'-joined, for renamed or moved states (composites too).",
    'export const states: Record<string, string> = { "Root/Old/Leaf": "Root/New/Leaf" };',
    "// Optional: '<NewLeafKey>:<old event>' → '<new event>'.",
    "export const events: Record<string, string> = {};",
    "// Optional: anything else. Mutate or return the dump; ctx.files reads/writes workspace files.",
    "export const migrate: MigrateFn = (dump, ctx) => dump;",
    "```",
    "",
    "Rules:",
    '- `dump.at` is the resume point: `{mode: "after", stack, event}` re-yields `event` from the leaf at `stack`',
    '  (the chart then decides what comes next); `{mode: "enter", stack, enteredBy}` runs that leaf again.',
    "  The result must name a leaf of the current chart; for `after`, the leaf must declare the event and its",
    "  parent must have a transition for it. When a state was split or removed, prefer `enter` on the state",
    "  that should do the work next.",
    "- Import nothing but `import type` from the contract. No other imports, no network, no file writes outside",
    "  what the new definition expects in the workspace.",
    "",
    'Reply: {"status": "done" | "blocked", "summary": "<one sentence>"}',
  ].join("\n");
}

/**
 * Have an agent write a migration file into the process folder, check it by migrating the dump,
 * and retry once with what is still wrong. The file stays for the author to review and commit.
 */
export async function writeMigrationWithAgent(args: {
  cli: AgentCli;
  def: ProcessDefinition;
  dump: ProcessDump;
  files: Files;
  oldChart?: ProcessStateConfig;
  problems: string[];
  attempts?: number;
}): Promise<MigrationResult & { file: string }> {
  const file = migrationFileName(args.def, args.dump);
  mkdirSync(join(args.def.dir, "migrations"), { recursive: true });
  let problems = args.problems;
  let result: MigrationResult | undefined;
  for (let attempt = 1; attempt <= (args.attempts ?? 2); attempt++) {
    const prompt = migrationPrompt({ ...args, problems, file });
    const reply = await args.cli.invoke({ prompt, cwd: args.def.dir });
    if (!existsSync(join(args.def.dir, file))) {
      problems = [
        ...args.problems,
        `the agent did not write ${file}${reply.error ? ` (${reply.error})` : ""}`,
      ];
      continue;
    }
    result = await migrateDump(args.dump, args.def, args.files);
    if (!result.problems.length) return { ...result, file };
    problems = [...args.problems, `after ${file}: ${result.problems.join("; ")}`];
  }
  return {
    ...(result ?? { dump: args.dump, changed: false, applied: [], notes: [] }),
    problems,
    file,
  };
}
