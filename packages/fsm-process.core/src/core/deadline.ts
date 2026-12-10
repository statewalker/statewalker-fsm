// The deadline of an exit handler and of a cleanup attempt (statewalker-fsm#150): a hung one (a
// network call that never settles, a lock never released) must not block an exit, and above all
// not a terminate, which must always end. The deadline is wall-clock time (a timer), not the
// engine's clock: it bounds code that hangs in real time, and a manual clock never moves on its own.

/** A call that missed its deadline: it goes on in the background, and is ignored. */
export class DeadlineError extends Error {
  constructor(what: string, ms: number) {
    super(`${what} missed its deadline of ${ms} ms`);
    this.name = "DeadlineError";
  }
}

/**
 * Runs `call`, rejecting with a {@link DeadlineError} once `ms` milliseconds have passed without
 * it settling (no deadline when `ms` is not finite). A late result or error is ignored.
 */
export async function withDeadline<T>(
  call: () => T | Promise<T>,
  ms: number,
  what: string,
): Promise<T> {
  const running = Promise.resolve().then(call);
  if (!Number.isFinite(ms)) return running;
  running.catch(() => {});
  let timer: ReturnType<typeof setTimeout> | undefined;
  const missed = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new DeadlineError(what, ms)), ms);
  });
  try {
    return await Promise.race([running, missed]);
  } finally {
    clearTimeout(timer);
  }
}
