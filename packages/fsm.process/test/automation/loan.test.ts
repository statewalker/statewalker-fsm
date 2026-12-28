// The worked example of an automation (formalize3/examples/loan), compiled, on the real engine over a fake store:
// its calls through failures, a restart in the middle and a second delivery.
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  type Answer,
  createCalls,
  type Transport,
  withOperations,
} from "../../docs/automation/engine/calls.ts";
import { type Automation, deliver } from "../../docs/automation/engine/host.ts";
import { operationsOf } from "../../docs/automation/engine/operations.ts";
import { expandCalls } from "../../docs/from-description-to-run/formalize3/compiler/calls.ts";
import {
  compile,
  loadModel,
} from "../../docs/from-description-to-run/formalize3/compiler/compile.ts";
import { createAgents, scriptedAdapter } from "../../src/agents/index.ts";
import { buildLibrary, manualClock, singleUserPolicy } from "../../src/index.ts";
import { createNodeHost, nodeBundler } from "../../src/node/index.ts";

const LOAN = fileURLToPath(
  new URL("../../docs/from-description-to-run/formalize3/examples/loan", import.meta.url),
);
const json = (f: string) => JSON.parse(readFileSync(join(LOAN, f), "utf8"));
const operations = operationsOf(json("operations.json"));
const tmp = mkdtempSync(join(tmpdir(), "loan-"));
let built: Awaited<ReturnType<typeof buildLibrary>>;
let automation: Automation;
beforeAll(async () => {
  const { model, problems } = loadModel(join(LOAN, "model.json"));
  expect(problems).toEqual([]);
  const { files } = await compile(model!, tmp, "source.md");
  automation = JSON.parse(files["automation.json"]);
  const library = Object.fromEntries(
    Object.entries(files)
      .filter(([p]) => p.startsWith("processes/"))
      .map(([p, t]) => [p.slice("processes/".length), t]),
  );
  built = await buildLibrary(library, { bundler: nodeBundler() });
  expect(built.valid).toBe(true);
});
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

type Play = "lost" | "down" | "stop" | { refused: string };
/** A store and its mail, which play what the next calls of an operation get. */
function world(value: number, plays: Record<string, Play[]> = {}) {
  const reserved: string[] = [];
  const mails: { to: string; text: string }[] = [];
  const seen = new Map<string, unknown>();
  let stopped = () => {};
  const effects: Record<string, (input: Record<string, string>) => unknown> = {
    "store.item": () => ({
      title: "Camera",
      value,
      waiting: [
        { id: "p7", email: "ines@example.org" },
        { id: "p8", email: "tom@example.org" },
      ],
    }),
    "store.reserve": (i) => {
      reserved.push(i.item);
      return { number: `R-${reserved.length}` };
    },
    "mail.send": (i) => {
      mails.push({ to: i.to, text: i.text });
      return { id: `m-${mails.length}` };
    },
  };
  const transport: Transport = async ({ operation, input, key, signal }): Promise<Answer> => {
    const play = plays[operation]?.shift();
    if (play === "down") throw new Error("connection refused");
    if (typeof play === "object")
      return { status: "refused", code: play.refused, message: play.refused };
    if (!seen.has(key)) seen.set(key, effects[operation](input));
    if (play === "lost") throw new Error("timed out");
    if (play === "stop") {
      stopped();
      await new Promise((_, no) => signal.addEventListener("abort", () => no(signal.reason)));
    }
    return { status: "ok", output: seen.get(key) };
  };
  return { reserved, mails, transport, onStop: (f: () => void) => (stopped = f) };
}

async function hosted(w: ReturnType<typeof world>, home = mkdtempSync(join(tmp, "home-"))) {
  const clock = manualClock(Date.parse("2026-03-02T09:00:00Z"));
  const actor = { kind: "person" as const, id: "keeper" };
  const open = () =>
    createNodeHost({
      home,
      actor,
      clock,
      policy: singleUserPolicy(actor),
      agents: () =>
        createAgents({
          adapters: {
            all: withOperations(
              scriptedAdapter({ standIns: {} }),
              createCalls({ operations, transport: w.transport, log: folderLog(home), pause: 1 }),
            ),
          },
          default: "all",
        }),
    });
  return { home, clock, open };
}
const folderLog = (home: string) => ({
  read: (n: string) => readFile(join(home, "calls", n), "utf8").catch(() => undefined),
  async write(n: string, t: string) {
    const f = join(home, "calls", n);
    await mkdir(dirname(f), { recursive: true });
    await writeFile(f, t);
  },
});

const asked = { id: "e-1", item: "I-4", email: "ana@example.org" };
const DAY = 86_400_000;

describe("the lending automation", () => {
  it("lends a cheap item with no person, and tells everybody", async () => {
    const w = world(300, { "store.reserve": ["lost"], "store.item": ["down"] });
    const { open } = await hosted(w);
    const host = await open();
    await host.publish(built.bundles);
    const run = await deliver(host, automation, asked);
    expect(await run!.settle()).toBe("ended");
    expect((await run!.handle.finished).event).toBe("lent");
    expect(w.reserved).toEqual(["I-4"]);
    expect(w.mails.map((m) => m.to).sort()).toEqual([
      "ana@example.org",
      "ines@example.org",
      "tom@example.org",
    ]);
    // the same event delivered again starts nothing
    expect(await deliver(host, automation, asked)).toBeUndefined();
    await host.close();
  });

  it("asks the keeper about a valuable one, and lets the request lapse", async () => {
    const w = world(501);
    const { open, clock } = await hosted(w);
    const host = await open();
    await host.publish(built.bundles);
    const run = (await deliver(host, automation, asked))!;
    expect(await run.settle()).toBe("waiting");
    expect(run.openRequests()[0].request.message).toContain("501");
    clock.advance(2 * DAY + 1);
    await new Promise((r) => setTimeout(r, 100));
    expect(await run.settle()).toBe("ended");
    expect((await run.handle.finished).event).toBe("notLent");
    expect(w.mails.map((m) => m.text)).toEqual(["The store keeper did not answer in two days."]);
    await host.close();
  });

  it("comes back later while the store is down", async () => {
    const w = world(300, { "store.item": Array(4).fill("down") });
    const { open, clock } = await hosted(w);
    const host = await open();
    await host.publish(built.bundles);
    const run = (await deliver(host, automation, asked))!;
    await run.settle({ idle: 40 });
    expect(w.reserved).toEqual([]);
    clock.advance(10 * 60_000 + 1);
    await new Promise((r) => setTimeout(r, 100));
    expect(await run.settle()).toBe("ended");
    expect((await run.handle.finished).event).toBe("lent");
    await host.close();
  });

  it("goes on after its host stopped in the middle of a call, and reserves once", async () => {
    const w = world(300, { "store.reserve": ["stop"] });
    const { open, clock } = await hosted(w);
    let host = await open();
    await host.publish(built.bundles);
    const stopped = new Promise<void>((done) => w.onStop(done));
    const run = (await deliver(host, automation, asked))!;
    await stopped;
    await host.close();
    host = await open();
    const again = await host.open(run.id);
    await again.settle({ idle: 40 });
    clock.advance(10 * 60_000 + 1);
    await new Promise((r) => setTimeout(r, 100));
    expect(await again.settle()).toBe("ended");
    expect((await again.handle.finished).event).toBe("lent");
    expect(w.reserved).toEqual(["I-4"]);
    await host.close();
  });

  it("tells the keeper of what nobody foresaw", async () => {
    const w = world(300, { "mail.send": [{ refused: "bad_address" }] });
    const { open } = await hosted(w);
    const host = await open();
    await host.publish(built.bundles);
    const run = (await deliver(host, automation, asked))!;
    expect(await run.settle()).toBe("ended");
    expect((await run.handle.finished).event).toBe("wentWrong");
    expect(w.mails).toHaveLength(1);
    expect(w.mails[0].to).toBe("keeper@example.org");
    await host.close();
  });
});

describe("a model with calls", () => {
  const wrong = (change: (step: Record<string, never>) => void) => {
    const m = json("model.json");
    change(m.processes[0].steps.find((s: { id: string }) => s.id === "Reserve"));
    return expandCalls(m, operations).problems.join("\n");
  };
  // biome-ignore lint/suspicious/noExplicitAny: a model as written, spoilt
  type Any = any;
  it("says what is wrong with a call", () => {
    expect(wrong(() => {})).toBe("");
    expect(wrong((s: Any) => (s.call.operation = "store.lend"))).toContain("no operation");
    expect(wrong((s: Any) => delete s.call.input.item)).toContain("needs item");
    expect(wrong((s: Any) => (s.call.input.colour = '"red"'))).toContain("takes no colour");
    expect(wrong((s: Any) => (s.call.save.reservation = "result."))).toContain("call.save");
    expect(wrong((s: Any) => (s.call.save.reservation = "1"))).toContain("reservation");
    expect(wrong((s: Any) => s.outcomes.splice(1, 1))).toContain("not_available");
    expect(wrong((s: Any) => s.outcomes.splice(2, 1))).toContain("unavailable");
  });
});
