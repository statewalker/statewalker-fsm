// Validates a process: the 25 rules of @statewalker/fsm-validator, plus the runtime's own rules —
// every leaf has a stage and a trigger, the trigger emits exactly the declared events, tools and
// input kinds exist, agent prompts exist, every stage declares its outputs.

import { existsSync } from "node:fs";
import { join } from "node:path";
import { buildReport, formatReport, ruleDefinitions, type ValidationIssue, validate } from "@statewalker/fsm-validator";
import { indexStates, PROMPTS_DIR } from "./config.ts";
import type { ProcessStateConfig, Trigger } from "./types.ts";

export type ProcessIssue = { rule: string; severity: "error" | "warning"; path: string[]; message: string };
export type ProcessValidation = { valid: boolean; fsm: ValidationIssue[]; process: ProcessIssue[]; report: string };

export type ProcessRegistry = {
  triggers: Map<string, Trigger> | Record<string, Trigger>;
  tools: string[];
  inputKinds: string[];
  promptsDir?: string;
};

const KINDS = ["agent", "tool", "input", "decision"];

export function validateProcess(config: ProcessStateConfig, registry: ProcessRegistry, verbose = false): ProcessValidation {
  const fsm = validate(config);
  const issues: ProcessIssue[] = [];
  const add = (rule: string, path: string[], message: string, severity: "error" | "warning" = "error") =>
    issues.push({ rule, severity, path, message });
  const triggers = registry.triggers instanceof Map ? registry.triggers : new Map(Object.entries(registry.triggers));

  for (const node of indexStates(config)) {
    const c = node.config;
    if (!node.isLeaf || !node.parent) {
      if (c.stage || c.trigger) add("P1", node.path, "a composite state carries no stage or trigger: its leaves do the work");
      continue;
    }
    const stage = c.stage;
    if (!stage) add("P2", node.path, "leaf has no stage");
    else if (!KINDS.includes(stage.kind)) add("P2", node.path, `unknown stage kind "${stage.kind}"`);
    else {
      if (stage.kind === "tool" && !registry.tools.includes(stage.tool ?? ""))
        add("P3", node.path, `tool "${stage.tool}" is not registered`);
      if (stage.kind === "input" && !registry.inputKinds.includes(stage.request ?? ""))
        add("P3", node.path, `input kind "${stage.request}" is not registered`);
      if (stage.kind === "agent") {
        if (!stage.prompt) add("P3", node.path, "agent stage has no prompt file");
        else if (!existsSync(join(registry.promptsDir ?? PROMPTS_DIR, stage.prompt)))
          add("P3", node.path, `prompt file ${stage.prompt} is missing`);
      }
      if (stage.kind !== "decision" && !(c.outputs?.files?.length || c.outputs?.variables?.length))
        add("P4", node.path, "stage declares no output: nothing for its trigger to observe");
    }
    const trigger = c.trigger ? triggers.get(c.trigger) : undefined;
    if (!c.trigger) add("P5", node.path, "leaf has no trigger");
    else if (!trigger) add("P5", node.path, `trigger "${c.trigger}" is not registered`);
    else {
      const declared = Object.keys(c.events ?? {});
      const emitted = trigger.emits;
      const undeclared = emitted.filter((e) => !declared.includes(e));
      const unemitted = declared.filter((e) => !emitted.includes(e));
      if (undeclared.length) add("P6", node.path, `trigger "${c.trigger}" emits undeclared events: ${undeclared.join(", ")}`);
      if (unemitted.length) add("P6", node.path, `declared events no trigger emits: ${unemitted.join(", ")}`);
    }
    for (const spec of [...(c.inputs?.files ?? []), ...(c.outputs?.files ?? [])])
      if (spec.path.startsWith("/") || spec.path.includes("..")) add("P7", node.path, `path ${spec.path} leaves the workspace`);
  }

  const report = [
    verbose ? formatReport(buildReport(fsm, ruleDefinitions)) : compactFsmReport(fsm.issues),
    "",
    "Process rules (stages, triggers, inputs/outputs):",
    ...(issues.length ? issues.map((i) => `  ${i.severity.toUpperCase()} [${i.rule}] ${i.path.join(" > ")}: ${i.message}`) : ["  none"]),
  ].join("\n");
  return { valid: fsm.valid && !issues.some((i) => i.severity === "error"), fsm: fsm.issues, process: issues, report };
}

function compactFsmReport(issues: ValidationIssue[]): string {
  const count = (sev: string) => issues.filter((i) => i.severity === sev).length;
  const lines = [
    `fsm-validator (25 rules): ${count("error")} errors, ${count("warning")} warnings, ${count("info")} info, ${count("review")} items for human review (--verbose lists them)`,
  ];
  for (const i of issues.filter((x) => x.severity === "error" || x.severity === "warning" || x.severity === "info"))
    lines.push(`  ${i.severity.toUpperCase()} [${i.rule}] ${i.path.join(" > ")}: ${i.message}`);
  return lines.join("\n");
}
