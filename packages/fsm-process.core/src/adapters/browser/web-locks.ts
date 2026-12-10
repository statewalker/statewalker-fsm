import type { RunLease, RunLock } from "../../core/index.ts";

/** The part of the Web Locks API (`navigator.locks`) the run lock uses. */
export type WebLocks = {
  request(
    name: string,
    options: { ifAvailable?: boolean },
    callback: (lock: unknown) => Promise<void> | void,
  ): Promise<unknown>;
};

export type WebLocksRunLockOptions = {
  /** The lock manager; `navigator.locks` when absent. */
  locks?: WebLocks;
  /** Prefixes every run's lock name; default `fsm-process.run:`. */
  prefix?: string;
};

/**
 * The browser's run lock: one Web Lock per run, held while an engine advances it. Pages, Workers
 * and tabs of the origin share the locks: a held run is refused to all others. A lock lives as
 * long as its holder: closing the page or terminating the Worker frees it at once (there is no
 * expiry to wait for). A lease taken from its holder (another context requesting it with `steal`)
 * is lost: `held` turns false and `onLost` handlers run once.
 */
export function webLocksRunLock(options: WebLocksRunLockOptions = {}): RunLock {
  const prefix = options.prefix ?? "fsm-process.run:";
  const locks = () => {
    const found =
      options.locks ?? (globalThis.navigator as { locks?: WebLocks } | undefined)?.locks;
    if (!found) throw new Error("this runtime has no Web Locks (navigator.locks)");
    return found;
  };
  return {
    acquire(run) {
      return new Promise<RunLease | undefined>((resolve, reject) => {
        let free = () => {};
        const releasing = new Promise<void>((r) => {
          free = r;
        });
        let granted = false;
        let held = false;
        let released = false;
        const lostHandlers = new Set<() => void>();
        const done = locks()
          .request(`${prefix}${run}`, { ifAvailable: true }, (lock) => {
            if (!lock) return resolve(undefined);
            granted = held = true;
            resolve(lease);
            return releasing;
          })
          .then(
            () => {
              held = false;
            },
            (error) => {
              if (!granted) return reject(error);
              // Stolen: another context took the lock with `steal`.
              const wasHeld = held && !released;
              held = false;
              if (wasHeld) for (const handler of [...lostHandlers]) handler();
            },
          );
        const lease: RunLease = {
          run,
          get held() {
            return held;
          },
          onLost(handler) {
            lostHandlers.add(handler);
            return () => lostHandlers.delete(handler);
          },
          async release() {
            released = true;
            free();
            await done;
          },
        };
      });
    },
  };
}
