// Scripted stand-ins: adapters that play an agent call's part with fixed results, for tests and
// offline runs. A stand-in is found by `<Process>/<State>`, then `<State>`, among the given ones,
// then among a bundle's `scripted/` exports when a loader is given.
import { guardInputs, type ProcessLoader, toolReplay } from "../core/index.ts";
import type { AgentAdapter, AgentCall, AgentEvent, AgentResult, AgentTool } from "./port.ts";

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
    // A later turn runs the stand-in again from its start: the tool results
    // of the earlier turns are served from the transcript, in call order, and the events it
    // yields until they are all served (the earlier turns' events) are not streamed again.
    resumes: true,
    async *run(given, { signal }) {
      signal.throwIfAborted();
      const replay = toolReplay(given.transcript);
      const served = (tool: AgentTool): AgentTool => ({
        ...tool,
        async run(input, o) {
          const recorded = replay.next(tool.name);
          if (!recorded) return tool.run(input, o);
          if (recorded.error !== undefined) throw new Error(recorded.error);
          return recorded.output;
        },
      });
      const call: AgentCall = given.transcript
        ? { ...given, tools: given.tools.map(served) }
        : given;
      const standIn = await find(call);
      if (!standIn) {
        throw new Error(`no scripted stand-in for ${call.source.process}/${call.source.state}`);
      }
      // Reading an input the state does not declare leaves a warning in the call's events (#312).
      const guard = guardInputs(call.inputs ?? {}, call.source.state);
      const warnings = (): AgentEvent[] =>
        guard.takeWarnings().map((text) => ({ type: "text", text }));
      try {
        const out = standIn({ ...call, inputs: guard.inputs }, { signal });
        if (isIterable(out)) {
          for await (const event of out as AsyncIterable<AgentEvent>) {
            signal.throwIfAborted();
            const pending = warnings();
            if (replay.replaying && event.type !== "result") continue;
            yield* pending;
            yield event;
          }
          return;
        }
        const result = await out;
        signal.throwIfAborted();
        yield* warnings();
        yield { type: "result", ...result };
      } catch (error) {
        // A stand-in that fails on the undefined it read still says which name it was.
        yield* warnings();
        throw error;
      }
    },
  };
}
