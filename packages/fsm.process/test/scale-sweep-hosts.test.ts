// The pieces of the browser and workerd sweep hosts that run in Node (test/scale/sweep,
// statewalker-root#773): reading a process's CPU time and memory from /proc, and the run store
// that lets an isolate's inspector sample its heap while the scenario runs.
import { describe, expect, it } from "vitest";
import { cpuMsOfStat, highWaterOfStatus, parentOfStat } from "./scale/sweep/proc.ts";
import {
  decodeBundleFailure,
  decodeEventResponse,
  decodePointRequest,
  encodeBundleFailure,
  encodeEventResponse,
  encodePointRequest,
  nextEventUrl,
  pointOfUrl,
  pointUrl,
  workerdObjectOf,
} from "./scale/sweep/workerd-protocol.ts";
import { yieldingRunStore } from "./scale/sweep/yielding.ts";

// A line of /proc/<pid>/stat: the name may hold spaces and parentheses.
const stat = "4242 (workerd (main)) S 4000 4242 4000 0 -1 4194560 100 0 0 0 1234 56 0 0 20 0 9";

describe("/proc", () => {
  it("reads a process's CPU time, user and system, in ms (USER_HZ 100)", () => {
    expect(cpuMsOfStat(stat)).toBe((1234 + 56) * 10);
  });

  it("reads its parent and its name", () => {
    expect(parentOfStat(stat)).toEqual({ ppid: 4000, name: "workerd (main)" });
  });

  it("reads its resident high-water mark, in bytes", () => {
    const status = "Name:\tworkerd\nVmPeak:\t 999 kB\nVmHWM:\t  2048 kB\nVmRSS:\t  1024 kB\n";
    expect(highWaterOfStatus(status)).toBe(2048 * 1024);
  });
});

describe("the yielding run store", () => {
  const files = () => {
    const calls: string[] = [];
    const store = {
      files: {
        write: async (path: string) => {
          calls.push(`write ${path}`);
        },
        exists: async (path: string) => {
          calls.push(`exists ${path}`);
          return true;
        },
      },
      append: async (path: string) => {
        calls.push(`append ${path}`);
      },
    };
    return { calls, store };
  };

  it("passes every call through", async () => {
    const { calls, store } = files();
    const y = yieldingRunStore(store as never, {
      everyMs: 25,
      now: () => 0,
      yield: async () => {},
    });
    await y.files.write("/a", []);
    expect(await y.files.exists("/b")).toBe(true);
    await y.append?.("/c", new Uint8Array());
    expect(calls).toEqual(["write /a", "exists /b", "append /c"]);
  });

  it("yields to the event loop before a call once everyMs passed since the last yield", async () => {
    const { calls, store } = files();
    let now = 0;
    const y = yieldingRunStore(store as never, {
      everyMs: 25,
      now: () => now,
      yield: async () => {
        calls.push("yield");
      },
    });
    await y.files.write("/a", []);
    now = 24;
    await y.files.write("/b", []);
    now = 26;
    await y.files.write("/c", []);
    await y.files.write("/d", []);
    expect(calls).toEqual(["write /a", "write /b", "yield", "write /c", "write /d"]);
  });
});

describe("the workerd sweep's protocol", () => {
  it("routes a point to its object, by kind and name, and its next event to the same object", () => {
    expect(pointOfUrl(pointUrl("engine", "p1"))).toEqual({
      object: "engine",
      id: "p1",
      next: false,
    });
    expect(pointOfUrl(nextEventUrl("run", "p2"))).toEqual({ object: "run", id: "p2", next: true });
    expect(pointOfUrl("http://scale/other/p1")).toBeUndefined();
    expect(pointOfUrl("http://scale/engine")).toBeUndefined();
    expect(pointOfUrl("http://scale/engine/p1/other")).toBeUndefined();
  });

  it("reads a point's object kind from its host, the engine object by default", () => {
    expect(workerdObjectOf(undefined)).toBe("engine");
    expect(workerdObjectOf("run")).toBe("run");
    expect(() => workerdObjectOf("tenant")).toThrow(/no workerd object/);
  });

  it("round-trips a point's shape, its slice per event, and a bundler's failure", () => {
    const shape = { width: 3, depth: 1, waiting: 2 };
    expect(decodePointRequest(encodePointRequest({ shape }))).toEqual({ shape });
    const slice = { commits: 3, ms: 1_000 };
    expect(decodePointRequest(encodePointRequest({ shape, slice }))).toEqual({ shape, slice });
    expect(decodeBundleFailure(encodeBundleFailure("no entry"))).toBe("no entry");
  });

  it("round-trips an event's outcome: its slice spent, or the point's result", () => {
    expect(decodeEventResponse(encodeEventResponse({ spent: true }))).toEqual({ spent: true });
    const failure = { failure: { kind: "error" as const, message: "a check failed" } };
    expect(decodeEventResponse(encodeEventResponse(failure))).toEqual(failure);
    expect(decodeEventResponse("garbage")).toEqual({
      failure: { kind: "error", message: "no point result: garbage" },
    });
  });
});
