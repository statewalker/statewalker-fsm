// The hot set (statewalker-root#664): a child resting on a person or its data leaves memory (its
// instance object is dropped, its checkpoint kept), and loads again when something reaches it.
// An ended child keeps only its snapshot. The root stays.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { setup, user } from "../../src/conformance/index.ts";
import { filesRunStore } from "../../src/core/index.ts";
import { nodeBundler } from "../../src/node/index.ts";

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/**
 * `Parent` spawns `count` `Asker`s and joins them once each ended; an `Asker` asks for an approval
 * and ends with the answer's decision, or with `poked` when its `poke.txt` exists (`notify`).
 */
function library(
  count: number,
  askHandler = `export function Ask(ctx: any) {\n  ctx.form("ok");\n}\n`,
) {
  return {
    "Parent/process.json": json({ name: "Parent", version: 1, description: "Spawn askers." }),
    "Parent/process.fsm.json": json({
      key: "Parent",
      description: "Spawn askers, join them.",
      outcome: "Every asker ended.",
      transitions: [
        ["", "*", "Spread"],
        ["Spread", "joined", ""],
      ],
      states: [
        {
          key: "Spread",
          description: "Spawn the askers.",
          outcome: "Joined.",
          spawns: ["Asker"],
          outputs: { variables: [{ name: "spread", required: false }] },
          events: { joined: "Every asker ended." },
        },
      ],
    }),
    "Parent/handlers/main/spread.ts": `export function Spread(ctx: any) {\n  for (let i = 0; i < ${count}; i++) ctx.spawn("a" + i, { process: "Asker", item: i });\n}\n`,
    "Parent/triggers/spread.ts": [
      `import { observe } from "@statewalker/fsm-process.core/triggers";`,
      `export const Spread = observe({ watch: ["child:*"] }, (d) => {`,
      `  const kids = d.list("child:");`,
      `  const ended = kids.every((c) => (d.get("child:" + c.name) as any)?.status !== "running" && (d.get("child:" + c.name) as any)?.status !== "waiting");`,
      `  return kids.length === ${count} && ended ? "joined" : undefined;`,
      `});`,
      ``,
    ].join("\n"),
    "Asker/process.json": json({ name: "Asker", version: 1, description: "Ask." }),
    "Asker/process.fsm.json": json({
      key: "Asker",
      description: "Ask for an approval.",
      outcome: "Decided.",
      transitions: [
        ["", "*", "Ask"],
        ["Ask", "approve", ""],
        ["Ask", "reject", ""],
        ["Ask", "poked", ""],
      ],
      states: [
        {
          key: "Ask",
          description: "Ask.",
          outcome: "Decided.",
          outputs: { variables: [{ name: "decision", required: false }] },
          events: { approve: "Yes.", reject: "No.", poked: "Poked." },
          asks: { ok: { kind: "approval", message: "Approve?" } },
        },
      ],
    }),
    "Asker/handlers/main/ask.ts": askHandler,
    "Asker/triggers/ask.ts": [
      `import { observe } from "@statewalker/fsm-process.core/triggers";`,
      `export const Ask = observe({ watch: ["form:ok", "file:/poke.txt"] }, (d) => {`,
      `  if (d.get("file:/poke.txt") !== undefined) return "poked";`,
      `  const r: any = d.get("form:ok");`,
      `  return r?.status === "answered" ? { event: r.answer.value.decision, assign: { decision: r.answer.value.decision } } : undefined;`,
      `});`,
      ``,
    ].join("\n"),
  };
}

const host = { bundler: nodeBundler(), runStore: () => filesRunStore(new MemFilesApi()) };

async function started(count = 3, options: { hotSet?: boolean; askHandler?: string } = {}) {
  const { askHandler, ...rest } = options;
  const s = await setup(host, library(count, askHandler), rest);
  const handle = await s.engine.start({
    process: s.hashes.get("Parent") as string,
    actor: user,
    runId: "r1",
  });
  await s.history.settled("r1");
  return { ...s, handle };
}

/** An instance as the run's history holds it (the run may have ended and left the engine). */
const ended = async (s: Awaited<ReturnType<typeof started>>, instance: string) =>
  (await s.history.restore("r1")).instances.find((i) => i.instance === instance);

const open = (s: Awaited<ReturnType<typeof started>>) =>
  (s.engine.data("r1")?.list() ?? []).filter(
    ({ record }) => record.type === "request" && record.request.status === "open",
  );

describe("hot set", () => {
  it("holds only the root while its children wait for a person", async () => {
    const s = await started(3);
    expect(s.engine.held("r1")).toEqual(["root"]);
    // Out of memory, still listed: their snapshots and open requests.
    expect(s.handle.snapshot().map((i) => i.instance)).toEqual([
      "root",
      "root.1",
      "root.2",
      "root.3",
    ]);
    expect(s.engine.instance("r1", "root.2")?.machine.path).toEqual(["Asker", "Ask"]);
    expect(open(s).map((i) => i.instance)).toEqual(["root.1", "root.2", "root.3"]);
    expect(s.engine.rests("r1")).toBe(true);
  });

  it("never parks a child whose handler still works, though its form is open", async () => {
    // The form opens, then the handler works on (merge gate pass 1 of statewalker-fsm#167): the
    // child must not leave memory until its handler finished, or its end is lost.
    const s = await started(2, {
      askHandler: [
        `export async function Ask(ctx: any) {`,
        `  ctx.form("ok");`,
        `  await new Promise((r) => setTimeout(r, 5));`,
        `  await ctx.files.write("poke.txt", "x");`,
        `}`,
        ``,
      ].join("\n"),
    });
    expect((await s.handle.finished).event).toBe("joined");
    await s.history.settled("r1");
    const state = await s.history.restore("r1");
    expect(state.instances.map((i) => [i.instance, i.status])).toEqual([
      ["root", "completed"],
      ["root.1", "completed"],
      ["root.2", "completed"],
    ]);
  });

  it("keeps every instance with the hot set off", async () => {
    const s = await started(3, { hotSet: false });
    expect(s.engine.held("r1")).toEqual(["root", "root.1", "root.2", "root.3"]);
  });

  it("loads a waiting child on an answer, which then ends; ended children stay out", async () => {
    const s = await started(2);
    const data = s.engine.data("r1");
    const [first] = open(s);
    expect(
      data?.check(
        { instance: first.instance, state: "Ask", key: "ok" },
        {
          action: "accept",
          value: { decision: "approve" },
        },
      ),
    ).toBeUndefined();
    const outcome = await data?.answer(
      { instance: first.instance, state: "Ask", key: "ok" },
      { action: "accept", value: { decision: "approve" } },
      user,
    );
    expect(outcome?.accepted).toBe(true);
    await s.history.settled("r1");
    expect(s.engine.instance("r1", first.instance)).toMatchObject({
      status: "completed",
      machine: { event: "approve" },
      variables: { decision: "approve" },
    });
    expect(s.engine.held("r1")).toEqual(["root"]);
    // A second answer to the ended child's request is refused, the child is not loaded again.
    const again = await data?.answer(
      { instance: first.instance, state: "Ask", key: "ok" },
      { action: "accept", value: { decision: "reject" } },
      user,
    );
    expect(again?.accepted).toBe(false);
  });

  it("loads a waiting child on a notify of its own data", async () => {
    const s = await started(1);
    await s.runStore.files.write("/runs/r1/instances/root.1/data/poke.txt", [
      new TextEncoder().encode("now"),
    ]);
    await s.handle.notify(["file:/poke.txt"], { instance: "root.1" });
    await s.history.settled("r1");
    expect(await ended(s, "root.1")).toMatchObject({
      status: "completed",
      machine: { event: "poked" },
    });
  });

  it("loads a waiting child for a debugger's forced event", async () => {
    const s = await started(1);
    expect(s.engine.held("r1")).toEqual(["root"]);
    await s.handle.control.force("reject", { actor: user, instance: "root.1" });
    await s.history.settled("r1");
    expect(await ended(s, "root.1")).toMatchObject({
      status: "completed",
      machine: { event: "reject" },
    });
  });

  it("cancels parked children with their run", async () => {
    const s = await started(2);
    const end = await s.handle.cancel({ actor: user });
    expect(end.status).toBe("cancelled");
    await s.history.settled("r1");
    const kids = s.handle.snapshot().filter((i) => i.instance !== "root");
    expect(kids.map((k) => k.status)).toEqual(["cancelled", "cancelled"]);
  });

  it("a released run leaves nothing of its hot set behind, and resumes", async () => {
    const s = await started(2);
    expect(s.engine.release("r1")).toBe(true);
    expect(s.engine.held("r1")).toEqual([]);
    expect(s.engine.instance("r1", "root")).toBeUndefined();
    expect(s.engine.rests("r1")).toBe(true);
    const resumed = await s.history.resume("r1");
    await s.history.settled("r1");
    expect(s.engine.held("r1")).toEqual(["root"]);
    expect(resumed.snapshot()).toHaveLength(3);
  });

  it("a reloaded run's waiting children leave memory, and an answer still reaches them", async () => {
    const s = await started(2);
    const other = s.another();
    const resumed = await other.history.resume("r1");
    await other.history.settled("r1");
    expect(other.engine.held("r1")).toEqual(["root"]);
    for (const { instance } of open({ ...s, engine: other.engine } as never)) {
      await other.engine
        .data("r1")
        ?.answer(
          { instance, state: "Ask", key: "ok" },
          { action: "accept", value: { decision: "approve" } },
          user,
        );
    }
    expect((await resumed.finished).event).toBe("joined");
  });
});
