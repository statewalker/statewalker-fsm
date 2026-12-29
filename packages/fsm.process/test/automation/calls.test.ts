import { describe, expect, it } from "vitest";
import {
  type Answer,
  type CallSpec,
  createCalls,
  makeCall,
  operationAdapter,
  type Transport,
} from "../../docs/automation/engine/calls.ts";
import {
  type Connector,
  connectorProblems,
  fromMcp,
  fromOpenApi,
  operationsOf,
  type Repeat,
} from "../../docs/automation/engine/operations.ts";
import { STANDARD, withStandard } from "../../docs/automation/engine/standard.ts";
import type { AgentCall, AgentEvent } from "../../src/index.ts";

const text = { type: "string" };
const bank = (repeat: Repeat): Connector => ({
  system: "bank",
  operations: {
    pay: {
      description: "Pays.",
      effect: "write",
      repeat,
      input: { type: "object", required: ["to"], properties: { to: text } },
      output: { type: "object", required: ["id"], properties: { id: text } },
      errors: { closed: "The account is closed." },
      ...(repeat === "find"
        ? {
            find: {
              operation: "bank.payments",
              input: { to: "input.to" },
              found: "result.list.size() > 0",
              output: "result.list[0]",
            },
          }
        : {}),
    },
    payments: {
      description: "Lists payments.",
      effect: "read",
      input: { type: "object", properties: { to: text } },
      output: { type: "object", required: ["list"], properties: { list: { type: "array" } } },
    },
  },
});

/** A bank that plays what each try of `pay` gets, and keeps what was paid. */
function world(repeat: Repeat, plays: ("ok" | "lost" | "down" | "closed" | "busy" | "odd")[]) {
  const paid: { to: string; id: string; key: string }[] = [];
  const files = new Map<string, string>();
  const calls: string[] = [];
  const transport: Transport = async ({ operation, input, key }): Promise<Answer> => {
    calls.push(operation);
    if (operation === "bank.payments")
      return { status: "ok", output: { list: paid.filter((p) => p.to === input.to) } };
    const play = plays.shift() ?? "ok";
    if (play === "down") throw new Error("connection refused");
    if (play === "closed") return { status: "refused", code: "closed", message: "it is closed" };
    if (play === "busy") return { status: "busy", retryAfter: 5 };
    if (play === "odd") return { status: "ok", output: { wrong: 1 } };
    const known = repeat === "key" ? paid.find((p) => p.key === key) : undefined;
    const p = known ?? { to: input.to, id: `P${paid.length + 1}`, key };
    if (!known) paid.push(p);
    if (play === "lost") throw new Error("timed out");
    return { status: "ok", output: { id: p.id } };
  };
  const make = () =>
    createCalls({
      operations: operationsOf([bank(repeat)]),
      transport,
      pause: 1,
      log: {
        read: async (n) => files.get(n),
        write: async (n, t) => void files.set(n, t),
      },
    });
  return { paid, files, calls, make };
}
const spec: CallSpec = {
  operation: "bank.pay",
  input: { to: "vars.to" },
  save: { id: "result.id" },
  tell: { closed: "problem", down: "problem", unsure: "problem", refused: "problem" },
  events: {
    done: "paid",
    refused: "refused",
    unavailable: "down",
    unsure: "unsure",
    codes: { closed: "closed" },
    later: "later",
  },
  times: 2,
};
const given = (base = "r/root.Pay") => ({
  vars: { to: "Ana" },
  base,
  signal: new AbortController().signal,
});

describe("a call", () => {
  it("saves what the operation gave", async () => {
    const w = world("key", []);
    const made = await makeCall(w.make(), spec, given());
    expect(made).toMatchObject({ event: "paid", outputs: { id: "P1" } });
  });

  it("whose answer was lost pays once: by its key, or by looking first", async () => {
    for (const repeat of ["key", "find"] as const) {
      const w = world(repeat, ["lost"]);
      const made = await makeCall(w.make(), spec, given());
      expect(made, repeat).toMatchObject({ event: "paid", outputs: { id: "P1" } });
      expect(w.paid, repeat).toHaveLength(1);
    }
  });

  it("that cannot be repeated says that nobody can tell", async () => {
    const w = world("never", ["lost"]);
    const made = await makeCall(w.make(), spec, given());
    expect(made.event).toBe("unsure");
    expect(made.outputs.problem).toContain("nobody can tell");
    expect(w.calls).toEqual(["bank.pay"]);
  });

  it("is not made again once it is settled, whoever asks", async () => {
    const w = world("never", []);
    await makeCall(w.make(), spec, given());
    const again = await makeCall(w.make(), spec, given());
    expect(again).toMatchObject({ event: "paid", outputs: { id: "P1" } });
    expect(w.paid).toHaveLength(1);
    // another round of the step is another call
    const round = { ...given(), vars: { to: "Ana", n: 1 } };
    await makeCall(w.make(), { ...spec, round: "n" }, round);
    expect(w.paid).toHaveLength(2);
  });

  it("the host stopped in is taken up by what its operation allows", async () => {
    for (const [repeat, event, paid] of [
      ["key", "paid", 1],
      ["find", "paid", 1],
      ["never", "unsure", 1],
    ] as const) {
      const w = world(repeat, []);
      const stop = new AbortController();
      const calls = w.make();
      const gone = createCalls({
        operations: calls.operations,
        log: {
          read: async (n) => w.files.get(n),
          write: async (n, t) => void w.files.set(n, t),
        },
        // it happens, and the host is gone before the answer
        transport: async ({ input, key }) => {
          w.paid.push({ to: input.to, id: "P1", key });
          stop.abort();
          throw new Error("gone");
        },
      });
      await expect(makeCall(gone, spec, { ...given(), signal: stop.signal })).rejects.toThrow();
      const made = await makeCall(w.make(), spec, given());
      expect(made.event, repeat).toBe(event);
      expect(w.paid, repeat).toHaveLength(paid);
    }
  });

  it("goes by a refusal's own route, and says why", async () => {
    const w = world("key", ["closed"]);
    expect(await makeCall(w.make(), spec, given())).toMatchObject({
      event: "closed",
      outputs: { problem: "bank.pay: it is closed" },
    });
  });

  it("waits where the system asks to", async () => {
    const w = world("key", ["busy", "ok"]);
    expect((await makeCall(w.make(), spec, given())).event).toBe("paid");
  });

  it("comes back later while the system is down, and gives up in the end", async () => {
    const w = world("key", Array(9).fill("down"));
    const calls = w.make();
    const events: string[] = [];
    for (let i = 0; i < 3; i++) events.push((await makeCall(calls, spec, given())).event);
    expect(events).toEqual(["later", "later", "down"]);
  });

  it("whose answer cannot be used is not made again", async () => {
    const w = world("key", ["odd"]);
    const made = await makeCall(w.make(), spec, given());
    expect(made.event).toBe("down");
    expect(made.outputs.problem).toContain("does not fit");
    expect(w.calls).toHaveLength(1);
  });

  it("whose own expression fails says so, and does not go round for ever", async () => {
    const w = world("key", []);
    const call = {
      agent: { call: { ...spec, save: { id: "result.nothing.id" } } },
      source: { run: "r", instance: "root", state: "Pay" },
      inputs: { to: "Ana" },
    } as unknown as AgentCall;
    const said: AgentEvent[] = [];
    const { signal } = new AbortController();
    for await (const e of operationAdapter(w.make()).run(call, { signal } as never)) said.push(e);
    expect(said.at(-1)).toMatchObject({ type: "result", outputs: { event: "down" } });
    expect(JSON.stringify(said.at(-1))).toContain("bank.pay: ");
    expect(w.paid).toHaveLength(1);
  });

  it("with an input the operation does not take is never sent", async () => {
    const w = world("key", []);
    const made = await makeCall(w.make(), { ...spec, input: { to: "1" } }, given());
    expect(made.event).toBe("refused");
    expect(w.calls).toHaveLength(0);
  });
});

describe("a call for each item", () => {
  const each: CallSpec = {
    ...spec,
    input: { to: "item.name" },
    each: "vars.people",
    itemKey: "item.name",
    save: { ids: "results.map(r, r.result.id)", lost: 'failed.map(f, f.key + ": " + f.code)' },
    events: { done: "all", partly: "some", unavailable: "some", later: "later" },
  };
  const people = Array.from({ length: 30 }, (_, i) => ({ name: `p${i}` }));

  it("keeps what failed apart, in the list's order", async () => {
    const w = world("key", ["ok", "closed"]);
    const made = await makeCall(w.make(), each, { ...given(), vars: { people } });
    expect(made.event).toBe("some");
    expect(made.outputs.ids).toHaveLength(29);
    expect(made.outputs.lost).toEqual(["p1: closed"]);
  });

  it("goes on with those not settled, and calls nobody twice", async () => {
    // two items are tried three times each while the bank is down
    const w = world("never", []);
    const down = world("never", Array(400).fill("busy"));
    const calls = w.make();
    const first = { ...given(), vars: { people: people.slice(0, 10) } };
    expect((await makeCall(calls, each, first)).event).toBe("all");
    expect(down.paid).toHaveLength(0);
    const made = await makeCall(calls, each, { ...given(), vars: { people } });
    expect(made.event).toBe("all");
    expect(new Set(w.paid.map((p) => p.to)).size).toBe(30);
    expect(w.paid).toHaveLength(30);
  });

  it("of an empty list is done", async () => {
    const w = world("key", []);
    const made = await makeCall(w.make(), each, { ...given(), vars: { people: [] } });
    expect(made).toMatchObject({ event: "all", outputs: { ids: [], lost: [] } });
  });
});

describe("operations", () => {
  it("are read from an OpenAPI document", () => {
    const c = fromOpenApi("shop", {
      openapi: "3.1.0",
      info: { title: "Shop" },
      paths: {
        "/orders/{id}": {
          get: {
            operationId: "order",
            summary: "An order.",
            parameters: [{ name: "id", in: "path", required: true, schema: text }],
            responses: {
              "200": {
                description: "ok",
                content: { "application/json": { schema: { type: "object" } } },
              },
            },
          },
        },
      },
    });
    expect(connectorProblems([c])).toEqual([]);
    expect(operationsOf([c]).get("shop.order")).toMatchObject({ effect: "read", repeat: "safe" });
  });

  it("are read from an MCP server's tools", () => {
    const c = fromMcp("desk", [
      {
        name: "close",
        description: "Closes a ticket.",
        inputSchema: { type: "object" },
        outputSchema: { type: "object" },
        annotations: { idempotentHint: true },
      },
      { name: "page", description: "Pages.", inputSchema: { type: "object" } },
    ]);
    const ops = operationsOf([c]);
    expect(ops.get("desk.close")?.repeat).toBe("safe");
    expect(ops.get("desk.page")?.repeat).toBe("never");
  });

  it("of code need no outside system", async () => {
    expect(connectorProblems([STANDARD])).toEqual([]);
    const t = withStandard(
      async () => ({ status: "refused", code: "x", message: "" }),
      () => Date.parse("2026-03-04T09:00:00Z"),
    );
    const go = (operation: string, input: unknown) =>
      t({ operation, input, key: "k", signal: new AbortController().signal });
    expect(await go("code.sum", { numbers: [0.1, 0.2] })).toMatchObject({ output: { sum: 0.3 } });
    expect(await go("code.daysSince", { date: "2026-03-01" })).toMatchObject({
      output: { days: 3 },
    });
    expect(await go("code.daysSince", { date: "soon" })).toMatchObject({ status: "refused" });
  });
});
