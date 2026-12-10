// The run lock of a Durable Object runtime.
import type { RunLease, RunLock } from "../core/index.ts";

/** The leases held in each object, shared by every lock over the same object. */
const heldIn = new WeakMap<object, Set<string>>();

/**
 * The run lock of a Durable Object per run. The runtime runs at most one instance of an object
 * id at a time, so the run's object is the lock between hosts: only the engine in that object
 * advances the run. This lock keeps two engines inside one object from advancing the same run:
 * every lock over the same `object` shares its leases. Give it the object itself (the instance
 * the runtime created), not its state: a runtime may create a new object over the same state
 * (CellB's hibernation), which takes the run over. A lease is never lost while its object lives;
 * when the object goes, its engine goes with it.
 */
export function durableObjectRunLock(object: object): RunLock {
  let held = heldIn.get(object);
  if (!held) {
    held = new Set();
    heldIn.set(object, held);
  }
  const leases = held;
  return {
    async acquire(run) {
      if (leases.has(run)) return undefined;
      leases.add(run);
      let isHeld = true;
      const lease: RunLease = {
        run,
        get held() {
          return isHeld;
        },
        onLost: () => () => {},
        async release() {
          if (!isHeld) return;
          isHeld = false;
          leases.delete(run);
        },
      };
      return lease;
    },
  };
}
