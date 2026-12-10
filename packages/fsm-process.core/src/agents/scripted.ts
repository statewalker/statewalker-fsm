// Scripted stand-ins: adapters that play an agent call's part with fixed results, for tests and
// offline runs. A stand-in is found by `<Process>/<State>`, then `<State>`, among the given ones,
// then among a bundle's `scripted/` exports when a loader is given.
import type { ProcessLoader } from "../core/index.ts";
import type { AgentAdapter, AgentCall, AgentEvent, AgentResult } from "./port.ts";

/**
 * A stand-in: yields events (ending with a `result`), or returns the result; it may work on
 * `call.files` and call `call.tools` like an agent.
 */
export type StandIn = (
  call: AgentCall,
  options: { signal: AbortSignal },
) => AsyncIterable<AgentEvent> | Iterable<AgentEvent> | AgentResult | Promise<AgentResult>;

export type ScriptedOptions = {
  standIns?: Record<string, StandIn>;
  /** Finds stand-ins among the `scripted` exports of the call's bundle. */
  loader?: ProcessLoader;
};

const isIterable = (v: unknown): v is AsyncIterable<AgentEvent> | Iterable<AgentEvent> =>
  typeof v === "object" && v !== null && (Symbol.asyncIterator in v || Symbol.iterator in v);

/** An adapter running scripted stand-ins. A call without one fails. */
export function scriptedAdapter(options: ScriptedOptions = {}): AgentAdapter {
  const find = async (call: AgentCall): Promise<StandIn | undefined> => {
    const { process, state, hash } = call.source;
    const given = options.standIns?.[`${process}/${state}`] ?? options.standIns?.[state];
    if (given) return given;
    if (!options.loader) return undefined;
    const scripted = (await options.loader.load(hash)).module.scripted[state];
    return typeof scripted === "function" ? (scripted as StandIn) : undefined;
  };
  return {
    async *run(call, { signal }) {
      signal.throwIfAborted();
      const standIn = await find(call);
      if (!standIn) {
        throw new Error(`no scripted stand-in for ${call.source.process}/${call.source.state}`);
      }
      const out = standIn(call, { signal });
      if (isIterable(out)) {
        for await (const event of out as AsyncIterable<AgentEvent>) {
          signal.throwIfAborted();
          yield event;
        }
        return;
      }
      const result = await out;
      signal.throwIfAborted();
      yield { type: "result", ...result };
    },
  };
}
