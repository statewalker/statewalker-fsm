import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  asJob,
  codeStates,
  faults,
  libraryOf,
  remindersOf,
} from "../../docs/automation/frame/frame.ts";
import { createAgents } from "../../src/agents/index.ts";
import { buildLibrary, manualClock, singleUserPolicy } from "../../src/index.ts";
import { createNodeHost, nodeBundler } from "../../src/node/index.ts";

// biome-ignore lint/suspicious/noExplicitAny: JSON of any shape
type Json = any;
const frame: Json = {
  process: "Rare book",
  goal: "The reader has the book, or knows why not.",
  event: { id: "event.id", parameters: { book: "string", days: "number" } },
  people: { vera: { is: "Vera, the librarian", mail: "vera@library.example" } },
  keeps: { title: "string: the title", why: "string: why not" },
  start: "Check",
  states: {
    Check: {
      does: "Looks the book up.",
      done: "We know whether Vera must agree.",
      next: { rare: "AskVera", failed: "Lend" },
    },
    AskVera: {
      does: "Vera decides.",
      done: "Vera chose.",
      asks: "vera",
      message: "May ${vars.title} go out for ${params.days} days?",
      remind: { every: "2 days" },
      late: { after: "5 days", to: "refused" },
      next: { lend: "Lend", copy: "Lend", never: "refused" },
      choices: { copy: "only a copy" },
      keep: "why",
    },
    Lend: { does: "Lends it.", done: "It is out.", next: { lent: "lent" } },
  },
  ends: { lent: "The reader has it.", refused: "The reader knows why not." },
};
const event = { id: "e1", book: "b1", days: 3 };
let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "frame-"));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("a frame", () => {
  it("names every fault with its place", () => {
    const bad = structuredClone(frame);
    bad.states.Lend.next.lent = "nowhere";
    bad.states.AskVera.asks = "tom";
    expect(faults(bad, ["Check"])).toEqual([
      "AskVera: asks tom, who is not in `people`",
      "Lend: lent goes to nowhere, which does not exist",
      "Lend: steps.mjs exports no Lend",
      "lent: nothing leads to it",
    ]);
    expect(faults(frame, ["Check", "Lend"])).toEqual([]);
  });

  it("reminds at given times, or as long as the question is open", () => {
    const day = 86_400_000;
    expect(remindersOf(frame.states.AskVera)).toEqual([2 * day, 4 * day]);
    expect(remindersOf({ remind: ["1 day"] })).toEqual([day]);
    expect(remindersOf({})).toEqual([]);
  });

  it("goes on with a step after the host stopped in the middle of it, with its finished parts kept", async () => {
    const built = await buildLibrary(libraryOf(frame), { bundler: nodeBundler() });
    expect(built.issues.filter((i) => i.severity === "error")).toEqual([]);
    const looked: string[] = [];
    let hang = true;
    const steps = {
      Check: async ({ step }: Json) => {
        const title = await step.do("look up", () => {
          looked.push("up");
          return "Atlas";
        });
        await step.do("ask the shelf", () => (hang ? new Promise(() => {}) : 1));
        return { event: "rare", title };
      },
      Lend: async () => ({ event: "lent" }),
    };
    const actor = { kind: "person" as const, id: "all" };
    const open = () => {
      const code = codeStates({
        steps,
        event,
        since: 0,
        env: () => ({}),
        file: (k) => join(dir, `${k}.json`),
        now: () => 0,
      });
      return createNodeHost({
        home: join(dir, "home"),
        actor,
        clock: manualClock(0),
        policy: singleUserPolicy(actor),
        agents: () => createAgents({ adapters: { all: code.adapter }, default: "all" }),
      });
    };
    let host = await open();
    await host.publish(built.bundles);
    const { id } = await host.start("RareBook", { parameters: { book: "b1", days: 3 } });
    while (!looked.length) await new Promise((r) => setTimeout(r, 5));
    await new Promise((r) => setTimeout(r, 50));
    await host.close();
    hang = false;
    host = await open();
    const run = await host.open(id);
    await run.settle({ idle: 60 });
    const [asked] = run.openRequests();
    expect(asked.request.message).toBe("May Atlas go out for 3 days?");
    expect(looked).toEqual(["up"]);
    await run.answer(asked.surface, {
      action: "accept",
      value: { choice: "copy", comment: "gently" },
    });
    expect(await run.settle({ idle: 60 })).toBe("ended");
    expect((await run.handle.finished).event).toBe("lent");
    await host.close();
  });

  it("runs as one job too, with no engine", async () => {
    const step = {
      do: async (_: string, a: Json, b?: Json) => (b ?? a)(),
      waitForEvent: async () => ({ payload: { text: "never" } }),
    };
    const run = asJob(frame, { Check: async () => ({ event: "rare" }), Lend: async () => ({}) });
    const env = { ask: async () => "a1", now: () => 0 };
    expect(await run({ payload: event }, step, env)).toBe("refused");
  });
});
