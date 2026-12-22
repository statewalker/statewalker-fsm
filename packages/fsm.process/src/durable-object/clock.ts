// The clock of a Durable Object: the object's one storage alarm.
import type { Clock } from "../core/index.ts";
import type { DurableObjectStorageLike } from "./types.ts";

/** A clock whose alarm is the object's storage alarm: the object's `alarm()` calls `fire()`. */
export type AlarmClock = Clock & {
  /** Runs the alarm handlers: what the object's `alarm()` handler calls. */
  fire(): void;
  /**
   * Asks for an alarm now (the object's next event: the next slice of a long run,
   * statewalker-fsm#226), keeping the engine's next timer, which is armed again once it came.
   */
  wakeSoon(): void;
  /**
   * Asks for an alarm at `at` at the latest (a copy's next slice after a failure,
   * statewalker-fsm#492), keeping the engine's next timer and an earlier request.
   */
  wakeAt(at: number): void;
};

/**
 * The clock of a Durable Object: `Date.now()`, and the object's storage alarm (one per object,
 * kept across evictions: an alarm wakes an evicted object). The object forwards its `alarm()` to
 * {@link AlarmClock.fire}. Storage errors of `setAlarm` are reported through `onError`.
 */
export function alarmClock(
  storage: Pick<DurableObjectStorageLike, "setAlarm" | "deleteAlarm">,
  options: { now?: () => number; onError?: (error: unknown) => void } = {},
): AlarmClock {
  const now = options.now ?? (() => Date.now());
  const onError = options.onError ?? ((error) => console.error("alarm clock:", error));
  const handlers = new Set<() => void>();
  // Storage calls are queued in order, so a clear never overtakes the alarm it clears.
  let queue: Promise<void> = Promise.resolve();
  const enqueue = (task: () => Promise<void>) => {
    queue = queue.then(task).catch(onError);
  };
  // The engine's next timer, and whether the object asked to be woken now: the alarm is the
  // earlier of the two.
  let timerAt: number | undefined;
  let soon = false;
  // A wake asked for a time (wakeAt), until the alarm that comes at or after it.
  let wakeAt: number | undefined;
  const arm = () => {
    const asked = [soon ? now() : undefined, timerAt, wakeAt].filter(
      (t): t is number => t !== undefined,
    );
    const at = asked.length ? Math.min(...asked) : undefined;
    if (at === undefined) enqueue(() => storage.deleteAlarm());
    else enqueue(() => storage.setAlarm(at));
  };
  return {
    now,
    setAlarm(at) {
      timerAt = at;
      arm();
    },
    onAlarm(handler) {
      handlers.add(handler);
      return () => {
        handlers.delete(handler);
      };
    },
    wakeSoon() {
      if (soon) return;
      soon = true;
      arm();
    },
    wakeAt(at) {
      if (wakeAt !== undefined && wakeAt <= at) return;
      wakeAt = at;
      arm();
    },
    fire() {
      const due = wakeAt !== undefined && wakeAt <= now();
      if (soon || due) {
        soon = false;
        if (due) wakeAt = undefined;
        arm();
      }
      for (const handler of [...handlers]) handler();
    },
  };
}
