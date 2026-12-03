// Engine-side types. A process never imports these: it codes against contract/context.ts.

import type { FsmStateConfig } from "@statewalker/fsm-validator";
import type {
  Changes,
  InputRequest,
  InputResponse,
  IoSpec,
  ProcessContext,
  StageResult,
  StateHandler,
  Trigger,
} from "../contract/context.ts";
import type { Workspace } from "./workspace.ts";

export type * from "../contract/context.ts";

/** A state of a process chart: the validator's config plus the declarative fields. */
export type ProcessStateConfig = FsmStateConfig & {
  trigger?: string;
  inputs?: IoSpec;
  outputs?: IoSpec;
  /** Agent options for this state's prompt: { model?, allowedTools? }. */
  agent?: { model?: string; allowedTools?: string[] };
  states?: ProcessStateConfig[];
};

export type StateNode = {
  key: string;
  path: string[];
  config: ProcessStateConfig;
  parent?: StateNode;
  isLeaf: boolean;
};

/** A layer: per-state handlers (by state key, "*" for every state) and/or engine hooks. */
export type Layer = {
  name: string;
  handlers?: Record<string, StateHandler>;
  setup?(runtime: RuntimeApi): void | Promise<void>;
};

/** A process loaded from its folder. */
export type ProcessDefinition = {
  name: string;
  dir: string;
  config: ProcessStateConfig;
  /** By trigger name. */
  triggers: Record<string, Trigger>;
  /** handlers/<layer>/*.ts, in folder order. */
  layers: Layer[];
  /** prompts/<StateKey>.md, by state key; prompts/_system.md under "_system". */
  prompts: Record<string, string>;
  /** scripted/*.ts: stand-ins for the agent states (offline runs, tests), if the process has them. */
  scripted?: Layer;
  /** Source text of triggers/ and handlers/ files, for static checks. */
  sources: { file: string; text: string; kind: "trigger" | "handler" | "scripted" | "lib" }[];
};

export interface InputProvider {
  readonly name: string;
  accepts(request: InputRequest & { state: string }): boolean;
  provide(request: InputRequest & { state: string; workspaceRoot: string }): Promise<InputResponse | undefined>;
}

export type ProcessEvents = {
  "process:start": { process: string; workspace: string; vars: Record<string, unknown> };
  "state:enter": { key: string; stack: string[]; event: string; ctx?: ProcessContext };
  "state:exit": { key: string; stack: string[] };
  "stage:end": { key: string; result?: StageResult; changes: Changes; durationMs: number };
  "input:request": { state: string; request: InputRequest; provider: string };
  "input:response": { state: string; request: InputRequest; response: InputResponse | undefined; provider: string };
  transition: { key: string; event: string; reason?: string };
  log: { level: "info" | "warn" | "error"; message: string; key?: string };
  "process:end": { status: "completed" | "failed"; lastState?: string; vars: Record<string, unknown> };
};
export type ProcessEventName = keyof ProcessEvents;

export interface RuntimeApi {
  readonly process: ProcessDefinition;
  readonly workspace: Workspace;
  on<E extends ProcessEventName>(name: E, fn: (payload: ProcessEvents[E]) => void | Promise<void>): () => void;
  emit<E extends ProcessEventName>(name: E, payload: ProcessEvents[E]): Promise<void>;
  /** Providers registered later are asked first. */
  registerInputProvider(provider: InputProvider): void;
  /** Replace or add a trigger. */
  registerTrigger(name: string, trigger: Trigger): void;
  getState(key: string): StateNode | undefined;
  readonly states: StateNode[];
}
