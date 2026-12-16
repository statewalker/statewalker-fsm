// The agent-adapter port: its suite run against the scripted stand-ins and an adapter over a push
// source (eventStream), and the engine's guarded reading of a stream.
import { describe, expect, it } from "vitest";
import {
  type AgentAdapter,
  type AgentCall,
  type AgentEvent,
  consume,
  eventStream,
  scriptedAdapter,
} from "../../src/agents/index.ts";
import { agentAdapterSuite } from "../../src/conformance/index.ts";

const call = (state: string): AgentCall => ({
  prompt: "Answer.",
  outputs: { type: "object", properties: { answer: {} } },
  files: {
    async *read() {},
    async write() {},
    async *list() {},
    exists: async () => false,
    remove: async () => false,
  },
  tools: [],
  ownTools: [],
  inputs: {},
  agent: {},
  source: { run: "r", instance: "root", process: "P", hash: "h", state, visit: 1, call: 1 },
});

const untilAborted = (signal: AbortSignal) =>
  new Promise<never>((_, reject) => {
    if (signal.aborted) reject(signal.reason);
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  });

describe("agent adapter port: scriptedAdapter", () => {
  const adapter = scriptedAdapter({
    standIns: {
      Answer: () => ({ outputs: { answer: "42" } }),
      async *Slow(_call, { signal }) {
        yield { type: "text", text: "working" };
        await untilAborted(signal);
      },
    },
  });
  for (const test of agentAdapterSuite.tests) {
    it(test.name, () =>
      test.run({ adapter, call: () => call("Answer"), slowCall: () => call("Slow") }),
    );
  }

  it("fails a call without a stand-in", async () => {
    const events = adapter.run(call("Other"), { signal: new AbortController().signal });
    await expect(
      (async () => {
        for await (const _ of events) {
          // drain
        }
      })(),
    ).rejects.toThrow("no scripted stand-in for P/Other");
  });
});

describe("agent adapter port: an adapter over a push source (eventStream)", () => {
  // A stand-in for a child process: it emits lines on a timer and stops when aborted.
  const adapter: AgentAdapter = {
    run: (c, { signal }) =>
      eventStream((emit, sig) => {
        return new Promise((resolve, reject) => {
          let n = 0;
          const timer = setInterval(() => {
            emit({ type: "text", text: `line ${++n}` });
            if (c.source.state === "Answer" && n === 3) {
              clearInterval(timer);
              resolve({ outputs: { answer: "42" }, usage: { outputTokens: 3 } });
            }
          }, 1);
          sig.addEventListener("abort", () => {
            clearInterval(timer);
            reject(sig.reason);
          });
        });
      }, signal),
  };
  for (const test of agentAdapterSuite.tests) {
    it(test.name, () =>
      test.run({ adapter, call: () => call("Answer"), slowCall: () => call("Slow") }),
    );
  }

  it("streams the emitted events, then the result", async () => {
    const events: AgentEvent[] = [];
    for await (const e of adapter.run(call("Answer"), { signal: new AbortController().signal })) {
      events.push(e);
    }
    expect(events.map((e) => e.type)).toEqual(["text", "text", "text", "result"]);
  });

  it("drops events emitted after the result", async () => {
    const late: AgentAdapter = {
      run: (_c, { signal }) =>
        eventStream(async (emit) => {
          setTimeout(() => emit({ type: "text", text: "late" }), 0);
          return { outputs: {} };
        }, signal),
    };
    const events: AgentEvent[] = [];
    for await (const e of late.run(call("x"), { signal: new AbortController().signal })) {
      events.push(e);
    }
    await new Promise((r) => setTimeout(r, 5));
    expect(events).toEqual([{ type: "result", outputs: {} }]);
  });
});

describe("consume: the engine's reading of a call's stream", () => {
  it("ends on abort even when the adapter ignores its signal", async () => {
    const stubborn: AsyncIterable<AgentEvent> = {
      async *[Symbol.asyncIterator]() {
        yield { type: "text", text: "busy" };
        await new Promise(() => {}); // never ends, never looks at the signal
      },
    };
    const controller = new AbortController();
    const seen: AgentEvent[] = [];
    const reading = consume(stubborn, controller.signal, (e) => seen.push(e));
    await new Promise((r) => setTimeout(r, 5));
    controller.abort(new Error("exit"));
    await expect(reading).rejects.toThrow("exit");
    expect(seen).toEqual([{ type: "text", text: "busy" }]);
  });

  it("returns the result and ignores what follows it; a throwing listener fails nothing", async () => {
    const stream: AsyncIterable<AgentEvent> = {
      async *[Symbol.asyncIterator]() {
        yield { type: "text", text: "a" };
        yield { type: "result", outputs: { x: 1 } };
        yield { type: "text", text: "after" };
      },
    };
    const result = await consume(stream, new AbortController().signal, () => {
      throw new Error("listener");
    });
    expect(result).toEqual({ type: "result", outputs: { x: 1 } });
  });
});
