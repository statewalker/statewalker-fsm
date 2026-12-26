import { validate as validateChart } from "@statewalker/fsm-validator";
import { agentModelProblems } from "./agent-models.ts";
import {
  agentBlockOf,
  FILE_READING_TOOL,
  FILE_WRITING_TOOL,
  INDIRECT_WRITING_TOOLS,
  indexStates,
  normalizeChart,
  type StateNode,
  toValidatorConfig,
} from "./chart.ts";
import { BUILT_IN_CLEANUP_KINDS } from "./cleanup-kinds.ts";
import { continuationProblems } from "./continuation.ts";
import { ENGINE_EVENTS } from "./engine-events.ts";
import {
  assignable,
  celTypeOf,
  chartVariableSchemas,
  compileTable,
  reaskFormsOf,
  sendBackEventOf,
  tableFires,
  triggerReaskOf,
} from "./event-tables.ts";
import { instancePathProblem } from "./instance-paths.ts";
import { manifestProblems } from "./manifest.ts";
import { chartKeysOf, isStepCode, readMigrationSteps } from "./migrations.ts";
import { ParametersError, startParameters } from "./parameters.ts";
import { isPathPattern, matchesPathPattern, pathPatternProblem } from "./path-patterns.ts";
import { normalizeAsks, type StateSurfaces, surfaceProblems } from "./requests.ts";
import { revisitedStates } from "./revisits.ts";
import { analyzeLibrary, exportDeclarationIssues, interfaceIssues, scopeIssues } from "./scopes.ts";
import {
  folderOf,
  isDefinitionFile,
  isInCodeFolder,
  promptFile,
  promptOf,
  SOURCE_FILES,
  sourcePath,
  surfaceStateOf,
} from "./source-layout.ts";
import {
  assignedVariables,
  exportNames,
  handlerVariableReads,
  inputReads,
  literalPaths,
  returnedEvents,
  scanImports,
  spawnedNames,
  type TriggerReturns,
} from "./sources.ts";
import { agentTimeoutProblem, timerProblems } from "./timers.ts";
import { TRIGGERS_MODULE } from "./trigger-api.ts";
import type {
  BuildIssue,
  DataSpecs,
  JsonSchema,
  LibraryFiles,
  LibraryValidation,
  ParsedProcess,
  ProcessManifest,
  ProcessState,
  Severity,
} from "./types.ts";

const CODE_FILE = /\.(ts|js|mjs)$/;

/** The package whose types process code may import (`import type` only). */
export const CONTRACT_PACKAGE = "@statewalker/fsm.process";

/** Resolves `specifier` against the folder of `from`; undefined when it leaves the root. */
function resolvePath(from: string, specifier: string): string | undefined {
  const parts = from.split("/").slice(0, -1);
  for (const segment of specifier.split("/")) {
    if (segment === "" || segment === ".") continue;
    if (segment === "..") {
      if (!parts.length) return undefined;
      parts.pop();
    } else parts.push(segment);
  }
  return parts.join("/");
}

/**
 * P5: a declared path is a path in the instance's files (instance-paths.ts), not a URI. An output
 * path may be a pattern (path-patterns.ts, #428); an input path may not.
 */
function pathProblem(path: string, input: boolean): string | undefined {
  if (/^[a-zA-Z][\w+.-]*:/.test(path)) return "is a URI, not a path";
  if (input && isPathPattern(path)) {
    return 'has "*" or "?": an input file is not a pattern, declare each file it needs';
  }
  return pathPatternProblem(path);
}

/** The names of the variables `specs` declares; entries that are not specs are skipped. */
const variableNames = (specs: DataSpecs | undefined): string[] =>
  (Array.isArray(specs?.variables) ? specs.variables : []).flatMap((v) =>
    typeof v === "object" && v !== null && typeof v.name === "string" ? [v.name] : [],
  );

/** The folders whose code `ctx.files` and display blocks are written in (P5's literal paths). */
const INSTANCE_CODE = /^(handlers|exits|cleanups|lib)\//;

/** The transitions that leave `node` (its parent's `[from, event, to]`, `from` its key or `*`). */
function transitionsFrom(node: StateNode): Array<[string, string, string]> {
  const parent = node.ancestors[0];
  return (parent?.transitions ?? []).filter(([from]) => from === node.config.key || from === "*");
}

/**
 * B2 for a table leaf's declared spawn: its parameters (CEL types by name) against the child's
 * parameter schema: no undeclared one where the schema is closed, every required one given, each
 * of a type the child's declares.
 */
function declaredSpawnProblems(
  types: Record<string, string>,
  schema: JsonSchema | undefined,
): string[] {
  const out: string[] = [];
  const properties = schema?.properties ?? {};
  const closed = !schema || schema.additionalProperties === false;
  for (const [name, type] of Object.entries(types)) {
    const prop = properties[name];
    if (!prop) {
      if (closed) out.push(`the parameter "${name}" is not one the child declares`);
      continue;
    }
    const expected = celTypeOf(prop);
    const wanted = typeof expected === "string" ? expected : "map<string, dyn>";
    if (!assignable(type, wanted)) {
      out.push(`the parameter "${name}" is of type ${type}, not ${wanted}`);
    }
  }
  for (const required of schema?.required ?? []) {
    if (!(required in types)) out.push(`the required parameter "${required}" is not given`);
  }
  return out;
}

/**
 * E1 for a leaf without an events table (a trigger leaf): its declarative entry. Without a
 * handler the engine opens its forms (`${}` texts, `defaults`), writes its files and spawns its
 * children, so they check as a table leaf's entry does; with a handler it does neither its
 * `spawn` nor its `write`. An agent state's asks are its agent's: not checked here.
 */
function entryProblems(
  chart: ProcessState,
  manifest: ProcessManifest | undefined,
  node: StateNode,
  handler: boolean,
  spawnTypes?: Map<string, Record<string, string>>,
): Array<{ where?: string; message: string }> {
  const c = node.config;
  const out: Array<{ where?: string; message: string }> = [];
  if (handler) {
    for (const field of ["spawn", "write"] as const) {
      if (c[field] === undefined) continue;
      out.push({
        where: field,
        message: `leaf "${c.key}" has a handler in handlers/ and a declared ${field}: the engine does the ${field} only for a leaf without a handler; keep one of them`,
      });
    }
    return out;
  }
  if (!Object.keys(c.asks ?? {}).length && c.spawn === undefined && !c.write?.length) return out;
  const { problems, spawnTypes: types } = compileTable({
    state: c,
    agent: false,
    ...(manifest?.parameters ? { parameters: manifest.parameters } : {}),
    variables: chartVariableSchemas(chart),
    ...(chart.constants ? { constants: chart.constants } : {}),
  });
  for (const p of problems) out.push({ where: p.where, message: p.message });
  if (c.spawn && types) spawnTypes?.set(c.key, types);
  return out;
}

/** E1: what is wrong with a leaf's events table. */
function tableProblems(
  chart: ProcessState,
  manifest: ProcessManifest | undefined,
  node: StateNode,
  agent: boolean,
  exported: boolean,
  handler: boolean,
  spawnTypes?: Map<string, Record<string, string>>,
): Array<{ where?: string; message: string }> {
  const c = node.config;
  const out: Array<{ where?: string; message: string }> = [];
  if (!node.isLeaf) {
    out.push({ message: `"${c.key}" is not a leaf: only a leaf has an events table` });
    return out;
  }
  if (exported) {
    out.push({
      message: `leaf "${c.key}" has an events table and a trigger in triggers/: keep one of them`,
    });
  }
  if (handler) {
    for (const field of ["spawn", "write"] as const) {
      if (c[field] === undefined) continue;
      out.push({
        where: field,
        message: `leaf "${c.key}" has a handler in handlers/ and a declared ${field}: the engine does the ${field} only for a leaf without a handler; keep one of them`,
      });
    }
  }
  const { problems, spawnTypes: types } = compileTable({
    state: c,
    agent,
    ...(manifest?.parameters ? { parameters: manifest.parameters } : {}),
    variables: chartVariableSchemas(chart),
    ...(chart.constants ? { constants: chart.constants } : {}),
  });
  for (const p of problems) out.push({ where: p.where, message: p.message });
  if (c.spawn && types) spawnTypes?.set(c.key, types);
  const leaving = transitionsFrom(node);
  const leaves = (event: string) => leaving.some(([, e]) => e === event || e === "*");
  (c.table ?? []).forEach((rule, i) => {
    if (!leaves(rule.event)) {
      out.push({
        where: `events[${i}]`,
        message: `the event "${rule.event}" has no transition from ${c.key}`,
      });
    }
  });
  if (c.rounds) {
    const form = !agent && reaskFormsOf(c).length > 0;
    if (!agent && !form) {
      out.push({
        where: "rounds",
        message: `"${c.key}" is not an agent state (no prompt) nor a form leaf whose rules test an answer (forms.<id>.value): rounds send an agent back or ask a form again`,
      });
    }
    const back = sendBackEventOf(c);
    if (!leaving.some(([, e, to]) => e === back && to === c.key)) {
      out.push({
        where: "rounds",
        message: form
          ? `rounds ask the form again with "${back}", whose transition leaves ${c.key}: remove it or route it to ["${c.key}", "${back}", "${c.key}"]`
          : `rounds send the agent back with "${back}": add the transition ["${c.key}", "${back}", "${c.key}"]`,
      });
    }
    if (!leaves(c.rounds.onExhausted)) {
      out.push({
        where: "rounds",
        message: `the event "${c.rounds.onExhausted}" (onExhausted) has no transition from ${c.key}`,
      });
    }
  }
  return out;
}

/** The text of a CEL string literal (`"a.md"`), or undefined when the expression is not one. */
function celStringLiteral(expression: string): string | undefined {
  const text = expression.trim();
  if (!/^"(?:[^"\\]|\\.)*"$/.test(text)) return undefined;
  try {
    return JSON.parse(text) as string;
  } catch {
    return undefined;
  }
}

/**
 * O1: each output a composite state (the root included) declares is produced inside it: a
 * descendant declares it as an output, a descendant's events table `set`s it (or its `spawn`
 * puts its keys `into` it), a descendant's trigger assigns it, or a descendant's table `write`s
 * the file (a path that is no literal may write any). A composite with a handler of its own
 * produces its outputs itself, and is not checked.
 */
function compositeOutputProblems(
  chart: ProcessState,
  nodes: StateNode[],
  triggerAssigns: Map<string, Set<string>>,
  handled: Set<string>,
): Array<{ path: string[]; message: string }> {
  type Produced = { variables: Set<string>; files: Set<string>; anyFile: boolean };
  const produced = new Map<ProcessState, Produced>();
  const of = (c: ProcessState) => {
    let p = produced.get(c);
    if (!p) {
      p = { variables: new Set(), files: new Set(), anyFile: false };
      produced.set(c, p);
    }
    return p;
  };
  for (const node of nodes) {
    const c = node.config;
    const variables = [
      ...(c.outputs?.variables ?? []).map((v) => v.name),
      ...(c.table ?? []).flatMap((rule) => Object.keys(rule.set ?? {})),
      ...(c.spawn?.into ? [c.spawn.into] : []),
      ...(triggerAssigns.get(c.key) ?? []),
    ];
    const files: string[] = (c.outputs?.files ?? []).map((f) => f.path);
    let anyFile = false;
    for (const w of c.write ?? []) {
      if (w.shared) continue;
      const literal = typeof w.path === "string" ? celStringLiteral(w.path) : undefined;
      if (literal === undefined) anyFile = true;
      else files.push(literal);
    }
    for (const ancestor of node.ancestors) {
      const p = of(ancestor);
      for (const v of variables) p.variables.add(v);
      for (const f of files) p.files.add(f);
      if (anyFile) p.anyFile = true;
    }
  }
  const out: Array<{ path: string[]; message: string }> = [];
  const composites = [
    { config: chart, path: [chart.key] },
    ...nodes.filter((n) => !n.isLeaf).map((n) => ({ config: n.config, path: n.path })),
  ];
  for (const { config: c, path } of composites) {
    if (handled.has(c.key)) continue;
    const p = of(c);
    const missing: string[] = [];
    for (const v of c.outputs?.variables ?? []) {
      if (!p.variables.has(v.name)) missing.push(`variable "${v.name}"`);
    }
    for (const f of c.outputs?.files ?? []) {
      if (p.anyFile || p.files.has(f.path)) continue;
      const pattern = isPathPattern(f.path);
      if (pattern && [...p.files].some((x) => !isPathPattern(x) && matchesPathPattern(f.path, x))) {
        continue;
      }
      missing.push(`file "${f.path}"`);
    }
    if (missing.length) {
      out.push({
        path,
        message: `composite state "${c.key}" declares outputs no state inside it produces: ${missing.join(", ")} (declare each as an output of a state inside it, or have a table set or write it)`,
      });
    }
  }
  return out;
}

/**
 * Validates a whole process library: every process's manifest, chart (fsm-validator's rules),
 * code and prompts, and the spawn graph between them. Rules: {@link buildRules}. The library is
 * valid when no issue is an error.
 */
export function validateLibrary(files: LibraryFiles): LibraryValidation {
  const issues: BuildIssue[] = [];
  const add = (
    rule: string,
    process: string | undefined,
    path: string[],
    message: string,
    severity: Severity = "error",
  ) => issues.push({ rule, severity, ...(process ? { process } : {}), path, message });

  // Group the files by process folder.
  const folders = new Map<string, Record<string, string>>();
  for (const [path, text] of Object.entries(files)) {
    const slash = path.indexOf("/");
    if (slash <= 0) continue;
    const folder = path.slice(0, slash);
    const inner = path.slice(slash + 1);
    if (!folders.has(folder)) folders.set(folder, {});
    (folders.get(folder) as Record<string, string>)[inner] = text;
  }

  const processes = new Map<string, ParsedProcess>();
  const chartSpawns = new Map<
    string,
    Array<{
      state: string[];
      process: string;
      parameters?: Record<string, unknown>;
      types?: Record<string, string>;
    }>
  >();

  for (const name of [...folders.keys()].sort()) {
    const folderFiles = folders.get(name) as Record<string, string>;

    // F1: the manifest.
    let manifest: ProcessManifest | undefined;
    const manifestPath = sourcePath(name, SOURCE_FILES.manifest);
    if (folderFiles[SOURCE_FILES.manifest] === undefined) {
      add("F1", name, [name], `${SOURCE_FILES.manifest} is missing`);
    } else {
      try {
        const value = JSON.parse(folderFiles[SOURCE_FILES.manifest]);
        const problems = manifestProblems(value, name);
        for (const p of problems) add("F1", name, [manifestPath], p);
        if (!problems.length) manifest = value as ProcessManifest;
      } catch (e) {
        add("F1", name, [manifestPath], `does not parse: ${(e as Error).message}`);
      }
    }

    // F2: the chart.
    let chart: ProcessState | undefined;
    if (folderFiles[SOURCE_FILES.chart] === undefined) {
      add("F2", name, [name], `${SOURCE_FILES.chart} is missing`);
    } else {
      try {
        const normalized = normalizeChart(JSON.parse(folderFiles[SOURCE_FILES.chart]));
        for (const p of normalized.problems) add("F2", name, p.path, p.message);
        if (!normalized.problems.length) chart = normalized.chart;
      } catch (e) {
        add(
          "F2",
          name,
          [sourcePath(name, SOURCE_FILES.chart)],
          `does not parse: ${(e as Error).message}`,
        );
      }
    }

    const definitionFiles: Record<string, string> = {};
    for (const path of Object.keys(folderFiles).sort()) {
      if (isDefinitionFile(path)) definitionFiles[path] = folderFiles[path];
    }
    const sources: Record<string, string> = {};
    for (const [path, text] of Object.entries(definitionFiles)) {
      if (isInCodeFolder(path) && CODE_FILE.test(path)) sources[path] = text;
    }
    const prompts: Record<string, string> = {};
    for (const [path, text] of Object.entries(definitionFiles)) {
      const prompt = promptOf(path);
      if (prompt !== undefined) prompts[prompt] = text;
    }

    // P6, P7: imports of process code.
    const codeSpawns = new Set<string>();
    for (const [path, text] of Object.entries(sources)) {
      for (const ref of scanImports(text)) {
        const where = [`${sourcePath(name, path)}:${ref.line}`];
        const s = ref.specifier;
        if (s.startsWith("node:")) {
          add("P7", name, where, `imports ${s}: process code runs on every runtime`);
        } else if (ref.dynamic) {
          add(
            "P6",
            name,
            where,
            `imports "${s}" dynamically: the build bundles static imports only`,
          );
        } else if (s.startsWith(".")) {
          const target = resolvePath(path, s);
          if (target === undefined) {
            add("P6", name, where, `imports "${s}", outside its process folder`);
          } else if (definitionFiles[target] === undefined) {
            add("P6", name, where, `imports "${s}", which is not a file of the process`);
          }
        } else if (s === TRIGGERS_MODULE) {
          // The trigger helpers: served by the bundler.
        } else if (s === CONTRACT_PACKAGE || s.startsWith(`${CONTRACT_PACKAGE}/`)) {
          if (!ref.typeOnly) {
            add("P6", name, where, `imports the engine: use \`import type\` from "${s}"`);
          }
        } else {
          add(
            "P6",
            name,
            where,
            `imports the package "${s}": process code imports only its own files, the engine's contract types and the trigger helpers ("${TRIGGERS_MODULE}")`,
          );
        }
      }
      for (const spawned of spawnedNames(text)) codeSpawns.add(spawned);
      // P5: literal paths into the instance's files (statewalker-fsm#305).
      if (INSTANCE_CODE.test(path)) {
        for (const literal of literalPaths(text)) {
          const problem = instancePathProblem(literal.path);
          if (problem) {
            add(
              "P5",
              name,
              [`${sourcePath(name, path)}:${literal.line}`],
              `${literal.where === "display" ? "display" : "ctx.files"} path ${JSON.stringify(literal.path)} ${problem}`,
            );
          }
        }
      }
    }

    if (!chart) continue;

    // fsm-validator's rules.
    const fsm = validateChart(toValidatorConfig(chart));
    for (const issue of fsm.issues) {
      if (issue.severity === "error" || issue.severity === "warning") {
        add(`fsm/${issue.rule}`, name, issue.path, issue.message, issue.severity);
      }
    }

    // C1: `continue` lists root end events, on the root only (continuation.ts).
    for (const p of continuationProblems(chart)) add("C1", name, p.path, p.message);

    const nodes = indexStates(chart);
    const stateKeys = new Set([chart.key, ...nodes.map((n) => n.config.key)]);

    // P3: names match states; collect triggers and handlers.
    const triggers = new Map<string, string>();
    const handled = new Set<string>(Object.keys(prompts).filter((k) => !k.startsWith("_")));
    const triggerEvents = new Map<string, TriggerReturns>();
    const triggerAssigns = new Map<string, Set<string>>();
    const standInReads = new Map<string, { path: string; names: Set<string> }>();
    const handlerReads = new Map<string, Array<{ path: string; names: Set<string> }>>();
    for (const [path, text] of Object.entries(sources)) {
      const folder = folderOf(path);
      if (folder === "lib") continue;
      if (folder === "migrations") {
        // M1: a step's code exports its `migrate` only (a file it imports is a helper).
        if (!isStepCode(path)) continue;
        const exported = exportNames(text);
        if (!exported.includes("migrate") || exported.some((e) => e !== "migrate")) {
          add("M1", name, [sourcePath(name, path)], "a step's code exports `migrate`, and only it");
        }
        continue;
      }
      if (folder === "handlers" && path.split("/").length < 3) {
        add("P3", name, [sourcePath(name, path)], "handlers live in handlers/<layer>/");
        continue;
      }
      for (const exported of exportNames(text)) {
        if (folder === "cleanups") {
          // A cleanup kind is named freely, but never after a built-in one (the engine's own).
          if (BUILT_IN_CLEANUP_KINDS.includes(exported)) {
            add(
              "P3",
              name,
              [sourcePath(name, path)],
              `exports "${exported}", a built-in cleanup kind`,
            );
          }
          continue;
        }
        if (!stateKeys.has(exported)) {
          add("P3", name, [sourcePath(name, path)], `exports "${exported}", which names no state`);
          continue;
        }
        if (folder === "triggers") {
          const other = triggers.get(exported);
          if (other) {
            add(
              "P3",
              name,
              [sourcePath(name, path)],
              `a second trigger for "${exported}" (first in ${other})`,
            );
          } else triggers.set(exported, path);
        } else if (folder === "handlers") handled.add(exported);
      }
      if (folder === "scripted") {
        for (const [fn, names] of inputReads(text)) standInReads.set(fn, { path, names });
      }
      if (folder === "handlers") {
        for (const [fn, names] of handlerVariableReads(text)) {
          handlerReads.set(fn, [...(handlerReads.get(fn) ?? []), { path, names }]);
        }
      }
      if (folder === "triggers") {
        for (const [fn, returns] of returnedEvents(text)) triggerEvents.set(fn, returns);
        for (const [fn, names] of assignedVariables(text)) triggerAssigns.set(fn, names);
        // P8: a trigger is a declaration, not a function.
        const functions = [
          /^export\s+(?:async\s+)?function\s*\*?\s*(\w+)/gm,
          // `export const X = (…) => …`, `= x => …`, `= async …`, `= function …`
          /^export\s+(?:const|let|var)\s+(\w+)\s*(?::[^=]+)?=\s*(?:async\b|function\b|\([^)]*\)\s*(?::[^=]+)?=>|\w+\s*=>)/gm,
        ];
        for (const m of functions.flatMap((re) => [...text.matchAll(re)])) {
          add(
            "P8",
            name,
            [sourcePath(name, path)],
            `trigger "${m[1]}" is a function: export observe({ watch }, view => event) or subscribe({ watch }, { init, on }) from "${TRIGGERS_MODULE}"`,
          );
        }
      }
    }
    for (const prompt of Object.keys(prompts)) {
      if (!prompt.startsWith("_") && !stateKeys.has(prompt)) {
        add(
          "P3",
          name,
          [sourcePath(name, promptFile(prompt))],
          `prompt "${prompt}" names no state`,
        );
      }
    }

    const spawns: Array<{
      state: string[];
      process: string;
      parameters?: Record<string, unknown>;
      /** A table leaf's declared spawn: its parameters' CEL types (B2 checks names and types). */
      types?: Record<string, string>;
    }> = [];
    const tableSpawnTypes = new Map<string, Record<string, string>>();
    const revisited = revisitedStates(chart);
    for (const node of [
      { config: chart, path: [chart.key], ancestors: [], isLeaf: false },
      ...nodes,
    ]) {
      const c = node.config;
      if (node.isLeaf) {
        // P1: a trigger per leaf, or its events table.
        if (!triggers.has(c.key) && !c.table)
          add(
            "P1",
            name,
            node.path,
            `leaf "${c.key}" has no trigger in triggers/ and no events table`,
          );
        // P2: only declared events.
        const proposed = c.table ? new Set(tableFires(c)) : triggerEvents.get(c.key)?.events;
        if (proposed) {
          const declared = new Set<string>();
          for (const s of [c, ...node.ancestors])
            for (const e of Object.keys(s.events ?? {})) declared.add(e);
          const undeclared = [...proposed].filter((e) => !declared.has(e));
          if (undeclared.length) {
            add(
              "P2",
              name,
              node.path,
              `trigger "${c.key}" proposes undeclared events: ${undeclared.join(", ")}`,
            );
          }
        }
        // P10: the leaf's own events are ones its trigger returns (statewalker-fsm#427), when
        // every value the trigger returns is known; a timer's events and the engine's are not
        // the trigger's to return.
        const returns = c.table
          ? { complete: true, events: new Set(tableFires(c)) }
          : triggerEvents.get(c.key);
        if (returns?.complete) {
          const sent = new Set<string>(Object.values(ENGINE_EVENTS));
          // A trigger form leaf's re-ask (and its rounds' exhaustion) is the engine's to send.
          const reask = c.table
            ? undefined
            : triggerReaskOf(c, transitionsFrom(node), prompts[c.key] !== undefined);
          if (reask) {
            sent.add(reask.event);
            if (reask.rounds) sent.add(reask.rounds.onExhausted);
          }
          for (const timers of [c.after, c.at]) {
            if (typeof timers !== "object" || timers === null) continue;
            for (const e of Object.values(timers)) if (typeof e === "string") sent.add(e);
          }
          for (const event of Object.keys(c.events ?? {})) {
            if (returns.events.has(event) || sent.has(event)) continue;
            add(
              "P10",
              name,
              node.path,
              `leaf "${c.key}" declares the event "${event}", but its trigger never returns it (it returns: ${[...returns.events].join(", ") || "none"})`,
              "warning",
            );
          }
        }
        // A3: a leaf's own agent block makes it an agent state only with its prompt
        // (statewalker-fsm#418): without one it runs as a plain leaf and waits for outputs.
        if (c.agent !== undefined && prompts[c.key] === undefined) {
          add(
            "A3",
            name,
            node.path,
            `leaf "${c.key}" has an agent block but no prompt: add ${sourcePath(name, promptFile(c.key))}, or remove the agent block (without a prompt it runs as a plain leaf, and no agent writes its outputs)`,
          );
        }
        // A1: an agent state can write its file outputs (Write, statewalker-fsm#333).
        if (prompts[c.key] !== undefined && c.outputs?.files?.length) {
          const tools = agentBlockOf([...node.ancestors].reverse().concat(c)).tools;
          const listed = Array.isArray(tools) ? tools : [];
          if (!listed.includes(FILE_WRITING_TOOL)) {
            const indirect = INDIRECT_WRITING_TOOLS.filter((t) => listed.includes(t));
            add(
              "A1",
              name,
              node.path,
              indirect.length
                ? `agent state "${c.key}" declares file outputs, but its agent.tools lists ${indirect.join(", ")} but not ${FILE_WRITING_TOOL}: a CLI agent may not write them, or only through the shell; list ${FILE_WRITING_TOOL}`
                : `agent state "${c.key}" declares file outputs, but its agent.tools lists no ${FILE_WRITING_TOOL}: a CLI agent cannot write them`,
              "warning",
            );
          }
        }
        // A4: an agent state visited again (a send-back, a loop) rewrites its file outputs: Claude
        // Code's Write refuses to overwrite a file the agent has not read in its session, and the
        // file from the earlier visit is there (statewalker-fsm#420).
        if (
          prompts[c.key] !== undefined &&
          c.outputs?.files?.length &&
          revisited.has(node.path.join("/"))
        ) {
          const tools = agentBlockOf([...node.ancestors].reverse().concat(c)).tools;
          const listed = Array.isArray(tools) ? tools : [];
          if (!listed.includes(FILE_READING_TOOL)) {
            add(
              "A4",
              name,
              node.path,
              `agent state "${c.key}" can be visited again (a send-back or a loop) and declares file outputs, but its agent.tools lists no ${FILE_READING_TOOL}: Claude Code's ${FILE_WRITING_TOOL} refuses to overwrite a file the agent has not read in its session, so a later visit cannot rewrite them; list ${FILE_READING_TOOL}`,
              "warning",
            );
          }
        }
        // A2: the agent does not get, as an output, a variable the state's trigger assigns
        // (statewalker-fsm#324): the agent can write it, and a guard on it may never pass.
        if (prompts[c.key] !== undefined) {
          const assigned = new Set<string>(triggerAssigns.get(c.key) ?? []);
          for (const rule of c.table ?? [])
            for (const v of Object.keys(rule.set ?? {})) assigned.add(v);
          for (const output of c.outputs?.variables ?? []) {
            if (!assigned.has(output.name)) continue;
            add(
              "A2",
              name,
              node.path,
              `agent state "${c.key}" declares the output "${output.name}", which its trigger assigns: the agent can write it, so a guard on it may never pass; keep the trigger's variable undeclared`,
              "warning",
            );
          }
        }
        // P4: declared outputs for a leaf that does work.
        // A form leaf (asks, no prompt) does its work through its forms: its handler opens them,
        // and what its trigger assigns needs no declaration.
        const formLeaf = prompts[c.key] === undefined && Object.keys(c.asks ?? {}).length > 0;
        if (
          handled.has(c.key) &&
          !formLeaf &&
          !(c.outputs?.files?.length || c.outputs?.variables?.length)
        ) {
          add(
            "P4",
            name,
            node.path,
            `leaf "${c.key}" has a handler or a prompt but declares no output`,
          );
        }
      }
      // A5: an agent block's timeout is one the engine reads (statewalker-fsm#438).
      const timeoutProblem = agentTimeoutProblem(
        (c.agent as { timeout?: unknown } | undefined)?.timeout,
      );
      if (timeoutProblem) add("A5", name, node.path, timeoutProblem);
      // A6: an agent block's tier, effort and model are ones the engine knows.
      for (const problem of agentModelProblems(c.agent)) {
        add("A6", name, node.path, problem.message, problem.warning ? "warning" : undefined);
      }
      // P9: a stand-in reads only the inputs its state declares.
      const reads = standInReads.get(c.key);
      if (reads) {
        const declared = (c.inputs?.variables ?? []).map((v) => v.name);
        for (const input of reads.names) {
          if (declared.includes(input)) continue;
          add(
            "P9",
            name,
            [sourcePath(name, reads.path)],
            `the stand-in of "${c.key}" reads the input "${input}", which "${c.key}" does not declare (declared: ${declared.join(", ") || "none"})`,
            "warning",
          );
        }
      }
      // P11: a handler reads only the variables its state declares (statewalker-fsm#436).
      for (const reads of handlerReads.get(c.key) ?? []) {
        const inputs = variableNames(c.inputs);
        const outputs = variableNames(c.outputs);
        for (const variable of reads.names) {
          if (inputs.includes(variable) || outputs.includes(variable)) continue;
          add(
            "P11",
            name,
            [sourcePath(name, reads.path)],
            `the handler of "${c.key}" reads the variable "${variable}", which "${c.key}" does not declare (inputs: ${inputs.join(", ") || "none"}; outputs: ${outputs.join(", ") || "none"})`,
            "warning",
          );
        }
      }
      // P5: paths stay in the run folder.
      const declared = [
        ...(c.inputs?.files ?? []).map((spec) => ({ spec, input: true })),
        ...(c.outputs?.files ?? []).map((spec) => ({ spec, input: false })),
      ];
      for (const { spec, input } of declared) {
        const problem =
          typeof spec.path === "string" ? pathProblem(spec.path, input) : "is not a string";
        if (problem) add("P5", name, node.path, `path ${JSON.stringify(spec.path)} ${problem}`);
      }
      // R1: the run commits the state asks for.
      if (c.commit !== undefined && c.commit !== "on-exit") {
        add("R1", name, node.path, `commit ${JSON.stringify(c.commit)} is not "on-exit"`);
      }
      for (const spec of [...(c.inputs?.files ?? []), ...(c.outputs?.files ?? [])]) {
        if (spec.commit !== undefined && spec.commit !== "on-write") {
          add(
            "R1",
            name,
            node.path,
            `the commit of ${JSON.stringify(spec.path)}, ${JSON.stringify(spec.commit)}, is not "on-write"`,
          );
        }
      }
      for (const s of c.spawns ?? []) spawns.push({ state: node.path, ...s });
      // T1: the state's timers.
      for (const p of timerProblems(c, node.ancestors, node.isLeaf)) add("T1", name, node.path, p);
      // H1: the requests the state asks.
      if (c.asks !== undefined) {
        const normalized = normalizeAsks(c.asks);
        for (const p of normalized.problems) add("H1", name, node.path, p);
        if (normalized.asks) c.asks = normalized.asks;
        else delete c.asks;
      }
      // E1: the events table against the chart.
      if (c.table) {
        for (const p of tableProblems(
          chart,
          manifest,
          node,
          prompts[c.key] !== undefined,
          triggers.has(c.key),
          handled.has(c.key) && prompts[c.key] === undefined,
          tableSpawnTypes,
        )) {
          add("E1", name, [...node.path, ...(p.where ? [p.where] : [])], p.message);
        }
        const types = tableSpawnTypes.get(c.key);
        if (c.spawn && types) {
          spawns.push({ state: [...node.path, "spawn"], process: c.spawn.process, types });
        }
      } else if (node.isLeaf && prompts[c.key] === undefined) {
        for (const p of entryProblems(chart, manifest, node, handled.has(c.key), tableSpawnTypes)) {
          add("E1", name, [...node.path, ...(p.where ? [p.where] : [])], p.message);
        }
        const types = tableSpawnTypes.get(c.key);
        if (c.spawn && types) {
          spawns.push({ state: [...node.path, "spawn"], process: c.spawn.process, types });
        }
      } else if (
        !node.isLeaf &&
        Object.keys(c.asks ?? {}).length &&
        !handled.has(c.key) &&
        prompts[c.key] === undefined
      ) {
        // H1: the engine opens the forms of a leaf without a handler; a composite's are opened
        // only by its handler.
        add(
          "H1",
          name,
          node.path,
          `composite "${c.key}" declares forms (${Object.keys(c.asks ?? {}).join(", ")}) and has no handler: nothing opens them; move them to a leaf, or open them in a handler`,
        );
      }
    }

    // O1: a composite's declared outputs are the contract of what its substates produce together.
    for (const p of compositeOutputProblems(chart, nodes, triggerAssigns, handled)) {
      add("O1", name, p.path, p.message);
    }

    // H2: hand-written surfaces.
    const surfaces: Record<string, StateSurfaces> = {};
    const configs = new Map([chart, ...nodes.map((n) => n.config)].map((c) => [c.key, c]));
    for (const [path, text] of Object.entries(definitionFiles)) {
      if (folderOf(path) !== "surfaces") continue;
      const where = [sourcePath(name, path)];
      const state = surfaceStateOf(path);
      const config = state !== undefined ? configs.get(state) : undefined;
      if (!config) {
        add("H2", name, where, "a surface file is surfaces/<State>.json, named after a state");
        continue;
      }
      let content: unknown;
      try {
        content = JSON.parse(text);
      } catch (e) {
        add("H2", name, where, `does not parse: ${(e as Error).message}`);
        continue;
      }
      const problems = surfaceProblems(content, config.asks);
      for (const p of problems) add("H2", name, where, p);
      if (!problems.length) surfaces[state as string] = content as StateSurfaces;
    }
    chartSpawns.set(name, spawns);

    // M1: the migration steps.
    const migrations = readMigrationSteps(definitionFiles, manifest?.version, chartKeysOf(chart));
    for (const p of migrations.problems) add("M1", name, [sourcePath(name, p.path)], p.message);

    if (manifest) {
      const names = new Set([...spawns.map((s) => s.process), ...codeSpawns]);
      processes.set(name, {
        name,
        manifest,
        chart,
        prompts,
        surfaces,
        sources,
        definitionFiles,
        spawns: [...names].sort(),
        migrations: migrations.steps,
      });
    }
    for (const spawned of codeSpawns) {
      if (!folders.has(spawned))
        add("B1", name, [name], `code spawns "${spawned}", which is not in the library`);
    }
  }

  // B1, B2: spawned processes exist and get matching parameters.
  for (const [name, spawns] of chartSpawns) {
    for (const s of spawns) {
      if (!folders.has(s.process)) {
        add("B1", name, s.state, `spawns "${s.process}", which is not in the library`);
        continue;
      }
      const child = processes.get(s.process);
      if (child && s.types) {
        for (const p of declaredSpawnProblems(s.types, child.manifest.parameters)) {
          add("B2", name, s.state, `spawns "${s.process}": ${p}`);
        }
        continue;
      }
      if (!child || s.parameters === undefined) continue;
      const schema = child.manifest.parameters ?? { type: "object", additionalProperties: false };
      try {
        startParameters(s.process, schema, s.parameters);
      } catch (error) {
        if (!(error instanceof ParametersError)) throw error;
        for (const problem of error.problems) {
          add("B2", name, s.state, `spawns "${s.process}": ${problem}`);
        }
      }
    }
  }

  // B3: no cycles in the spawn graph.
  const edges = new Map<string, string[]>();
  for (const [name, p] of processes)
    edges.set(
      name,
      p.spawns.filter((s) => folders.has(s)),
    );
  const reported = new Set<string>();
  const state = new Map<string, "visiting" | "done">();
  const visit = (name: string, stack: string[]) => {
    state.set(name, "visiting");
    for (const next of edges.get(name) ?? []) {
      if (state.get(next) === "visiting") {
        const cycle = [...stack.slice(stack.indexOf(next)), next];
        const id = [...cycle.slice(0, -1)].sort().join(",");
        if (!reported.has(id)) {
          reported.add(id);
          add("B3", cycle[0], [cycle[0]], `spawn cycle: ${cycle.join(" → ")}`);
        }
      } else if (!state.has(next)) visit(next, [...stack, next]);
    }
    state.set(name, "done");
  };
  for (const name of [...edges.keys()].sort()) if (!state.has(name)) visit(name, [name]);

  // D1-D5, X1-X3: data scopes and process interfaces (definitions/scopes.ts).
  const scopes = analyzeLibrary(processes);
  for (const [name, s] of scopes) {
    issues.push(...scopeIssues(s));
    const parsed = processes.get(name);
    if (parsed) issues.push(...exportDeclarationIssues(parsed, s));
  }
  issues.push(...interfaceIssues(scopes));

  return {
    valid: !issues.some((i) => i.severity === "error"),
    issues,
    processes,
  };
}
