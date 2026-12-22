// What the workerd sweep counts as an event's CPU (statewalker-fsm#510): the one place that
// decides it. workerd runs the isolate on its main thread; V8's helper threads (background GC and
// compilation, `V8 DefaultWorke…`) and workerd's I/O threads (`tokio-rt-worker`) run beside it.
// From workerd 1.20261217.1 V8's helpers take far more of the process (EngineObject at 1,000 runs:
// 29.4 s of 79.1 s), so the sweep judges an event by the isolate's thread and reports the V8
// threads and the whole process beside it.
//
// An assumption: that Cloudflare's 30 s CPU per event counts the isolate's thread only. To
// confirm on a deployed object with statewalker-fsm#405.
import type { ShapeMeasures } from "../../../src/conformance/index.ts";
import { cpuMsOfStat, statOf, type ThreadStat, threadStatsOf } from "./proc.ts";

/** The CPU time of a workerd process (ms): its isolate's thread, V8's helper threads, the whole. */
export type WorkerdCpu = { isolateMs: number; v8Ms: number; processMs: number };

/** V8's helper threads, by the name V8 gives them (`V8 DefaultWorker`, cut to 15 characters). */
const V8_THREAD = /^V8 /;

/** Splits a workerd process's CPU by thread, from its stat line and its threads'. */
export function workerdCpuOfThreads(
  pid: number,
  processStat: string | undefined,
  threads: ThreadStat[],
): WorkerdCpu {
  let isolateMs = 0;
  let v8Ms = 0;
  for (const { tid, name, stat } of threads) {
    if (tid === pid) isolateMs += cpuMsOfStat(stat);
    else if (V8_THREAD.test(name)) v8Ms += cpuMsOfStat(stat);
  }
  return { isolateMs, v8Ms, processMs: processStat ? cpuMsOfStat(processStat) : 0 };
}

/** A workerd process's CPU so far, by thread (0 once it is gone). */
export const workerdCpuOf = (pid: number): WorkerdCpu =>
  workerdCpuOfThreads(pid, statOf(pid), threadStatsOf(pid));

/** What was spent between two readings. */
export const cpuSpent = (begin: WorkerdCpu, end: WorkerdCpu): WorkerdCpu => ({
  isolateMs: end.isolateMs - begin.isolateMs,
  v8Ms: end.v8Ms - begin.v8Ms,
  processMs: end.processMs - begin.processMs,
});

/** The CPU an event is judged by (`RuntimeLimits.cpuMs`): its isolate's thread's. */
export const eventCpuMs = (spent: WorkerdCpu) => spent.isolateMs;

/** A run's CPU measures from what each of its events spent. */
export function workerdCpuMeasures(
  events: WorkerdCpu[],
): Required<Pick<ShapeMeasures, "cpuMs" | "events" | "eventCpuMs" | "processCpu">> {
  const sum = (of: (e: WorkerdCpu) => number) => events.reduce((a, e) => a + of(e), 0);
  return {
    cpuMs: sum(eventCpuMs),
    events: events.length,
    eventCpuMs: Math.max(...events.map(eventCpuMs)),
    processCpu: {
      cpuMs: sum((e) => e.processMs),
      v8CpuMs: sum((e) => e.v8Ms),
      eventCpuMs: Math.max(...events.map((e) => e.processMs)),
    },
  };
}
