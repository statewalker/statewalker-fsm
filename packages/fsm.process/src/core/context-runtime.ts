// The synchronous answers of a handler context run where the engine cannot be imported (a Worker
// Loader isolate, worker-loader.ts): `form`, `action`, `job` and `spawn` return at once, so a
// remote context answers them locally, from the data the engine ships with each call
// (`contextData`), with the engine's own rules generated from their source
// (`contextRuntimeSource`). The writes still go to the engine, which records the same thing.
//
// One definition each: the generated functions are the owner modules' own (run-uri.ts, blocks.ts,
// forms.ts, job-records.ts, jobs.ts, spawn-jobs.ts), each self-contained like trigger-api.ts's
// evaluator (no imports, nothing at module scope, helpers as parameters, methods rather than named
// arrows: a build's keepNames wraps those in a helper the generated source cannot reach).
import {
  ACTOR_KINDS,
  type AskSpec,
  instancePathProblem,
  parseDuration,
} from "../definitions/index.ts";
import { blockProblemWith, checkedBlocksWith } from "./blocks.ts";
import type { ActionState, AskOverrides, InputRequest } from "./context.ts";
import { actionKey, formToProblem, offeredAction, openRequestWith, visitRecords } from "./forms.ts";
import type { JobRequest } from "./job-records.ts";
import { canonical, jobIdentityWith } from "./job-records.ts";
import { type JobView, jobView, recordedJobView } from "./jobs.ts";
import { parseRunUriWith, RUN_URI_RULES } from "./run-uri.ts";
import { SPAWN_JOB, type SpawnRequest, spawnJobWith } from "./spawn-jobs.ts";
import type { VisitForms } from "./visit-forms.ts";

/**
 * The key of a handler context's remote data (engine-side only): a process loader that runs
 * handlers elsewhere ships it with each call.
 */
export const CONTEXT_DATA: unique symbol = Symbol("context data");

/** What a remote handler context answers `form`, `action`, `job` and `spawn` from. */
export type ContextData = {
  /** The visit's requests, by id, as they are now. */
  forms: Record<string, InputRequest>;
  /** The visit's offered actions, by `actionKey(view, name)`. */
  actions: Record<string, ActionState>;
  /** The state's declared asks. */
  asks: Record<string, AskSpec>;
  /** The deadline of each ask that has one, as a duration in milliseconds. */
  deadlines: Record<string, number>;
  /** The instance's recorded jobs by key: each one's identity (jobIdentity) and view. */
  jobs: Record<string, { identity: string; view: JobView }>;
};

/** A visit's context data: what `form`, `action`, `job` and `spawn` would return now. */
export function contextData(
  forms: VisitForms,
  state: string,
  visit: number,
  asks: Record<string, AskSpec> = {},
  jobs: Record<string, { identity: string; view: JobView }> = {},
): ContextData {
  const deadlines: Record<string, number> = {};
  for (const [id, spec] of Object.entries(asks)) {
    const ms = parseDuration(spec.deadline);
    if (ms !== undefined) deadlines[id] = ms;
  }
  return {
    ...visitRecords(forms.list(), state, visit),
    asks: structuredClone(asks),
    deadlines,
    jobs,
  };
}

/** The engine's rules a remote context answers with (generated as `__rules` in the isolate). */
export type ContextRules = {
  openRequest(
    id: string,
    spec: AskSpec,
    overrides: AskOverrides | undefined,
    deadline: number | undefined,
  ): InputRequest;
  formToProblem: typeof formToProblem;
  /** The actor kinds (`ACTOR_KINDS`) `formToProblem` checks a `to` against. */
  actorKinds: readonly string[];
  offeredAction: typeof offeredAction;
  actionKey: typeof actionKey;
  jobIdentity(request: Pick<JobRequest, "kind" | "input">): string;
  jobView: typeof jobView;
  recordedJobView: typeof recordedJobView;
  spawnJob(request: SpawnRequest): JobRequest;
};

/**
 * The local answers of a remote context over its data (which they keep up to date, as the engine's
 * records change with the same calls). Self-contained: the rules are given to it.
 */
export function localAnswersWith(data: ContextData, state: string, rules: ContextRules) {
  const answers = {
    form(id: string, overrides: AskOverrides | undefined, now: number): InputRequest {
      let request = data.forms[id];
      const spec = data.asks[id];
      if (!spec) {
        throw new Error(`${state} opens the form "${id}", which it does not declare in its asks`);
      }
      const problem = rules.formToProblem(id, spec, overrides, rules.actorKinds);
      if (problem) throw new Error(`${state}: ${problem}`);
      if (!request) {
        const ms = data.deadlines[id];
        request = rules.openRequest(id, spec, overrides, ms !== undefined ? now + ms : undefined);
        data.forms[id] = request;
      }
      return structuredClone(request);
    },
    action(name: string, options: { label?: string; on?: string } | undefined): ActionState {
      const key = rules.actionKey(options?.on ?? "actions", name);
      const { action } = rules.offeredAction(data.actions[key], options?.label ?? name);
      data.actions[key] = action;
      return structuredClone(action);
    },
    job(key: string, request: Pick<JobRequest, "kind" | "input">): JobView {
      const identity = rules.jobIdentity(request);
      const recorded = data.jobs[key];
      const view =
        rules.recordedJobView(recorded?.view, recorded?.identity === identity) ??
        rules.jobView({ status: "started" });
      data.jobs[key] = { identity, view };
      return structuredClone(view);
    },
    spawn(key: string, request: SpawnRequest): JobView {
      return answers.job(key, rules.spawnJob(request));
    },
  };
  return answers;
}

/** A function's own source, bound to `name` (a build may have renamed the function). */
const defined = (name: string, fn: (...args: never[]) => unknown) =>
  `const ${name} = (${fn.toString()});\n`;

/**
 * The source of the local answers for an isolate that cannot import this module: it defines
 * `localAnswers(data, state)`.
 */
export function contextRuntimeSource(): string {
  return (
    `const __RUN_URI_RULES = ${JSON.stringify(RUN_URI_RULES)};\n` +
    `const __SPAWN_JOB = ${JSON.stringify(SPAWN_JOB)};\n` +
    `const __ACTOR_KINDS = ${JSON.stringify(ACTOR_KINDS)};\n` +
    defined("__parseRunUriWith", parseRunUriWith) +
    defined("__instancePathProblem", instancePathProblem) +
    defined("__blockProblemWith", blockProblemWith) +
    defined("__checkedBlocksWith", checkedBlocksWith) +
    defined("__openRequestWith", openRequestWith) +
    defined("__formToProblem", formToProblem) +
    defined("__offeredAction", offeredAction) +
    defined("__actionKey", actionKey) +
    defined("__canonical", canonical) +
    defined("__jobIdentityWith", jobIdentityWith) +
    defined("__jobView", jobView) +
    defined("__recordedJobView", recordedJobView) +
    defined("__spawnJobWith", spawnJobWith) +
    defined("__localAnswersWith", localAnswersWith) +
    `const __problemOf = (b) =>
  __blockProblemWith(b, (u) => __parseRunUriWith(u, __RUN_URI_RULES), __instancePathProblem);
const __rules = {
  openRequest: (id, spec, o, deadline) =>
    __openRequestWith(id, spec, o, deadline, (c) => __checkedBlocksWith(c, __problemOf)),
  formToProblem: __formToProblem,
  actorKinds: __ACTOR_KINDS,
  offeredAction: __offeredAction,
  actionKey: __actionKey,
  jobIdentity: (r) => __jobIdentityWith(r, __canonical),
  jobView: __jobView,
  recordedJobView: __recordedJobView,
  spawnJob: (r) => __spawnJobWith(r, __SPAWN_JOB),
};
const localAnswers = (data, state) => __localAnswersWith(data, state, __rules);
`
  );
}
