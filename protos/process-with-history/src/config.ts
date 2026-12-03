// Loading and indexing the process config.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { ProcessStateConfig, StateNode } from "./types.ts";

export const PACKAGE_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const DEFAULT_PROCESS = join(PACKAGE_ROOT, "process/template-build.fsm.json");
export const PROMPTS_DIR = join(PACKAGE_ROOT, "prompts");

export function loadProcess(path = DEFAULT_PROCESS): ProcessStateConfig {
  return JSON.parse(readFileSync(path, "utf8")) as ProcessStateConfig;
}

/** Every state of the tree, depth first, root included. */
export function indexStates(config: ProcessStateConfig): StateNode[] {
  const nodes: StateNode[] = [];
  const walk = (c: ProcessStateConfig, parent?: StateNode) => {
    const node: StateNode = {
      key: c.key,
      path: parent ? [...parent.path, c.key] : [c.key],
      config: c,
      parent,
      isLeaf: !c.states?.length,
    };
    nodes.push(node);
    for (const child of c.states ?? []) walk(child, node);
  };
  walk(config);
  return nodes;
}
