// A call of process code in another isolate whose handler rests (statewalker-fsm#474, #482): it
// has step calls in flight, and every one only waits (a sleep, a retry's delay, an event). This
// module holds the one rule the loaders follow for such a call (the isolated pool,
// isolated-loader.ts; the Worker Loader, durable-object/worker-loader.ts):
//   - the wall budget runs through a rest. A rest that ends within it (a retry's delay, a short
//     sleep) keeps the call and its worker; each stretch of work after a wake has the whole
//     budget again, as each event of a Durable Object does;
//   - a call still resting when its wall budget runs out is suspended, not failed: the loader ends
//     it (its worker with it, where the runtime can stop one), so nothing its code does beside a
//     step wait goes on, and its place in a pool is free. The engine's side keeps the visit's
//     waits armed, refuses what the ended call still sends, and runs the handler again once a
//     wait wakes (isolate.ts, `moduleOf`); its steps replay from the journal. Code outside steps
//     may so run again, as after a reload (Cloudflare Workflows' rule);
//   - a loader with no wall budget leaves a rest unbounded.
// The engine cannot tell a wait the code awaits from work it runs beside one (a timer, a fetch):
// ending the call bounds both alike.
import { StepBudgetError } from "./budgets.ts";
import type { StepHost } from "./step-host.ts";

/**
 * The key, on a call's host, of whether the call rests (its handler only waits in its steps).
 * Not an enumerable string key: it never crosses to the worker.
 */
export const CALL_RESTS: unique symbol = Symbol("call rests");

/** Whether a call rests, and its changes (a listener, removed by the result). */
export type CallRests = Pick<StepHost, "resting" | "onRest">;

/** The rests of a call, from its arguments (a host that has them), if any. */
export function callRestsOf(args: unknown[]): CallRests | undefined {
  for (const arg of args) {
    const rests = (arg as { [CALL_RESTS]?: CallRests } | null)?.[CALL_RESTS];
    if (rests) return rests;
  }
  return undefined;
}

/**
 * A loader ended a call that still rested when its wall budget ran out: the engine runs its
 * handler again once a wait it rested in wakes.
 */
export class CallSuspendedError extends Error {
  constructor(wallMs: number) {
    super(`it rested past its wall-time budget of ${wallMs} ms: it runs again at its wake`);
    this.name = "CallSuspendedError";
  }
}

/**
 * Whether `error` is a {@link CallSuspendedError}, by its shape: a loader of another bundle of this
 * package (an entry built apart) throws its own copy of the class.
 */
export function isCallSuspended(error: unknown): error is CallSuspendedError {
  return error instanceof Error && error.name === "CallSuspendedError";
}

/**
 * The wall budget of one call (`wallMs`, none if absent) over its rests: `end` is called once the
 * budget runs out, with a {@link StepBudgetError} if the call works then, a
 * {@link CallSuspendedError} if it rests. A wake starts the budget over. The result stops it.
 */
export function callWall(
  wallMs: number | undefined,
  rests: CallRests | undefined,
  end: (error: StepBudgetError | CallSuspendedError) => void,
): () => void {
  if (!wallMs) return () => {};
  let timer: ReturnType<typeof setTimeout> | undefined;
  const start = () => {
    clearTimeout(timer);
    timer = setTimeout(
      () =>
        end(
          rests?.resting() ? new CallSuspendedError(wallMs) : new StepBudgetError("wall", wallMs),
        ),
      wallMs,
    );
  };
  start();
  const unlisten = rests?.onRest((resting) => {
    if (!resting) start();
  });
  return () => {
    clearTimeout(timer);
    unlisten?.();
  };
}
