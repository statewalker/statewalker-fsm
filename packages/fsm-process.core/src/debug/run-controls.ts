// The Run controls of one engine, and how a stopped run resumes with the Run control a debugger
// left (statewalker/statewalker-fsm#146). Every path that resumes a run (the engine API's `open`,
// a host's own `open` and its startup scan, the run object on workerd) goes through
// `resumeWithRunControl`, the single owner of that decision: without `paused` the run opens as a
// debugger left it (paused when one held it), and its stored breakpoints are armed before
// anything commits.
import type { Engine, RunHandle } from "../core/index.ts";
import { type DebugStore, debugStore } from "./debug-store.ts";
import { type RunControlState, SharedRunControl } from "./run-control.ts";

/** One engine's Run controls: one per live run, shared by every caller, kept in its debug store. */
export type RunControls = {
  /** The debug store of the engine's run store (Run control and Debug sessions). */
  readonly store: DebugStore;
  /**
   * The live run's Run control, created with what a debugger left in the debug store (its
   * breakpoints, why it stopped) and kept there; dropped when the run ends.
   */
  of(handle: RunHandle): Promise<SharedRunControl>;
  /** A Run control's state once what changed is stored. */
  stateOf(control: SharedRunControl): Promise<RunControlState>;
};

const byEngine = new WeakMap<Engine, RunControls>();

/** The engine's Run controls: the same object for every caller of the same engine. */
export function runControlsOf(engine: Engine): RunControls {
  let found = byEngine.get(engine);
  if (!found) {
    found = createRunControls(engine);
    byEngine.set(engine, found);
  }
  return found;
}

function createRunControls(engine: Engine): RunControls {
  const store = debugStore(engine.ports.runStore.files);
  const now = () => engine.ports.clock.now();
  const controls = new Map<string, Promise<SharedRunControl>>();
  return {
    store,
    of(handle) {
      let control = controls.get(handle.id);
      if (!control) {
        const run = handle.id;
        control = store.readControl(run).then((stored) => {
          const created = new SharedRunControl(handle, {
            now,
            bus: engine.bus,
            ...(stored ? { restored: stored } : {}),
            keep: (kept) => void store.writeControl({ run, ...kept }),
          });
          const forget = () => {
            controls.delete(run);
            created.close();
          };
          handle.finished.then(forget, forget);
          return created;
        });
        // A store that failed to read is asked again by the next caller.
        control.catch(() => {
          if (controls.get(run) === control) controls.delete(run);
        });
        controls.set(run, control);
      }
      return control;
    },
    async stateOf(control) {
      await store.flush(control.run);
      return control.toJSON();
    },
  };
}

/**
 * Resumes a stopped run with its stored Run control. `paused` decides when given; without it the
 * run opens as a debugger left it. `resume(hold)` resumes the run (taking its lease, hosting it),
 * held when `hold`: it is held whenever a debugger paused it or left breakpoints, so they are
 * armed before anything commits, and let go once they are unless it opens paused.
 */
export async function resumeWithRunControl(
  engine: Engine,
  run: string,
  options: { paused?: boolean; resume(hold: boolean): Promise<RunHandle> },
): Promise<RunHandle> {
  const controls = runControlsOf(engine);
  const stored = await controls.store.readControl(run);
  const pause = options.paused ?? stored?.paused ?? false;
  const hold = pause || !!stored?.breakpoints.length;
  const handle = await options.resume(hold);
  if (hold && engine.handle(run)) {
    const control = await controls.of(handle);
    if (!pause) control.continue();
    await controls.stateOf(control);
  }
  return handle;
}
