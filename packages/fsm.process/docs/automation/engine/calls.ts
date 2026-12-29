// Calls to outside systems made by code: each written to a log before it is made, tried again as its operation allows,
// and answered with an event. `operationAdapter` puts them behind the engine's agent port, so a `call` step runs with no
// change to the engine; `withOperations` puts them beside the adapter of the real agents.
import type { AgentAdapter, AgentCall, AgentEvent } from "../../../src/agents/port.ts";
import { evaluate } from "./expressions.ts";
import { misfit, type Operations } from "./operations.ts";

// biome-ignore lint/suspicious/noExplicitAny: JSON of any shape
type Json = any;

/** How a system answered. A transport that throws tells nothing: the call may have arrived. */
export type Answer =
  | { status: "ok"; output: Json }
  /** The system said no: nothing happened. */
  | { status: "refused"; code: string; message: string }
  /** Not now, and nothing happened (a rate limit). */
  | { status: "busy"; retryAfter?: number; message?: string };

/** Makes one call: the host's own, for it knows the addresses and the keys. */
export type Transport = (call: {
  operation: string;
  input: Json;
  /** The same for every try of one call. */
  key: string;
  signal: AbortSignal;
}) => Promise<Answer>;

/** Where the log of calls is kept: a text by its name. */
export type CallLog = {
  read(name: string): Promise<string | undefined>;
  write(name: string, text: string): Promise<void>;
};

export type CallRecord = {
  operation: string;
  key: string;
  input: Json;
  /** `open`: not settled, to be tried again; `started`: a try is under way, or the host stopped in it. */
  status: "started" | "open" | "done" | "refused" | "unavailable" | "unsure";
  /** Whether a try ended with nobody knowing if it arrived. */
  unknown?: boolean;
  tries: { at: number; error?: string }[];
  /** How often the run came back later. */
  waits: number;
  output?: Json;
  code?: string;
  message?: string;
};

/** A `call` step as its chart carries it (`agent.call`), written by the compiler. */
export type CallSpec = {
  operation: string;
  input: Record<string, string>;
  each?: string;
  itemKey?: string;
  save?: Record<string, string>;
  /** Event → the cell that tells in words what went wrong. */
  tell?: Record<string, string>;
  events: {
    done: string;
    partly?: string;
    refused?: string;
    unavailable: string;
    unsure?: string;
    codes?: Record<string, string>;
    later: string;
  };
  /** How often the run comes back later before the call counts as unavailable. */
  times: number;
  schemas?: Record<string, Json>;
  params?: string[];
  /** The variable that counts the settled calls of a step that is reached again. */
  round?: string;
};

export type CallsOptions = {
  operations: Operations;
  transport: Transport;
  log: CallLog;
  now?(): number;
  sleep?(ms: number, signal: AbortSignal): Promise<void>;
  /** Tries within one visit of a step, and the first pause between them (it grows fourfold). */
  tries?: number;
  pause?: number;
  /** The longest pause a visit makes: a longer one is a wait of the run. */
  longest?: number;
};

const realSleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((done, fail) => {
    const t = setTimeout(done, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(t);
      fail(signal.reason);
    });
  });

const words = (e: unknown) => String((e as Error)?.message ?? e).slice(0, 300);

/** The calls of a host. */
export function createCalls(options: CallsOptions) {
  const { operations, transport, log } = options;
  const now = options.now ?? (() => Date.now());
  const sleep = options.sleep ?? realSleep;
  const most = options.tries ?? 3;
  const longest = options.longest ?? 30_000;

  /** One call, from its log: settled, or `open` when the run must come back later. */
  async function one(
    name: string,
    input: Json,
    key: string,
    times: number,
    signal: AbortSignal,
  ): Promise<CallRecord> {
    const op = operations.get(name);
    const file = `${key.replace(/[^A-Za-z0-9._/-]/g, "_")}.json`;
    const kept = await log.read(file);
    const r: CallRecord = kept
      ? JSON.parse(kept)
      : { operation: name, key, input, status: "open", tries: [], waits: 0 };
    const save = () => log.write(file, `${JSON.stringify(r, null, 1)}\n`);
    const settle = async (status: CallRecord["status"], more: Partial<CallRecord> = {}) => {
      Object.assign(r, more, { status });
      await save();
      return r;
    };
    if (["done", "refused", "unavailable", "unsure"].includes(r.status)) return r;
    if (!op) return settle("unavailable", { message: `there is no operation ${name}` });
    const wrong = misfit(op.input, input, "input");
    if (wrong.length)
      return settle("refused", {
        code: "bad_input",
        message: `the input does not fit ${name}: ${wrong.join("; ")}`,
      });
    // found started: the host stopped in the middle of it
    if (r.status === "started") {
      r.unknown = true;
      r.tries[r.tries.length - 1].error ??= "the host stopped during this try";
    }
    let pause = options.pause ?? 1000;
    let last = r.tries[r.tries.length - 1]?.error;
    for (let i = 0; i < most; i++) {
      if (r.unknown && op.repeat === "never")
        return settle("unsure", {
          message: `${name}: nobody can tell whether it happened (${last})`,
        });
      if (r.unknown && op.repeat === "find" && op.find) {
        const f = op.find;
        try {
          const a = await transport({
            operation: f.operation,
            input: evaluate(f.input, { vars: { input } }),
            key: `${key}?`,
            signal,
          });
          if (a.status !== "ok") throw new Error(`${f.operation} did not answer`);
          const scope = { vars: { input, result: a.output } };
          if (evaluate({ found: f.found }, scope).found === true)
            return settle("done", { output: evaluate({ output: f.output }, scope).output });
          r.unknown = false;
        } catch (e) {
          signal.throwIfAborted();
          last = words(e);
          if (i + 1 < most) await sleep(pause, signal);
          pause *= 4;
          continue;
        }
      }
      r.status = "started";
      r.tries.push({ at: now() });
      await save();
      const attempt = r.tries[r.tries.length - 1];
      let ask = pause;
      try {
        const a = await transport({ operation: name, input, key, signal });
        if (a.status === "ok") {
          const bad = misfit(op.output, a.output, "result");
          // it happened, so it is not made again: what came back cannot be used
          if (bad.length)
            return settle("unavailable", {
              message: `${name} gave an answer that does not fit: ${bad.join("; ")}`,
            });
          return settle("done", { output: a.output });
        }
        if (a.status === "refused")
          return settle("refused", { code: a.code, message: `${name}: ${a.message}` });
        attempt.error = last = a.message ?? "too many calls";
        ask = Math.max(pause, a.retryAfter ?? 0);
      } catch (e) {
        signal.throwIfAborted();
        attempt.error = last = words(e);
        r.unknown = true;
      }
      if (ask > longest) break;
      pause *= 4;
      if (i + 1 < most) await sleep(ask, signal);
    }
    // the last word on a write nobody can tell of is not "it did not happen"
    if (r.unknown && op.repeat === "never")
      return settle("unsure", {
        message: `${name}: nobody can tell whether it happened (${last})`,
      });
    r.waits++;
    if (r.waits > times)
      return settle("unavailable", {
        message: `${name} did not answer after ${r.tries.length} tries (${last})${r.unknown && op.effect === "write" ? "; it may have happened all the same" : ""}`,
      });
    return settle("open");
  }

  return { one, sleep, operations };
}

export type Calls = ReturnType<typeof createCalls>;

/** A short name for an item's key, one for each text. */
const named = (x: unknown) => {
  const text = typeof x === "string" ? x : JSON.stringify(x);
  if (/^[A-Za-z0-9._-]{1,60}$/.test(text)) return text;
  let h = 5381;
  for (const c of text) h = (h * 33 + c.charCodeAt(0)) >>> 0;
  return `${text.replace(/[^A-Za-z0-9]+/g, "-").slice(0, 40)}-${h.toString(36)}`;
};

type Made = { event: string; outputs: Record<string, Json>; summary: string };

/** What a `call` step gives: its event, the cells it saves, and what went wrong in words. */
export async function makeCall(
  calls: Calls,
  spec: CallSpec,
  given: { vars: Record<string, Json>; base: string; signal: AbortSignal },
): Promise<Made> {
  const { events } = spec;
  const { vars, signal } = given;
  const scope = { schemas: spec.schemas, params: spec.params };
  const base = `${given.base}.${spec.round ? Number(vars[spec.round] ?? 0) : 0}`;
  const op = calls.operations.get(spec.operation);
  const told = (event: string, message: string): Made => ({
    event,
    outputs: spec.tell?.[event] ? { [spec.tell[event]]: message } : {},
    summary: message,
  });
  const saved = (event: string, own: Record<string, Json>, summary: string): Made => ({
    event,
    outputs: evaluate(spec.save ?? {}, { ...scope, vars: { ...vars, ...own } }),
    summary,
  });
  if (!spec.each) {
    const input = evaluate(spec.input, { ...scope, vars });
    const r = await calls.one(spec.operation, input, base, spec.times, signal);
    const tries = r.tries.length > 1 ? `, after ${r.tries.length} tries` : "";
    if (r.status === "done")
      return saved(events.done, { result: r.output }, `${spec.operation}: done${tries}`);
    if (r.status === "refused")
      return told(events.codes?.[r.code ?? ""] ?? events.refused ?? events.unavailable, r.message!);
    if (r.status === "unsure") return told(events.unsure ?? events.unavailable, r.message!);
    if (r.status === "unavailable") return told(events.unavailable, r.message!);
    return told(events.later, `${spec.operation}: later (${r.tries.at(-1)?.error})`);
  }
  const items = evaluate({ items: spec.each }, { ...scope, vars }).items as Json[];
  const limits = calls.operations.connectors.find((c) => c.system === op?.system)?.limits ?? {};
  const made: { key: string; item: Json; r: CallRecord }[] = [];
  const gap = limits.perSecond ? 1000 / limits.perSecond : 0;
  let next = 0;
  let slot = 0;
  const clock = () => performance.now();
  const work = async () => {
    for (let i = next++; i < items.length; i = next++) {
      const own = { ...vars, item: items[i], index: i };
      const input = evaluate(spec.input, { ...scope, vars: own });
      const key = named(evaluate({ key: spec.itemKey ?? "index" }, { ...scope, vars: own }).key);
      if (gap) {
        slot = Math.max(slot + gap, clock());
        const wait = slot - clock();
        if (wait > 1) await calls.sleep(wait, signal);
      }
      made[i] = {
        key,
        item: items[i],
        r: await calls.one(spec.operation, input, `${base}/${key}`, spec.times, signal),
      };
    }
  };
  await Promise.all(Array.from({ length: Math.min(limits.atOnce ?? 4, items.length) }, work));
  const open = made.filter((x) => x.r.status === "open");
  if (open.length)
    return told(events.later, `${spec.operation}: ${open.length} of ${items.length} later`);
  const results = made
    .filter((x) => x.r.status === "done")
    .map((x) => ({ key: x.key, item: x.item, result: x.r.output }));
  const failed = made
    .filter((x) => x.r.status !== "done")
    .map((x) => ({
      key: x.key,
      item: x.item,
      code: x.r.code ?? x.r.status,
      error: x.r.message ?? "",
    }));
  return saved(
    failed.length ? (events.partly ?? events.done) : events.done,
    { results, failed },
    `${spec.operation}: ${results.length} done, ${failed.length} failed`,
  );
}

/** A `call` step's chart options, when the call of an agent state is one. */
export const callOf = (call: AgentCall) => call.agent.call as CallSpec | undefined;

/** The calls behind the engine's agent port. */
export function operationAdapter(calls: Calls): AgentAdapter {
  return {
    async *run(call, { signal }): AsyncIterable<AgentEvent> {
      const spec = callOf(call);
      if (!spec) throw new Error(`${call.source.state} is no call step`);
      const { run, instance, state } = call.source;
      let made: Made;
      try {
        const base = `${run}/${instance}.${state}`;
        made = await makeCall(calls, spec, { vars: call.inputs, base, signal });
      } catch (e) {
        signal.throwIfAborted();
        // a fault of the model or the connector: trying again changes nothing
        const event = spec.events.unavailable;
        const text = `${spec.operation}: ${words(e)}`;
        const cell = spec.tell?.[event];
        made = { event, outputs: cell ? { [cell]: text } : {}, summary: text };
      }
      yield { type: "text", text: made.summary };
      yield {
        type: "result",
        outputs: { event: made.event, ...made.outputs },
        summary: made.summary,
      };
    },
  };
}

/** The adapter of the real agents, with every `call` step done by code. */
export function withOperations(agents: AgentAdapter, calls: Calls): AgentAdapter {
  const code = operationAdapter(calls);
  return {
    ...agents,
    run: (call, options) => (callOf(call) ? code : agents).run(call, options),
  };
}
