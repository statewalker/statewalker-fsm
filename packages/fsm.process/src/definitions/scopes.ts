// Data scopes (docs/data-scopes.md): what each state of a process reads and writes, where each
// cell (a variable or an instance file) is scoped, what each process imports and exports, and
// what the definitions alone say about how processes interact (sequence diagrams). Read-only
// analysis of parsed processes; the validator's D and X rules are built on it.
//
// - A state's access is declared (`inputs` are reads, `outputs` writes, both a read-write cell,
//   `creates: true` on an output the one state that first produces it) and inferred: a table's
//   expressions (`vars.x`, `files["p"]` read), its `set`s and `spawn.into` (written), its
//   `write`s (files written; `shared: true` exports), a trigger's watches (read) and assigns
//   (written), a handler's `ctx.variables` reads.
// - A cell used by two or more leaves is scoped at their nearest common ancestor, which declares
//   it (its `cells`, `inputs` or `outputs`). A cell used by one leaf is local to it.
// - Exempt: the engine's cells (a table's `event` claim, its rounds or re-ask counter), reads by a
//   computed name (`vars[x]`), parameters (imports, declared by the manifest).

import type { ASTNode } from "@marcbachmann/cel-js";
import { indexStates } from "./chart.ts";
import { dataKey, kindOf, parseKey } from "./data-keys.ts";
import {
  hasInterpolation,
  parseExpression,
  parseTemplate,
  reaskFormsOf,
  roundsCounterOf,
} from "./event-tables.ts";
import { isPathPattern, matchesPathPattern } from "./path-patterns.ts";
import { folderOf } from "./source-layout.ts";
import { assignedVariables, exportNames, handlerVariableReads } from "./sources.ts";
import type { BuildIssue, ParsedProcess, ProcessState, Severity } from "./types.ts";

/** A cell's id: its data key, `var:<name>` or `file:/<path>` (a path or a declared pattern). */
export type CellId = string;

/** What one state does with the data: cells read, written, created; shared paths read, written. */
export type StateAccess = {
  key: string;
  path: string[];
  leaf: boolean;
  /** How it works: an agent (a prompt), a person (forms), code (a handler), or the engine alone. */
  roles: Array<"agent" | "person" | "code">;
  reads: CellId[];
  writes: CellId[];
  creates: CellId[];
  /** Shared-data paths it reads, as patterns (`sections/*.md` for a computed path). */
  sharedReads: string[];
  sharedWrites: SharedWrite[];
  /** A table's declared fan-out, or the processes its chart says it may spawn. */
  spawn?: SpawnFlow;
  /** Whether it joins on its children (reads `children`, or a trigger watches `child:`/`job:`). */
  joins: boolean;
};

/** A shared path written: its pattern, and the parameters its computed parts are made of. */
export type SharedWrite = { path: string; keys: string[]; merge?: boolean };

export type SpawnFlow = {
  processes: string[];
  /** The fan-out's list (`vars.sections`), when one child is spawned per item. */
  forEach?: string;
  /** Each parameter bound, with whether its expression reads the item (`item`, `index`). */
  parameters: Array<{ name: string; perItem: boolean }>;
  into?: string;
};

export type Cell = {
  id: CellId;
  kind: "variable" | "file";
  name: string;
  readers: string[];
  writers: string[];
  creators: string[];
  /** The path (state keys from the root) of the nearest common ancestor of its users. */
  scope: string[];
  /** The composites (paths) that declare it: `cells`, `inputs` or `outputs`. */
  declaredAt: string[][];
  /** The composites that declare it in `cells` (D2 checks these). */
  cellsAt: string[][];
  /** Engine-owned (`event`, a rounds counter): exempt from the scope rules. */
  engine: boolean;
  /** A parameter or a declared import of the process. */
  imported: boolean;
};

/** What a process takes and gives. */
export type ProcessInterface = {
  process: string;
  imports: {
    parameters: Array<{ name: string; required: boolean }>;
    /** Whether the manifest declares a parameter schema: without one, any start value may come in. */
    schema: boolean;
    files: string[];
    shared: string[];
  };
  exports: {
    shared: SharedWrite[];
    /** Code writes shared paths it computes, which the analysis cannot name. */
    sharedAny: boolean;
    /** The events its root ends with: what a parent joins on. */
    ends: string[];
    outputs: CellId[];
  };
};

/** A composite's contract (statewalker-fsm formalize GROUPING.md): its cells, and what crosses it. */
export type CompositeContract = {
  path: string[];
  /** Cells scoped at it: what its substates share. */
  inside: CellId[];
  /** Cells scoped above it that its states read. */
  readFromOutside: CellId[];
  /** Cells scoped above it that its states write. */
  writtenUp: CellId[];
  /** Cells of `writtenUp` it declares in its own `outputs`: what its phase produces for the states after it. */
  outputs: CellId[];
  /** Cells scoped above it that one of its leaves writes and another of them reads: they work on them together. */
  handedOn?: CellId[];
  /** Its own states go round (draft, review, draft again): a stage of the process, whatever crosses it. */
  loops?: boolean;
};

export type ProcessScopes = {
  process: string;
  /** Every word of its code (D3, X2 are lenient where code may write what they look for). */
  codeWords: Set<string>;
  code: string;
  states: StateAccess[];
  cells: Cell[];
  contracts: CompositeContract[];
  interface: ProcessInterface;
};

/** A data-flow edge: a cell written by one state and read by another. */
export type DataFlow = { cell: CellId; from: string; to: string };

/** Whether a composite's own transitions lead from one of its states back to it, through another. */
const goesRound = (transitions: ProcessState["transitions"]): boolean => {
  const next = new Map<string, Set<string>>();
  for (const [from, , to] of transitions ?? [])
    if (from && to && from !== to) next.set(from, (next.get(from) ?? new Set()).add(to));
  return [...next.keys()].some((start) => {
    const seen = new Set<string>();
    const todo = [...(next.get(start) ?? [])];
    for (let x = todo.pop(); x !== undefined; x = todo.pop()) {
      if (x === start) return true;
      if (seen.has(x)) continue;
      seen.add(x);
      todo.push(...(next.get(x) ?? []));
    }
    return false;
  });
};

const pathId = (path: readonly string[]) => path.join("/");
// A cell's id is its data key (definitions/data-keys.ts): `var:<name>`, `file:/<path>`.
const varCell = (name: string): CellId => dataKey("var", name);
const fileCell = (path: string): CellId => dataKey("file", path.replace(/^\.?\/+/, ""));
const isVariableCell = (id: CellId) => kindOf(id) === "var";
/** Whether an id names a cell: a malformed declaration (an empty name) names none. */
const isCell = (id: CellId) => {
  try {
    return parseKey(id).path.replace(/^\/+/, "") !== "";
  } catch {
    return false;
  }
};
export const cellName = (id: CellId) => parseKey(id).path.replace(/^\/+/, "");
export const cellLabel = (id: CellId) =>
  `${isVariableCell(id) ? "variable" : "file"} ${cellName(id)}`;

// ---------------------------------------------------------------------------------------------
// Expressions

const isNode = (x: unknown): x is ASTNode =>
  typeof x === "object" && x !== null && typeof (x as { op?: unknown }).op === "string";

/** What expressions read: variables, parameters, literal files, file and shared path patterns. */
type Reads = {
  vars: Set<string>;
  params: Set<string>;
  files: Set<string>;
  shared: Set<string>;
  children: boolean;
  item: boolean;
};
const emptyReads = (): Reads => ({
  vars: new Set(),
  params: new Set(),
  files: new Set(),
  shared: new Set(),
  children: false,
  item: false,
});

/**
 * A string expression as a path pattern: literal parts kept, every computed part `*`
 * (`"sections/" + params.id + ".md"` → `sections/*.md`), with the parameters it is made of.
 */
export function expressionPattern(node: ASTNode): { path: string; keys: string[] } {
  const keys: string[] = [];
  const walk = (n: ASTNode): string => {
    if (n.op === "value" && typeof n.args === "string") return n.args;
    if (n.op === "+") {
      const [a, b] = n.args as [ASTNode, ASTNode];
      return walk(a) + walk(b);
    }
    const r = emptyReads();
    collect(n, r);
    for (const p of r.params) if (!keys.includes(p)) keys.push(p);
    return "*";
  };
  const path = walk(node).replace(/\*+/g, "*");
  return { path, keys };
}

function collect(node: unknown, reads: Reads): void {
  const rootName = (n: unknown) => (isNode(n) && n.op === "id" ? (n.args as string) : undefined);
  const walk = (n: unknown): void => {
    if (Array.isArray(n)) {
      for (const x of n) walk(x);
      return;
    }
    if (!isNode(n)) return;
    if (n.op === "id") {
      const id = n.args as string;
      if (id === "children") reads.children = true;
      else if (id === "item" || id === "index") reads.item = true;
      else if (id === "vars") reads.vars.add("*");
      else if (id === "files") reads.files.add("*");
      else if (id === "shared") reads.shared.add("*");
      return;
    }
    if (n.op === "." || n.op === ".?") {
      const [target, field] = n.args as [ASTNode, string];
      const root = rootName(target);
      if (root === "vars") return void reads.vars.add(field);
      if (root === "params") return void reads.params.add(field);
      walk(target);
      return;
    }
    if (n.op === "[]" || n.op === "[?]") {
      const [target, index] = n.args as [ASTNode, ASTNode];
      const root = rootName(target);
      if (root === "vars" || root === "params" || root === "files" || root === "shared") {
        const literal =
          isNode(index) && index.op === "value" && typeof index.args === "string"
            ? index.args
            : undefined;
        if (root === "vars") reads.vars.add(literal ?? "*");
        else if (root === "params") reads.params.add(literal ?? "*");
        else {
          const pattern = literal ?? expressionPattern(index).path;
          (root === "files" ? reads.files : reads.shared).add(pattern);
        }
        walk(index);
        return;
      }
      walk(target);
      walk(index);
      return;
    }
    if (n.op === "in") {
      const [left, right] = n.args as [ASTNode, ASTNode];
      const root = rootName(right);
      if (root === "shared" || root === "files") {
        (root === "files" ? reads.files : reads.shared).add(
          isNode(left) && left.op === "value" && typeof left.args === "string"
            ? left.args
            : expressionPattern(left).path,
        );
        walk(left);
        return;
      }
    }
    if (n.op === "value") return;
    walk(n.args as unknown);
  };
  walk(node);
}

function readExpression(source: unknown, reads: Reads): ASTNode | undefined {
  if (typeof source !== "string") return undefined;
  const ast = parseExpression(source);
  if (ast) collect(ast, reads);
  return ast;
}

function readTemplates(value: unknown, reads: Reads): void {
  if (typeof value === "string") {
    if (!hasInterpolation(value)) return;
    const parts = parseTemplate(value);
    if (typeof parts === "string") return;
    for (const part of parts) if (typeof part !== "string") readExpression(part.expression, reads);
  } else if (Array.isArray(value)) for (const x of value) readTemplates(x, reads);
  else if (typeof value === "object" && value !== null) {
    for (const x of Object.values(value)) readTemplates(x, reads);
  }
}

// ---------------------------------------------------------------------------------------------
// Code

type CodeFacts = {
  triggerReads: Map<string, Reads>;
  triggerAssigns: Map<string, Set<string>>;
  handlerReads: Map<string, Set<string>>;
  /** Variables, files and shared paths each handler writes literally (`ctx.files.write("a")`). */
  handlerWrites: Map<string, { vars: Set<string>; files: Set<string>; shared: Set<string> }>;
  handled: Set<string>;
  /** Code writes the shared data by a path it computes: it may write any path. */
  sharedAny: boolean;
  /** Every word of the process's code: a cell named there may be written by it (D3 is lenient). */
  words: Set<string>;
  code: string;
};

/** The keys of every `assign: { … }` object of a text, wherever it is (helpers included). */
function assignKeysAnywhere(text: string): Set<string> {
  const out = new Set<string>();
  for (const m of text.matchAll(/\bassign\s*:\s*\{([^{}]*)\}/g)) {
    for (const k of m[1].matchAll(/(?:^|,)\s*["']?([A-Za-z_$][\w$]*)["']?\s*(?=[:,]|$)/g)) {
      out.add(k[1]);
    }
  }
  return out;
}

/** The text of each top-level export of a file, by its name. */
function exportTexts(text: string): Map<string, string> {
  const out = new Map<string, string>();
  const starts = [
    ...text.matchAll(/^export\s+(?:async\s+)?(?:function\s*\*?\s*|const\s+|let\s+)(\w+)/gm),
  ];
  starts.forEach((m, i) => {
    const end = i + 1 < starts.length ? (starts[i + 1].index ?? text.length) : text.length;
    out.set(m[1], text.slice(m.index ?? 0, end));
  });
  return out;
}

/** A JavaScript string or template literal as a path pattern (`${…}` as `*`); undefined otherwise. */
function literalPattern(arg: string): string | undefined {
  const m = /^(["'`])((?:(?!\1)[^\\\n])*)\1$/.exec(arg.trim());
  if (!m) return undefined;
  return m[2].replace(/\$\{[^}]*\}/g, "*").replace(/\*+/g, "*");
}

const WATCH_DECL =
  /export\s+const\s+(\w+)\s*(?::[^=]+)?=\s*(?:observe|subscribe|watchFolder)\s*\(\s*\{[^}]*?\bwatch\s*:\s*\[([^\]]*)\]/g;
const WATCH_OBJECT = /export\s+const\s+(\w+)\s*(?::[^=]+)?=\s*\{\s*watch\s*:\s*\[([^\]]*)\]/g;

function codeFacts(sources: Record<string, string>): CodeFacts {
  const facts: CodeFacts = {
    triggerReads: new Map(),
    triggerAssigns: new Map(),
    handlerReads: new Map(),
    handlerWrites: new Map(),
    handled: new Set(),
    sharedAny: false,
    words: new Set(),
    code: "",
  };
  for (const [path, text] of Object.entries(sources)) {
    const folder = folderOf(path);
    if (folder === "triggers" || folder === "handlers" || folder === "lib") {
      for (const w of text.matchAll(/[A-Za-z_][\w.\-/]*/g)) facts.words.add(w[0]);
      for (const w of text.matchAll(/[A-Za-z_]\w*/g)) facts.words.add(w[0]);
      facts.code += `${text}\n`;
      for (const m of text.matchAll(/\bshared\.write\(\s*([^,)]+)/g)) {
        if (literalPattern(m[1]) === undefined) facts.sharedAny = true;
      }
    }
    if (folder === "triggers") {
      for (const re of [WATCH_DECL, WATCH_OBJECT]) {
        for (const m of text.matchAll(re)) {
          const reads = facts.triggerReads.get(m[1]) ?? emptyReads();
          for (const w of m[2].matchAll(/["'`]([^"'`]+)["'`]/g)) {
            const watch = w[1];
            const i = watch.indexOf(":");
            const kind = watch.slice(0, i);
            const rest = watch.slice(i + 1);
            if (kind === "var" && rest !== "*") reads.vars.add(rest.split(".")[0]);
            else if (kind === "file") reads.files.add(rest.replace(/^\/+/, ""));
            else if (kind === "shared") reads.shared.add(rest.replace(/^\/+/, ""));
            else if (kind === "child" || kind === "job" || kind === "children") {
              reads.children = true;
            }
          }
          facts.triggerReads.set(m[1], reads);
        }
      }
      for (const [name, assigned] of assignedVariables(text))
        facts.triggerAssigns.set(name, assigned);
      // An assign made by a helper of the file counts for each trigger that watches the variable.
      const anywhere = assignKeysAnywhere(text);
      for (const [name, reads] of facts.triggerReads) {
        if (!text.includes(`const ${name}`)) continue;
        const set = facts.triggerAssigns.get(name) ?? new Set<string>();
        for (const v of reads.vars) if (anywhere.has(v)) set.add(v);
        facts.triggerAssigns.set(name, set);
      }
    } else if (folder === "handlers") {
      for (const name of exportNames(text)) facts.handled.add(name);
      for (const [name, body] of exportTexts(text)) {
        const w = facts.handlerWrites.get(name) ?? {
          vars: new Set(),
          files: new Set(),
          shared: new Set(),
        };
        for (const m of body.matchAll(/\bvariables(?:\.(\w+)|\[\s*["'](\w+)["']\s*\])\s*=(?!=)/g)) {
          w.vars.add(m[1] ?? m[2]);
        }
        for (const m of body.matchAll(/\b(files|shared)\.write\(\s*([^,)]+)/g)) {
          const pattern = literalPattern(m[2]);
          if (pattern !== undefined) (m[1] === "files" ? w.files : w.shared).add(pattern);
        }
        facts.handlerWrites.set(name, w);
      }
      for (const [name, read] of handlerVariableReads(text)) {
        const set = facts.handlerReads.get(name) ?? new Set<string>();
        for (const r of read) set.add(r);
        facts.handlerReads.set(name, set);
      }
    }
  }
  return facts;
}

// ---------------------------------------------------------------------------------------------
// One process

/** The file cell a written or read path belongs to: a declared pattern it matches, else itself. */
function fileCellOf(path: string, patterns: readonly string[]): CellId {
  const p = path.replace(/^\.?\/+/, "");
  if (!isPathPattern(p)) {
    const pattern = patterns.find((x) => matchesPathPattern(x, p));
    return fileCell(pattern ?? p);
  }
  const declared = patterns.find((x) => x === p || matchesPathPattern(x, p.replace(/\*/g, "x")));
  return fileCell(declared ?? p);
}

/** Every declared file pattern of a chart (`out/*.md`). */
function declaredPatterns(chart: ProcessState): string[] {
  const out = new Set<string>();
  const walk = (s: ProcessState) => {
    for (const side of [s.inputs, s.outputs, s.cells]) {
      for (const f of side?.files ?? []) {
        if (typeof f?.path === "string" && isPathPattern(f.path))
          out.add(f.path.replace(/^\/+/, ""));
      }
    }
    for (const c of s.states ?? []) walk(c);
  };
  walk(chart);
  return [...out];
}

/** The analysis of one process. */
export function analyzeProcess(process: ParsedProcess): ProcessScopes {
  const { chart, manifest } = process;
  const facts = codeFacts(process.sources);
  const patterns = declaredPatterns(chart);
  const nodes = indexStates(chart);
  const parameters = Object.keys(manifest.parameters?.properties ?? {});
  const engineCells = new Set<CellId>();
  const states: StateAccess[] = [];

  for (const node of nodes) {
    const c = node.config;
    const reads = emptyReads();
    const writes = new Set<CellId>();
    const declaredReads = new Set<CellId>();
    const creates = new Set<CellId>();
    const sharedWrites: SharedWrite[] = [];
    let spawn: SpawnFlow | undefined;
    for (const v of c.inputs?.variables ?? []) {
      if (v.required !== false || node.isLeaf) declaredReads.add(varCell(v.name));
    }
    for (const f of c.inputs?.files ?? []) {
      if (f.required !== false || node.isLeaf) declaredReads.add(fileCellOf(f.path, patterns));
    }
    for (const v of c.outputs?.variables ?? []) {
      const id = varCell(v.name);
      if (v.name === "event" && c.table) engineCells.add(id);
      writes.add(id);
      if (v.creates) creates.add(id);
    }
    for (const f of c.outputs?.files ?? []) {
      const id = fileCellOf(f.path, patterns);
      writes.add(id);
      if (f.creates) creates.add(id);
    }
    if (node.isLeaf) {
      for (const rule of c.table ?? []) {
        readExpression(rule.when, reads);
        readExpression(rule.reason, reads);
        for (const [name, value] of Object.entries(rule.set ?? {})) {
          writes.add(varCell(name));
          readExpression(value, reads);
        }
      }
      if (c.rounds || reaskFormsOf(c).length) {
        const counter = varCell(roundsCounterOf(c.key, c.rounds));
        engineCells.add(counter);
        writes.add(counter);
      }
      readTemplates(
        Object.values(c.asks ?? {}).map((a) => ({ ...(a as object), defaults: undefined })),
        reads,
      );
      for (const ask of Object.values(c.asks ?? {})) {
        for (const value of Object.values(
          (ask as { defaults?: Record<string, string> }).defaults ?? {},
        )) {
          readExpression(value, reads);
        }
      }
      for (const w of c.write ?? []) {
        readExpression(w.content, reads);
        readExpression(w.when, reads);
        const ast = parseExpression(w.path);
        if (!ast) continue;
        const pattern = expressionPattern(ast);
        collect(ast, reads);
        if (w.shared) sharedWrites.push(pattern);
        else writes.add(fileCellOf(pattern.path, patterns));
      }
      if (c.spawn) {
        const s = c.spawn;
        readExpression(s.forEach, reads);
        readExpression(s.key, reads);
        readExpression(s.skipIf, reads);
        const bound: SpawnFlow["parameters"] = [];
        for (const [name, expr] of Object.entries(s.parameters ?? {})) {
          const r = emptyReads();
          readExpression(expr, r);
          for (const v of r.vars) reads.vars.add(v);
          for (const p of r.params) reads.params.add(p);
          for (const p of r.shared) reads.shared.add(p);
          bound.push({ name, perItem: r.item });
        }
        if (s.into) writes.add(varCell(s.into));
        spawn = {
          processes: [s.process],
          forEach: s.forEach,
          parameters: bound,
          ...(s.into ? { into: s.into } : {}),
        };
      }
      for (const at of Object.keys((c.at as Record<string, unknown> | undefined) ?? {})) {
        reads.vars.add(at.split(".")[0]);
      }
      const trigger = facts.triggerReads.get(c.key);
      if (trigger) {
        for (const v of trigger.vars) reads.vars.add(v);
        for (const f of trigger.files) reads.files.add(f);
        for (const p of trigger.shared) reads.shared.add(p);
        if (trigger.children) reads.children = true;
      }
      for (const v of facts.triggerAssigns.get(c.key) ?? []) writes.add(varCell(v));
      for (const v of facts.handlerReads.get(c.key) ?? []) reads.vars.add(v);
      const written = facts.handlerWrites.get(c.key);
      for (const v of written?.vars ?? []) writes.add(varCell(v));
      for (const f of written?.files ?? []) writes.add(fileCellOf(f, patterns));
      for (const p of written?.shared ?? []) sharedWrites.push({ path: p, keys: [] });
    }
    if (!spawn && c.spawns?.length) {
      spawn = { processes: c.spawns.map((s) => s.process), parameters: [] };
    }
    const read = new Set<CellId>(declaredReads);
    for (const v of reads.vars) {
      if (v === "*") continue;
      if (parameters.includes(v) && !writes.has(varCell(v))) reads.params.add(v);
      else read.add(varCell(v));
    }
    for (const f of reads.files) if (f !== "*") read.add(fileCellOf(f, patterns));
    const roles: StateAccess["roles"] = [];
    if (process.prompts[c.key] !== undefined) roles.push("agent");
    if (Object.keys(c.asks ?? {}).length) roles.push("person");
    if (facts.handled.has(c.key)) roles.push("code");
    states.push({
      key: c.key,
      path: node.path,
      leaf: node.isLeaf,
      roles,
      reads: [...read].filter(isCell).sort(),
      writes: [...writes].filter(isCell).sort(),
      creates: [...creates].filter(isCell).sort(),
      sharedReads: [...reads.shared].filter((p) => p !== "*").sort(),
      sharedWrites,
      ...(spawn ? { spawn } : {}),
      joins: reads.children,
    });
  }

  // Cells: users (leaves), scope, declarations.
  const cells = new Map<CellId, Cell>();
  const cellOf = (id: CellId): Cell => {
    let cell = cells.get(id);
    if (!cell) {
      cell = {
        id,
        kind: isVariableCell(id) ? "variable" : "file",
        name: cellName(id),
        readers: [],
        writers: [],
        creators: [],
        scope: [],
        declaredAt: [],
        cellsAt: [],
        engine: engineCells.has(id),
        imported: false,
      };
      cells.set(id, cell);
    }
    return cell;
  };
  const users = new Map<CellId, string[][]>();
  for (const s of states) {
    if (!s.leaf) continue;
    for (const id of s.reads) cellOf(id).readers.push(s.key);
    for (const id of s.writes) cellOf(id).writers.push(s.key);
    for (const id of s.creates) cellOf(id).creators.push(s.key);
    for (const id of new Set([...s.reads, ...s.writes])) {
      users.set(id, [...(users.get(id) ?? []), s.path]);
    }
  }
  const declare = (state: ProcessState, path: string[]) => {
    for (const side of ["cells", "inputs", "outputs"] as const) {
      const specs = state[side];
      for (const v of specs?.variables ?? []) {
        const cell = cells.get(varCell(v.name));
        if (!cell) continue;
        cell.declaredAt.push(path);
        if (side === "cells") cell.cellsAt.push(path);
      }
      for (const f of specs?.files ?? []) {
        const cell = cells.get(fileCellOf(f.path, patterns));
        if (!cell) continue;
        cell.declaredAt.push(path);
        if (side === "cells") cell.cellsAt.push(path);
      }
    }
  };
  declare(chart, [chart.key]);
  for (const n of nodes) if (!n.isLeaf) declare(n.config, n.path);
  // Cells declared in `cells` that no leaf uses are still cells (D2 reports them).
  const addDeclaredOnly = (state: ProcessState, path: string[]) => {
    for (const v of state.cells?.variables ?? []) {
      if (!isCell(varCell(v.name))) continue;
      const cell = cellOf(varCell(v.name));
      if (!cell.cellsAt.some((p) => pathId(p) === pathId(path))) {
        cell.cellsAt.push(path);
        cell.declaredAt.push(path);
      }
    }
    for (const f of state.cells?.files ?? []) {
      if (!isCell(fileCellOf(f.path, patterns))) continue;
      const cell = cellOf(fileCellOf(f.path, patterns));
      if (!cell.cellsAt.some((p) => pathId(p) === pathId(path))) {
        cell.cellsAt.push(path);
        cell.declaredAt.push(path);
      }
    }
  };
  addDeclaredOnly(chart, [chart.key]);
  for (const n of nodes) if (!n.isLeaf) addDeclaredOnly(n.config, n.path);
  const importedFiles = (manifest.imports?.files ?? []).map((f) => fileCellOf(f.path, patterns));
  for (const cell of cells.values()) {
    const paths = users.get(cell.id) ?? [];
    cell.scope = paths.length === 1 ? paths[0] : commonAncestor(paths, chart.key);
    cell.imported =
      (cell.kind === "variable" && parameters.includes(cell.name)) ||
      importedFiles.includes(cell.id);
    if (cell.imported) cell.declaredAt.push([chart.key]);
    cell.readers.sort();
    cell.writers.sort();
  }

  // Contracts of composites.
  const contracts: CompositeContract[] = [];
  for (const n of [{ path: [chart.key], isLeaf: false }, ...nodes]) {
    if (n.isLeaf) continue;
    const id = pathId(n.path);
    const inside: CellId[] = [];
    const readFromOutside = new Set<CellId>();
    const writtenUp = new Set<CellId>();
    const readBy = new Map<CellId, string[]>();
    const writtenBy = new Map<CellId, string[]>();
    const note = (by: Map<CellId, string[]>, cid: CellId, path: string[]) =>
      by.set(cid, [...(by.get(cid) ?? []), pathId(path)]);
    for (const cell of cells.values()) {
      if (cell.engine) continue;
      if (pathId(cell.scope) === id) inside.push(cell.id);
    }
    for (const s of states) {
      if (!s.leaf || !pathId(s.path).startsWith(`${id}/`)) continue;
      for (const cid of s.reads) {
        const cell = cells.get(cid);
        if (cell && !cell.engine && !isWithin(cell.scope, n.path)) {
          readFromOutside.add(cid);
          note(readBy, cid, s.path);
        }
      }
      for (const cid of s.writes) {
        const cell = cells.get(cid);
        if (cell && !cell.engine && !isWithin(cell.scope, n.path)) {
          writtenUp.add(cid);
          note(writtenBy, cid, s.path);
        }
      }
    }
    // the cells written up that the composite declares as its own outputs (a phase's result)
    const config = "config" in n ? (n.config as ProcessState) : chart;
    const declaredOut = new Set<CellId>([
      ...(config.outputs?.variables ?? []).map((v) => varCell(v.name)),
      ...(config.outputs?.files ?? []).map((f) => fileCellOf(f.path, patterns)),
    ]);
    contracts.push({
      path: n.path,
      inside: inside.sort(),
      readFromOutside: [...readFromOutside].sort(),
      writtenUp: [...writtenUp].sort(),
      outputs: [...writtenUp].filter((c) => declaredOut.has(c)).sort(),
      handedOn: [...writtenUp]
        .filter((c) => writtenBy.get(c)?.some((w) => readBy.get(c)?.some((r) => r !== w)))
        .sort(),
      ...(goesRound(config.transitions) ? { loops: true } : {}),
    });
  }

  // The process's interface.
  const required = new Set(manifest.parameters?.required ?? []);
  const sharedReads = new Set<string>();
  for (const s of states) for (const p of s.sharedReads) sharedReads.add(p);
  for (const p of manifest.imports?.shared ?? []) sharedReads.add(p.path);
  const exported: SharedWrite[] = [];
  const declaredExports = manifest.exports?.shared ?? [];
  for (const s of states) {
    for (const w of s.sharedWrites) {
      if (exported.some((e) => e.path === w.path)) continue;
      const declared = declaredExports.find(
        (d) => d.path === w.path || matchesPathPattern(d.path, w.path.replace(/\*/g, "x")),
      );
      exported.push({ ...w, ...(declared?.merge ? { merge: true } : {}) });
    }
  }
  for (const d of declaredExports) {
    if (!exported.some((e) => e.path === d.path)) {
      exported.push({ path: d.path, keys: [], ...(d.merge ? { merge: true } : {}) });
    }
  }
  const ends = new Set<string>();
  for (const [, event, to] of chart.transitions ?? []) if (to === "") ends.add(event);
  return {
    process: process.name,
    codeWords: facts.words,
    code: facts.code,
    states,
    cells: [...cells.values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
    contracts,
    interface: {
      process: process.name,
      imports: {
        parameters: parameters.map((name) => ({ name, required: required.has(name) })),
        schema: manifest.parameters !== undefined,
        files: (manifest.imports?.files ?? []).map((f) => f.path),
        shared: [...sharedReads].sort(),
      },
      exports: {
        shared: exported,
        sharedAny: facts.sharedAny,
        ends: [...ends],
        outputs: [
          ...(chart.outputs?.variables ?? []).map((v) => varCell(v.name)),
          ...(chart.outputs?.files ?? []).map((f) => fileCell(f.path)),
        ],
      },
    },
  };
}

function commonAncestor(paths: string[][], root: string): string[] {
  if (!paths.length) return [root];
  // A leaf's own path is not a common ancestor of it and another: compare their parents.
  const parents = paths.map((p) => p.slice(0, -1));
  const out: string[] = [];
  for (let i = 0; ; i++) {
    const key = parents[0][i];
    if (key === undefined || parents.some((p) => p[i] !== key)) break;
    out.push(key);
  }
  return out.length ? out : [root];
}

const isWithin = (path: readonly string[], ancestor: readonly string[]) =>
  path.length >= ancestor.length && ancestor.every((k, i) => path[i] === k);

/** Data-flow edges of a process: each cell from each state that writes it to each that reads it. */
export function dataFlows(scopes: ProcessScopes): DataFlow[] {
  const out: DataFlow[] = [];
  for (const cell of scopes.cells) {
    if (cell.engine) continue;
    for (const from of cell.writers) {
      for (const to of cell.readers) if (to !== from) out.push({ cell: cell.id, from, to });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Rules

/** Whether two shared-path patterns may name one file. */
export function pathsOverlap(a: string, b: string): boolean {
  if (a === b) return true;
  const probe = (p: string) => p.replace(/\*/g, "x0");
  return matchesPathPattern(a, probe(b)) || matchesPathPattern(b, probe(a));
}

const where = (path: string[]) => path.join(" › ");

/** The D rules of one process (docs/data-scopes.md): one issue per scope, not per cell. */
export function scopeIssues(scopes: ProcessScopes): BuildIssue[] {
  const issues: BuildIssue[] = [];
  const add = (rule: string, path: string[], message: string, severity: Severity) =>
    issues.push({ rule, severity, process: scopes.process, path, message });
  const root = scopes.states.length ? scopes.states[0].path[0] : scopes.process;

  // D1: a shared cell is declared at its users' nearest common ancestor, or above.
  const undeclared = new Map<string, string[]>();
  for (const cell of scopes.cells) {
    if (cell.engine || cell.imported) continue;
    const users = new Set([...cell.readers, ...cell.writers]);
    if (users.size < 2) continue;
    if (cell.declaredAt.some((p) => isWithin(cell.scope, p))) continue;
    const key = pathId(cell.scope);
    const below = cell.declaredAt.length
      ? ` (declared only at ${cell.declaredAt.map((p) => p[p.length - 1]).join(", ")})`
      : "";
    undeclared.set(key, [
      ...(undeclared.get(key) ?? []),
      `${cellLabel(cell.id)} (${[...users].sort().join(", ")})${below}`,
    ]);
  }
  for (const [key, list] of undeclared) {
    const path = key.split("/");
    add(
      "D1",
      path,
      `"${path[path.length - 1]}" scopes cells its states share without declaring them: ${list.join("; ")}; declare them in its cells (or inputs/outputs)`,
      "warning",
    );
  }

  // D2: a `cells` declaration where only one child (or none) uses the cell.
  for (const cell of scopes.cells) {
    if (cell.engine) continue;
    const userPaths = scopes.states
      .filter((s) => s.leaf && (s.reads.includes(cell.id) || s.writes.includes(cell.id)))
      .map((s) => s.path);
    for (const at of cell.cellsAt) {
      const inside = userPaths.filter((p) => isWithin(p, at) && p.length > at.length);
      if (inside.length < userPaths.length) continue;
      const branches = new Set(inside.map((p) => p[at.length]));
      if (branches.size >= 2) continue;
      if (cell.imported && at.length === 1) continue;
      const lower = [...branches][0];
      add(
        "D2",
        at,
        branches.size === 0
          ? `"${at[at.length - 1]}" declares ${cellLabel(cell.id)} in its cells, and no state inside uses it`
          : `"${at[at.length - 1]}" declares ${cellLabel(cell.id)} in its cells, but only "${lower}" uses it: declare it lower`,
        "warning",
      );
    }
  }

  // D3: a read with no writer. An error for a variable of a process with a parameter schema;
  // a warning for a file (a person may upload it) or where any start value may come in.
  const unwritten = { error: [] as string[], warning: [] as string[] };
  for (const cell of scopes.cells) {
    if (cell.engine || cell.imported || !cell.readers.length || cell.writers.length) continue;
    // Code that names the cell may write it in ways the analysis does not see.
    if (scopes.codeWords.has(cell.name)) continue;
    const sure = cell.kind === "variable" && scopes.interface.imports.schema;
    unwritten[sure ? "error" : "warning"].push(
      `${cellLabel(cell.id)} (${cell.readers.join(", ")})`,
    );
  }
  for (const severity of ["error", "warning"] as const) {
    if (!unwritten[severity].length) continue;
    add(
      "D3",
      [root],
      `reads cells no state writes: ${unwritten[severity].join("; ")}; write them in a state, make them parameters, or import them (process.json imports)`,
      severity,
    );
  }

  // D4: one creator per cell.
  for (const cell of scopes.cells) {
    if (cell.creators.length > 1) {
      add(
        "D4",
        [root],
        `${cellLabel(cell.id)} is created by ${cell.creators.join(" and ")}: one state creates a cell`,
        "warning",
      );
    }
  }

  // D5: a composite groups states that share no cell, or whose contract dwarfs what they share. A cell it
  // declares in its own `outputs` and its leaves write is data it hides too: its phase's result, produced inside
  // and handed on as one (a phase composite), so it counts with the cells it shares, not with those crossing it.
  // So does a cell one of its leaves writes and another reads, whoever else reads it.
  // A composite whose own states go round is a stage of its own: ungrouped, its loop would be lost among the others.
  for (const contract of scopes.contracts) {
    if (contract.path.length === 1 || contract.loops) continue;
    const name = contract.path[contract.path.length - 1];
    const handedOn = (contract.handedOn ?? []).filter((c) => !contract.outputs?.includes(c));
    const own = new Set([...(contract.outputs ?? []), ...handedOn]);
    const shared = contract.inside.length + own.size;
    const crossing = new Set(
      [...contract.readFromOutside, ...contract.writtenUp].filter((c) => !own.has(c)),
    ).size;
    if (!shared && crossing > 0) {
      add(
        "D5",
        contract.path,
        `"${name}" groups states that share no cell (${crossing} cross it): ungroup them, or group the states that share data`,
        "warning",
      );
    } else if (crossing >= 4 && crossing > 2 * shared) {
      add(
        "D5",
        contract.path,
        `"${name}" shares ${contract.inside.length + handedOn.length} cells inside${contract.outputs?.length ? ` and declares ${contract.outputs.length} outputs` : ""} and ${crossing} cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells`,
        "warning",
      );
    }
  }
  return issues;
}

/** The X rules across a library: export conflicts, shared reads nothing exports, undeclared exports. */
export function interfaceIssues(all: Map<string, ProcessScopes>): BuildIssue[] {
  const issues: BuildIssue[] = [];
  const add = (rule: string, process: string, path: string[], message: string, s: Severity) =>
    issues.push({ rule, severity: s, process, path, message });
  for (const [name, scopes] of all) {
    const root = scopes.states[0]?.path[0] ?? name;
    // X1: children that write one shared path.
    const children: Array<{ process: string; state: StateAccess }> = [];
    for (const s of scopes.states) {
      for (const child of s.spawn?.processes ?? []) children.push({ process: child, state: s });
      const flow = s.spawn;
      if (!flow?.forEach) continue;
      for (const child of flow.processes) {
        const exports = all.get(child)?.interface.exports.shared ?? [];
        for (const e of exports) {
          if (e.merge) continue;
          const keyed = e.keys.some((k) => flow.parameters.some((p) => p.name === k && p.perItem));
          if (keyed) continue;
          add(
            "X1",
            name,
            s.path,
            `spawns one "${child}" per item of ${flow.forEach}, and each writes shared "${e.path}"${e.keys.length ? ` keyed by ${e.keys.join(", ")}, which no parameter binds per item` : ""}: the children overwrite each other; key the path by a parameter bound to the item, or declare it merge-safe in ${child}'s exports`,
            "error",
          );
        }
      }
    }
    const writers = [
      { process: name, exports: scopes.interface.exports.shared },
      ...[...new Set(children.map((c) => c.process))].map((p) => ({
        process: p,
        exports: all.get(p)?.interface.exports.shared ?? [],
      })),
    ];
    for (let i = 0; i < writers.length; i++) {
      for (let j = i + 1; j < writers.length; j++) {
        for (const a of writers[i].exports) {
          for (const b of writers[j].exports) {
            if ((a.merge && b.merge) || !pathsOverlap(a.path, b.path)) continue;
            add(
              "X1",
              name,
              [root],
              `"${writers[i].process}" and "${writers[j].process}" both write shared "${a.path === b.path ? a.path : `${a.path}" and "${b.path}`}" in one run: give each its own path, or declare both merge-safe in their exports`,
              "error",
            );
          }
        }
      }
    }
    // X2: a shared read that no process of the library writes.
    const missing = scopes.interface.imports.shared.filter(
      (p) =>
        ![...all.values()].some(
          (other) =>
            other.interface.exports.shared.some((e) => pathsOverlap(e.path, p)) ||
            (other.interface.exports.sharedAny && other.code.includes(p.split("*")[0])),
        ),
    );
    if (missing.length) {
      add(
        "X2",
        name,
        [root],
        `reads shared ${missing.map((p) => `"${p}"`).join(", ")}, which no process of the library writes`,
        "error",
      );
    }
  }
  return issues;
}

/** X3 of one process: with `exports` declared, every shared write is one of them, and each is written. */
export function exportDeclarationIssues(
  process: ParsedProcess,
  scopes: ProcessScopes,
): BuildIssue[] {
  const declared = process.manifest.exports?.shared;
  if (!declared) return [];
  const issues: BuildIssue[] = [];
  const root = [process.chart.key];
  const written = scopes.states.flatMap((s) => s.sharedWrites.map((w) => w.path));
  const undeclared = [...new Set(written)].filter(
    (w) => !declared.some((d) => d.path === w || pathsOverlap(d.path, w)),
  );
  if (undeclared.length) {
    issues.push({
      rule: "X3",
      severity: "warning",
      process: process.name,
      path: root,
      message: `writes shared ${undeclared.map((p) => `"${p}"`).join(", ")}, not in its exports (process.json)`,
    });
  }
  const unwritten = declared.filter((d) => !written.some((w) => pathsOverlap(d.path, w)));
  if (unwritten.length && Object.keys(process.sources).every((p) => folderOf(p) !== "handlers")) {
    issues.push({
      rule: "X3",
      severity: "warning",
      process: process.name,
      path: root,
      message: `exports shared ${unwritten.map((d) => `"${d.path}"`).join(", ")}, which no state writes`,
    });
  }
  return issues;
}

// ---------------------------------------------------------------------------------------------
// Output

/** The cell table of a process: `cell, scope, readers, writers`, one line each. */
export function cellTable(scopes: ProcessScopes): string {
  const rows = scopes.cells
    .filter((c) => !c.engine)
    .map((c) => {
      const users = new Set([...c.readers, ...c.writers]);
      const scope =
        users.size <= 1 ? `local ${c.scope[c.scope.length - 1] ?? "-"}` : where(c.scope);
      const declared = c.declaredAt.some((p) => isWithin(c.scope, p)) || users.size <= 1;
      return [
        `${c.kind === "variable" ? "var" : "file"} ${c.name}`,
        `${scope}${declared ? "" : " (undeclared)"}${c.imported ? " (import)" : ""}`,
        c.readers.join(",") || "-",
        c.writers.join(",") || "-",
      ];
    });
  const header = ["cell", "scope", "readers", "writers"];
  const widths = header.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)));
  const line = (r: string[]) =>
    r
      .map((x, i) => (i === r.length - 1 ? x : x.padEnd(widths[i])))
      .join("  ")
      .trimEnd();
  const iface = scopes.interface;
  const lines = [`process ${scopes.process}`, line(header), ...rows.map(line)];
  const params = iface.imports.parameters.map((p) => p.name);
  lines.push(
    `imports: ${
      [
        params.length ? `parameters ${params.join(", ")}` : "",
        iface.imports.files.length ? `files ${iface.imports.files.join(", ")}` : "",
        iface.imports.shared.length ? `shared ${iface.imports.shared.join(", ")}` : "",
      ]
        .filter(Boolean)
        .join("; ") || "-"
    }`,
    `exports: ${
      [
        iface.exports.shared.length
          ? `shared ${iface.exports.shared.map((e) => `${e.path}${e.keys.length ? ` (by ${e.keys.join(", ")})` : ""}${e.merge ? " (merge)" : ""}`).join(", ")}`
          : "",
        iface.exports.ends.length ? `ends ${iface.exports.ends.join(", ")}` : "",
      ]
        .filter(Boolean)
        .join("; ") || "-"
    }`,
  );
  for (const c of scopes.contracts) {
    if (!c.inside.length && !c.readFromOutside.length && !c.writtenUp.length) continue;
    lines.push(
      `${where(c.path)}: shares ${c.inside.map(cellName).join(", ") || "-"}; reads from outside ${c.readFromOutside.map(cellName).join(", ") || "-"}; writes up ${c.writtenUp.map(cellName).join(", ") || "-"}${c.outputs?.length ? ` (its outputs ${c.outputs.map(cellName).join(", ")})` : ""}`,
    );
  }
  return `${lines.join("\n")}\n`;
}

/** The states of a chart's composite in the order its transitions reach them (breadth first). */
function reachOrder(state: ProcessState): { order: ProcessState[]; back: string[] } {
  const children = new Map((state.states ?? []).map((s) => [s.key, s]));
  const transitions = state.transitions ?? [];
  const order: ProcessState[] = [];
  const back: string[] = [];
  const seen = new Set<string>();
  const queue = transitions.filter(([from]) => from === "").map(([, , to]) => to);
  for (const k of queue) seen.add(k);
  while (queue.length) {
    const key = queue.shift() as string;
    const child = children.get(key);
    if (!child) continue;
    order.push(child);
    for (const [from, event, to] of transitions) {
      if (from !== key || to === "" || !children.has(to)) continue;
      if (seen.has(to)) {
        if (to !== key) back.push(`${key} —${event}→ ${to}`);
        continue;
      }
      seen.add(to);
      queue.push(to);
    }
  }
  for (const child of state.states ?? []) if (!seen.has(child.key)) order.push(child);
  return { order, back };
}

const ident = (s: string) => s.replace(/[^A-Za-z0-9_]/g, "_");
const roleList = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((r): r is string => typeof r === "string" && r.trim() !== "") : [];
/** The roles a form is addressed to: its addressee's (or `to`'s), else the state's, else the chart's one role. */
function askRoles(ask: unknown, state: ProcessState, chart: ProcessState): string[] {
  const a = (ask ?? {}) as { addressee?: { roles?: unknown }; to?: { roles?: unknown } };
  const own = roleList(a.addressee?.roles ?? a.to?.roles);
  if (own.length) return own;
  const st = roleList(state.roles);
  if (st.length) return st;
  const top = roleList(chart.roles);
  return top.length === 1 ? top : [];
}

/**
 * A Mermaid `sequenceDiagram` of a process and the processes it spawns, from their definitions
 * alone: participants are the processes, their agents, people (one participant per role), code and the run's shared data;
 * messages are spawns (with the parameters bound), forms asked, agent calls, shared writes and
 * reads, and the ends the parent joins on; order follows the transitions.
 */
export function sequenceDiagram(
  all: Map<string, ProcessScopes>,
  charts: Map<string, ProcessState>,
  top: string,
): string {
  const participants: string[] = [];
  const declared = new Set<string>();
  const participant = (id: string, line: string) => {
    if (declared.has(id)) return;
    declared.add(id);
    participants.push(line);
  };
  const body: string[] = [];
  const emit = (depth: number, line: string) => body.push(`${"  ".repeat(depth)}${line}`);
  const visit = (name: string, depth: number, stack: string[]) => {
    const scopes = all.get(name);
    const chart = charts.get(name);
    if (!scopes || !chart) return;
    const me = ident(name);
    participant(me, `participant ${me} as ${name}`);
    const byKey = new Map(scopes.states.map((s) => [pathId(s.path), s]));
    const walk = (state: ProcessState, path: string[]) => {
      const { order, back } = reachOrder(state);
      for (const child of order) {
        const childPath = [...path, child.key];
        const access = byKey.get(pathId(childPath));
        if (child.states?.length) {
          emit(depth, `Note over ${me}: ${child.key}`);
          walk(child, childPath);
          continue;
        }
        if (!access) continue;
        for (const [id, ask] of Object.entries(child.asks ?? {})) {
          // One participant per role: the ask's addressee, else the state's roles, else the chart's one role.
          const roles = askRoles(ask, child, chart);
          const who = roles.length ? `role_${ident(roles[0])}` : "Person";
          if (roles.length)
            for (const r of roles)
              participant(`role_${ident(r)}`, `actor role_${ident(r)} as ${r}`);
          else participant("Person", "actor Person");
          const others = roles.length > 1 ? ` (or ${roles.slice(1).join(", ")})` : "";
          emit(depth, `${me}->>${who}: ${child.key}: asks ${id}${others}`);
          emit(depth, `${who}-->>${me}: answers ${id}`);
        }
        if (access.roles.includes("agent")) {
          const agent = `${me}_agent`;
          participant(agent, `participant ${agent} as ${name} agent`);
          const ins = access.reads.map(cellName).join(", ");
          const outs = access.writes
            .filter((w) => w !== varCell("event"))
            .map(cellName)
            .join(", ");
          emit(depth, `${me}->>${agent}: ${child.key}${ins ? ` (${ins})` : ""}`);
          emit(depth, `${agent}-->>${me}: ${outs || "done"}`);
        }
        if (access.roles.includes("code")) {
          participant("System", "participant System as Outside systems");
          emit(depth, `${me}->>System: ${child.key} (handler)`);
        }
        for (const p of access.sharedReads) {
          participant("Shared", "participant Shared as Run's shared data");
          emit(depth, `Shared-->>${me}: ${child.key} reads ${p}`);
        }
        for (const w of access.sharedWrites) {
          participant("Shared", "participant Shared as Run's shared data");
          emit(depth, `${me}->>Shared: ${child.key} writes ${w.path}`);
        }
        for (const target of access.spawn?.processes ?? []) {
          const them = ident(target);
          participant(them, `participant ${them} as ${target}`);
          const params = access.spawn?.parameters.map((p) => p.name).join(", ");
          const loop = access.spawn?.forEach;
          if (loop) emit(depth, `loop each item of ${loop}`);
          const d = loop ? depth + 1 : depth;
          emit(d, `${me}->>+${them}: ${child.key} spawns ${target}${params ? ` (${params})` : ""}`);
          if (stack.includes(target)) emit(d + 1, `Note over ${them}: (recursive)`);
          else visit(target, d + 1, [...stack, target]);
          const ends = all.get(target)?.interface.exports.ends ?? [];
          emit(
            d,
            `${them}-->>-${me}: ${ends.join(" | ") || "ends"}${access.joins ? ` (${child.key} joins)` : ""}`,
          );
          if (loop) emit(depth, "end");
        }
      }
      for (const b of back) emit(depth, `Note over ${me}: again: ${b}`);
    };
    walk(chart, [chart.key]);
  };
  visit(top, 1, [top]);
  return ["sequenceDiagram", ...participants.map((p) => `  ${p}`), ...body].join("\n").concat("\n");
}

/** The analysis of every process of a library. */
export function analyzeLibrary(processes: Map<string, ParsedProcess>): Map<string, ProcessScopes> {
  const out = new Map<string, ProcessScopes>();
  for (const [name, p] of processes) out.set(name, analyzeProcess(p));
  return out;
}
