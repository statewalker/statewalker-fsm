// Validates a loaded process: the 25 rules of @statewalker/fsm-validator, plus the engine's rules
// about how the process folder binds to its chart.
//
//   P1 every leaf has a trigger (its `trigger` field, or its key with a lower-case initial)
//   P2 a trigger yields only events its state declares (static scan of `yield "<event>"`);
//      a declared event no trigger yields literally is a warning
//   P3 handler and prompt names match states (a handler export or prompt for no state is an error)
//   P4 a state whose work is done by a handler or a prompt declares at least one output
//   P5 declared paths stay inside the workspace
//   P6 triggers, handlers and scripted stand-ins import nothing from the engine: only relative
//      process files, node: builtins, and `import type` from contract/

import { basename } from "node:path";
import {
  buildReport,
  formatReport,
  ruleDefinitions,
  type ValidationIssue,
  validate,
} from "@statewalker/fsm-validator";
import { triggerName } from "./loader.ts";
import { indexStates } from "./runtime.ts";
import type { ProcessDefinition } from "./types.ts";

export type ProcessIssue = {
  rule: string;
  severity: "error" | "warning";
  path: string[];
  message: string;
};
export type ProcessValidation = {
  valid: boolean;
  fsm: ValidationIssue[];
  process: ProcessIssue[];
  report: string;
};

export function validateProcess(def: ProcessDefinition, verbose = false): ProcessValidation {
  const fsm = validate(def.config);
  const issues: ProcessIssue[] = [];
  const add = (
    rule: string,
    path: string[],
    message: string,
    severity: "error" | "warning" = "error",
  ) => issues.push({ rule, severity, path, message });
  const nodes = indexStates(def.config);
  const keys = new Set(nodes.map((n) => n.key));
  const handled = new Set<string>([...Object.keys(def.prompts).filter((k) => !k.startsWith("_"))]);
  for (const layer of def.layers) for (const k of Object.keys(layer.handlers ?? {})) handled.add(k);

  // Which events each trigger yields literally.
  const yields = new Map<string, Set<string>>();
  for (const src of def.sources.filter((s) => s.kind === "trigger")) {
    for (const m of src.text.matchAll(
      /export\s+async\s+function\s*\*\s*(\w+)\s*\(([\s\S]*?)(?=\nexport\s|$)/g,
    )) {
      const events = new Set<string>();
      for (const y of m[2].matchAll(/yield\s+(?:\{\s*event:\s*)?["'`](\w+)["'`]/g))
        events.add(y[1]);
      // helpers that take event names as leading string arguments after ctx: retryOr(ctx, "a", "b", …)
      for (const y of m[2].matchAll(/\b\w+\(\s*ctx\s*,((?:\s*["']\w+["']\s*,)+)/g))
        for (const e of y[1].matchAll(/["'](\w+)["']/g)) events.add(e[1]);
      for (const y of m[2].matchAll(/event:\s*["'](\w+)["']/g)) events.add(y[1]);
      yields.set(m[1], events);
    }
  }

  for (const node of nodes) {
    const c = node.config;
    const declared = Object.keys(c.events ?? {});
    if (node.isLeaf && node.parent) {
      const name = triggerName(c);
      if (!def.triggers[name]) add("P1", node.path, `no trigger "${name}" in triggers/`);
      else {
        const y = yields.get(name);
        if (y) {
          const undeclared = [...y].filter((e) => !declared.includes(e) && e !== "failed");
          if (undeclared.length)
            add(
              "P2",
              node.path,
              `trigger "${name}" yields undeclared events: ${undeclared.join(", ")}`,
            );
          const unyielded = declared.filter((e) => !y.has(e));
          if (unyielded.length)
            add(
              "P2",
              node.path,
              `declared events trigger "${name}" never yields literally: ${unyielded.join(", ")}`,
              "warning",
            );
        }
      }
      if (handled.has(c.key) && !(c.outputs?.files?.length || c.outputs?.variables?.length))
        add(
          "P4",
          node.path,
          "the state does work (handler or prompt) but declares no output for its trigger to observe",
        );
    }
    for (const spec of [...(c.inputs?.files ?? []), ...(c.outputs?.files ?? [])])
      if (spec.path.startsWith("/") || spec.path.split("/").includes(".."))
        add("P5", node.path, `path ${spec.path} leaves the workspace`);
  }

  for (const k of Object.keys(def.prompts))
    if (!k.startsWith("_") && !keys.has(k)) add("P3", [def.name], `prompts/${k}.md names no state`);
  for (const src of def.sources.filter((s) => s.kind === "handler" || s.kind === "scripted")) {
    for (const m of src.text.matchAll(/export\s+(?:async\s+)?function\s*\*?\s*([A-Z]\w*)/g))
      if (!keys.has(m[1]))
        add("P3", [def.name], `${basename(src.file)} exports ${m[1]}, which names no state`);
  }

  for (const src of def.sources) {
    for (const m of src.text.matchAll(/^\s*import\s+(type\s+)?[^;]*?from\s+["']([^"']+)["']/gm)) {
      const [, isType, spec] = m;
      const fromContract = /(^|\/)contract\/context(\.ts)?$/.test(spec);
      const ok =
        spec.startsWith("node:") ||
        (fromContract && isType) ||
        (spec.startsWith(".") && !fromContract && !/(^|\/)engine\//.test(spec));
      if (!ok)
        add(
          "P6",
          [def.name],
          `${basename(src.file)} imports "${spec}"${fromContract ? " without `import type`" : ""}: a process depends on no framework`,
        );
    }
  }

  const count = (sev: string) => fsm.issues.filter((i) => i.severity === sev).length;
  const fsmText = verbose
    ? formatReport(buildReport(fsm, ruleDefinitions))
    : [
        `fsm-validator (25 rules): ${count("error")} errors, ${count("warning")} warnings, ${count("info")} info, ${count("review")} items for human review (--verbose lists them)`,
        ...fsm.issues
          .filter((i) => i.severity !== "review")
          .map(
            (i) => `  ${i.severity.toUpperCase()} [${i.rule}] ${i.path.join(" > ")}: ${i.message}`,
          ),
      ].join("\n");
  const report = [
    `Process ${def.name} (${def.dir})`,
    `  ${Object.keys(def.triggers).length} triggers, ${def.layers.length} handler layers (${def.layers.map((l) => l.name).join(", ") || "none"}), ${Object.keys(def.prompts).filter((k) => !k.startsWith("_")).length} prompts${def.scripted ? ", scripted stand-ins" : ""}`,
    "",
    fsmText,
    "",
    "Engine rules (triggers, handlers, prompts, inputs/outputs, independence):",
    ...(issues.length
      ? issues.map(
          (i) => `  ${i.severity.toUpperCase()} [${i.rule}] ${i.path.join(" > ")}: ${i.message}`,
        )
      : ["  none"]),
  ].join("\n");
  return {
    valid: fsm.valid && !issues.some((i) => i.severity === "error"),
    fsm: fsm.issues,
    process: issues,
    report,
  };
}
