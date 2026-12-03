// The vocabulary of the process runtime: state configs with declared inputs and outputs,
// stages, executors, triggers, input providers and layers.

import type { FsmStateConfig } from "@statewalker/fsm-validator";
import type { Workspace } from "./workspace.ts";

/** A file a stage reads or writes; `path` may hold `*` in its last segment. */
export type FileSpec = { path: string; required?: boolean; description?: string };
/** A process variable a stage reads or writes (stored in `.process/vars.json`). */
export type VariableSpec = { name: string; required?: boolean; description?: string };
export type IoSpec = { files?: FileSpec[]; variables?: VariableSpec[] };

export type StageKind = "agent" | "tool" | "input" | "decision";
export type StageSpec = {
  kind: StageKind;
  /** agent: prompt file in prompts/; input: the question shown to whoever answers. */
  prompt?: string;
  /** tool: name in the tool registry. */
  tool?: string;
  /** input: the input-kind handler (files, questions, review, …). */
  request?: string;
  /** Overrides the executor registered for the kind. */
  executor?: string;
};

/** A state of the process: the validator's config plus our declarative fields. */
export type ProcessStateConfig = FsmStateConfig & {
  stage?: StageSpec;
  trigger?: string;
  inputs?: IoSpec;
  outputs?: IoSpec;
  states?: ProcessStateConfig[];
};

/** A state of the config tree, located. */
export type StateNode = {
  key: string;
  path: string[];
  config: ProcessStateConfig;
  parent?: StateNode;
  isLeaf: boolean;
};

export type Vars = Record<string, unknown>;

export type FileChange = { path: string; change: "added" | "modified" | "removed" };
export type VariableChange = { name: string; before: unknown; after: unknown };
export type Changes = { files: FileChange[]; variables: VariableChange[] };

/** What an executor returns. `data` is the structured result an agent replied with. */
export type StageResult = {
  ok: boolean;
  data?: Record<string, unknown>;
  output?: string;
  error?: string;
  costUnits?: number;
};

/** Everything a stage execution may use. */
export type StageContext = {
  state: StateNode;
  workspace: Workspace;
  vars: Vars;
  /** The event that entered this state. */
  event: string;
  /** 1 on entry from another state; +1 on each re-entry through a self-loop (retry). */
  attempt: number;
  /** Entries of this state during the run. */
  visits: number;
  /** Why the trigger rejected the previous attempt, on a retry. */
  previousReason?: string;
  /** Directory of this stage's record (relative to the workspace). */
  recordDir: string;
  runtime: RuntimeApi;
};

export interface Executor {
  readonly name: string;
  run(ctx: StageContext): Promise<StageResult>;
}

/** What a trigger sees after its stage ran. */
export type TriggerContext = StageContext & {
  changes: Changes;
  result: StageResult;
};
export type TriggerOutcome = string | { event: string; reason?: string };
export type Trigger = {
  /** Events this trigger may return: must equal the state's declared `events`. */
  emits: string[];
  run(ctx: TriggerContext): TriggerOutcome | Promise<TriggerOutcome>;
};

export type ToolFn = (ctx: StageContext) => Promise<StageResult | undefined> | StageResult | undefined;

/** A request for data a person would normally give. */
export type InputRequest = {
  kind: string;
  state: string;
  prompt: string;
  payload: Record<string, unknown>;
  workspaceRoot: string;
};
export type InputResponse = Record<string, unknown> & { respondent?: string };

/** Answers input requests: a terminal, another agent, a script. */
export interface InputProvider {
  readonly name: string;
  accepts(request: InputRequest): boolean;
  provide(request: InputRequest): Promise<InputResponse | undefined>;
}

/** Turns a stage into an input request and applies the response to the workspace. */
export type InputKind = {
  prepare(ctx: StageContext): Promise<Record<string, unknown>> | Record<string, unknown>;
  apply(ctx: StageContext, response: InputResponse | undefined): Promise<void> | void;
};

export type ProcessEvents = {
  "process:start": { workspace: string; vars: Vars };
  "state:enter": { key: string; stack: string[]; event: string };
  "state:exit": { key: string; stack: string[] };
  "stage:start": { key: string; kind: StageKind; executor: string; attempt: number; recordDir: string };
  "stage:end": { key: string; result: StageResult; changes: Changes; durationMs: number };
  "input:request": { request: InputRequest; provider: string };
  "input:response": { request: InputRequest; response: InputResponse | undefined; provider: string };
  transition: { key: string; event: string; reason?: string };
  "process:end": { status: "completed" | "failed" | "stopped"; lastState?: string; vars: Vars };
  log: { level: "info" | "warn" | "error"; message: string; key?: string };
};
export type ProcessEventName = keyof ProcessEvents;

/** What layers and executors may reach of the runtime. */
export interface RuntimeApi {
  readonly config: ProcessStateConfig;
  readonly workspace: Workspace;
  on<E extends ProcessEventName>(name: E, fn: (payload: ProcessEvents[E]) => void | Promise<void>): () => void;
  emit<E extends ProcessEventName>(name: E, payload: ProcessEvents[E]): Promise<void>;
  registerExecutor(kindOrName: string, executor: Executor): void;
  registerTool(name: string, fn: ToolFn): void;
  registerTrigger(name: string, trigger: Trigger): void;
  registerInputKind(name: string, kind: InputKind): void;
  /** Providers registered later are asked first. */
  registerInputProvider(provider: InputProvider): void;
  requestInput(request: InputRequest): Promise<InputResponse | undefined>;
  getState(key: string): StateNode | undefined;
  /** Entries of a state during this run. */
  visitsOf(key: string): number;
  readonly states: StateNode[];
}

/** A plug-in: subscribes to events and registers executors, tools, triggers, providers. */
export interface Layer {
  readonly name: string;
  setup(runtime: RuntimeApi): void | Promise<void>;
}
