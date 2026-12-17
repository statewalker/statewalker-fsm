// Readers of a run repository across its repacks (statewalker-fsm#414). A pack set rescans its
// directory on a lookup miss at most once a second, and a loose object's every lookup misses the
// packs first: a reader opened before a repack, finding an object's loose copy gone within that
// second, would miss the object in its new pack. So a repack installs its pack, counts itself
// here, and only then removes the loose copies; a reader's lookup that finds nothing after a repack
// was counted rescans its packs and looks once more. Counted per process, not per repository:
// a reader rescans once after any repack, and only on a lookup that found nothing.
import type { PackSet } from "@statewalker/vcs-core";

let repacks = 0;

/** Counts a repack whose pack is installed: its loose copies may go from now on. */
export function noteRepack(): void {
  repacks++;
}

/** What a reader saw last: the repacks counted when its packs were last scanned. */
export type PacksSeen = { repacks: number };

/** A reader's view of the repacks, from now. */
export const packsSeen = (): PacksSeen => ({ repacks });

/**
 * `target` with each asynchronous method retried once when it resolves to nothing (undefined, or
 * false) and a repack was counted since `seen`: `packs` rescans first, so an object moved into a
 * new pack is found there. A method that returns at once (an iterable) is left as it is.
 */
export function retryingAfterRepack<T extends object>(
  target: T,
  packs: PackSet,
  seen: PacksSeen,
): T {
  return new Proxy(target, {
    get(object, key) {
      const value = Reflect.get(object, key, object);
      if (typeof value !== "function") return value;
      return (...args: unknown[]) => {
        const first = value.apply(object, args);
        if (!(first instanceof Promise)) return first;
        return first.then(async (result: unknown) => {
          if ((result !== undefined && result !== false) || seen.repacks === repacks) {
            return result;
          }
          seen.repacks = repacks;
          await packs.refresh();
          return value.apply(object, args);
        });
      };
    },
  });
}

const running = new Map<string, Promise<unknown>>();

/**
 * Runs `work` once the work queued before it for `key` (a repository's folder) is done: two runs
 * sharing a repository (an alternative's worktree) never repack it at once.
 */
export function serialized<T>(key: string, work: () => Promise<T>): Promise<T> {
  const before = running.get(key) ?? Promise.resolve();
  const next = before.then(work, work);
  const settled = next.catch(() => {});
  running.set(key, settled);
  void settled.then(() => {
    if (running.get(key) === settled) running.delete(key);
  });
  return next;
}
