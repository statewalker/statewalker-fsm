// The runner object of jobs run outside a run's object (statewalker-root#696, decision 11): a
// result is kept until it is delivered, so a failed delivery never runs the effect again.
import { describe, expect, it } from "vitest";
import { encodeMessage, JobRunner, type JobTask } from "../../src/durable-object/index.ts";

/** A Durable Object state with an in-memory storage and alarm. */
function fakeState() {
  const data = new Map<string, unknown>();
  let alarm: number | undefined;
  const storage = {
    get: async (key: string) => structuredClone(data.get(key)),
    put: async (key: string, value: unknown) => {
      data.set(key, structuredClone(value));
    },
    delete: async (key: string) => data.delete(key),
    list: async ({ prefix }: { prefix: string }) =>
      new Map(
        [...data].filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k, structuredClone(v)]),
      ),
    setAlarm: async (time: number) => {
      alarm = time;
    },
  };
  return {
    ctx: { storage } as never,
    get alarm() {
      return alarm;
    },
    clearAlarm() {
      alarm = undefined;
    },
    data,
  };
}

const task = (key: string): JobTask => ({
  run: "r1",
  instance: "root",
  record: {
    version: 1,
    key,
    kind: "notify",
    input: { key },
    digest: `sha256:${key}`,
    recovery: "fail",
    by: { state: "Send", visit: 1 },
    status: "running",
    attempts: [{ startedAt: 1 }],
  },
});

const post = (runner: JobRunner, t: JobTask) =>
  runner.fetch(new Request("http://runner/", { method: "POST", body: encodeMessage(t) }));

describe("a job runner", () => {
  it("keeps a result until it is delivered: a failed delivery never runs the effect again", async () => {
    const state = fakeState();
    const effects: string[] = [];
    const delivered: string[] = [];
    let refuse = true;
    const runner = new JobRunner(state.ctx, {
      executors: {
        notify: {
          run: async (record) => {
            effects.push(record.key);
            return `sent ${record.key}`;
          },
        },
      },
      deliver: async (t, delivery) => {
        if (refuse && t.record.key === "a") throw new Error("the run object answered 500");
        delivered.push(`${delivery.key}: ${(delivery as { outcome: string }).outcome}`);
      },
    });
    await post(runner, task("a"));
    await post(runner, task("b"));
    state.clearAlarm();
    await runner.alarm();
    // b is delivered although a's delivery failed; a's alarm is armed again.
    expect(effects).toEqual(["a", "b"]);
    expect(delivered).toEqual(["b: sent b"]);
    expect(state.alarm).toBeTypeOf("number");
    refuse = false;
    await runner.alarm();
    expect(effects).toEqual(["a", "b"]);
    expect(delivered).toEqual(["b: sent b", "a: sent a"]);
    expect([...state.data.keys()]).toEqual([]);
  });
});
