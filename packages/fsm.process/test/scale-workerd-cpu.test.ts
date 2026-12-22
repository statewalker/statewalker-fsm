// What the workerd sweep counts as an event's CPU (test/scale/sweep/workerd-cpu.ts,
// statewalker-fsm#510): the thread that runs the isolate, with V8's helper threads and the whole
// process reported beside it.
import { describe, expect, it } from "vitest";
import {
  cpuSpent,
  eventCpuMs,
  workerdCpuMeasures,
  workerdCpuOfThreads,
} from "./scale/sweep/workerd-cpu.ts";

// /proc/<pid>/task/<tid>/stat lines: utime and stime are fields 14 and 15 (ticks of 10 ms).
const stat = (tid: number, name: string, utime: number, stime: number) =>
  `${tid} (${name}) S 1 ${tid} 1 0 -1 4194560 100 0 0 0 ${utime} ${stime} 0 0 20 0 9`;

describe("the workerd process's CPU, by thread", () => {
  const pid = 1501;
  const threads = [
    { tid: 1501, name: "workerd", stat: stat(1501, "workerd", 400, 100) },
    { tid: 1502, name: "tokio-rt-worker", stat: stat(1502, "tokio-rt-worker", 7, 3) },
    { tid: 1506, name: "V8 DefaultWorke", stat: stat(1506, "V8 DefaultWorke", 150, 50) },
    { tid: 1508, name: "V8 DefaultWorke", stat: stat(1508, "V8 DefaultWorke", 90, 10) },
  ];
  const process = stat(1501, "workerd", 700, 200);

  it("splits it: the isolate's thread (the main one), V8's helper threads, the whole process", () => {
    expect(workerdCpuOfThreads(pid, process, threads)).toEqual({
      isolateMs: 5_000,
      v8Ms: 3_000,
      processMs: 9_000,
    });
  });

  it("reads 0 for a thread or a process that is gone", () => {
    expect(workerdCpuOfThreads(pid, undefined, [])).toEqual({
      isolateMs: 0,
      v8Ms: 0,
      processMs: 0,
    });
  });

  it("takes what an event spent as the difference of two readings", () => {
    const begin = { isolateMs: 100, v8Ms: 20, processMs: 150 };
    const end = { isolateMs: 400, v8Ms: 220, processMs: 700 };
    expect(cpuSpent(begin, end)).toEqual({ isolateMs: 300, v8Ms: 200, processMs: 550 });
  });

  it("judges an event by its isolate's thread, V8's helper threads left out", () => {
    expect(eventCpuMs({ isolateMs: 300, v8Ms: 200, processMs: 550 })).toBe(300);
  });

  it("measures a run's events: the isolate's CPU as the run's, the whole process beside it", () => {
    const events = [
      { isolateMs: 300, v8Ms: 200, processMs: 550 },
      { isolateMs: 500, v8Ms: 10, processMs: 520 },
    ];
    expect(workerdCpuMeasures(events)).toEqual({
      cpuMs: 800,
      events: 2,
      eventCpuMs: 500,
      processCpu: { cpuMs: 1_070, v8CpuMs: 210, eventCpuMs: 550 },
    });
  });
});
