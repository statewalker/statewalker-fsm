// A host's start: every run the run index shows running, and this engine does not advance yet, is
// opened through the engine API (statewalker/statewalker-fsm#124). The API's open restores the
// run's Run control (a debugger's pause, its breakpoints) and goes through the host's resume, which
// takes the run's lease: a run another host holds is skipped, left to it.
import { type Actor, RunLockedError } from "../core/index.ts";
import type { EngineApi } from "./engine-api.ts";

/** What {@link resumeRunning} did with the running runs this engine did not advance. */
export type ResumedRuns = {
  /** Opened: this engine advances them now. */
  opened: string[];
  /** Another host holds their lease ({@link RunLockedError}): left to it. */
  locked: string[];
  /** Not opened for another reason (ended since its last commit, a refused act, …). */
  failed: Array<{ run: string; error: unknown }>;
};

/**
 * Opens, as `actor` (who needs `run.control` on each), every run the index shows running that this
 * engine does not advance, one after another. Never throws for one run: see the result.
 */
export async function resumeRunning(api: EngineApi, actor: Actor): Promise<ResumedRuns> {
  const resumed: ResumedRuns = { opened: [], locked: [], failed: [] };
  for (const info of await api.runs(actor, { status: "running" })) {
    if (info.live) continue;
    try {
      await api.open(actor, info.run);
      resumed.opened.push(info.run);
    } catch (error) {
      if (error instanceof RunLockedError) resumed.locked.push(info.run);
      else resumed.failed.push({ run: info.run, error });
    }
  }
  return resumed;
}
