// Awaiting a whole run tree (statewalker/statewalker-fsm#132, statewalker-root#692):
// `history.settled(run)` resolves once every instance has ended or waits, and the history wrote
// the run's last checkpoint (or, once every instance ended, its last commit).
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { filesRunStore, type RunStore, runFolder } from "../../src/core/index.ts";
import { createHistory, type History } from "../../src/history/index.ts";
import { engineFor, user } from "../helpers.ts";

const decoder = new TextDecoder();
const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const state = (key: string, extra: Record<string, unknown> = {}) => ({
  key,
  description: `${key}.`,
  outcome: "Done.",
  ...extra,
});

/**
 * `Early` spawns a `Late` child and ends at once; `Late` loops `n` times, each visit after a
 * macrotask, then ends. `Asker` asks for an approval.
 */
function treeLibrary() {
  return {
    "Early/process.json": json({ name: "Early", version: 1, description: "End early." }),
    "Early/process.fsm.json": json({
      key: "Early",
      description: "Spawn a child, end.",
      outcome: "Done.",
      transitions: [
        ["", "*", "Go"],
        ["Go", "done", ""],
      ],
      states: [
        state("Go", {
          spawns: ["Late"],
          events: { done: "Spawned." },
          // Not checked (required: false): no outputs baseline enters the history.
          outputs: { variables: [{ name: "spawned", required: false }] },
        }),
      ],
    }),
    "Early/handlers/main/go.ts": [
      `export async function Go(ctx: any) {`,
      `  ctx.spawn("late", { process: "Late", parameters: { n: 4 } });`,
      `}`,
      ``,
    ].join("\n"),
    // Once the child exists: an exit before then cancels its spawn.
    "Early/triggers/go.ts": `export const Go = { watch: ["child:*"], observe: (d: any) => (d.list("child:").length ? "done" : undefined) };\n`,
    "Late/process.json": json({ name: "Late", version: 1, description: "Run late." }),
    "Late/process.fsm.json": json({
      key: "Late",
      description: "Loop slowly.",
      outcome: "Done.",
      transitions: [
        ["", "*", "Work"],
        ["Work", "again", "Work"],
        ["Work", "stop", ""],
      ],
      states: [
        state("Work", {
          events: { again: "Again.", stop: "Stop." },
          outputs: { files: [{ path: "n.txt", required: false }] },
        }),
      ],
    }),
    "Late/handlers/main/work.ts": [
      `export async function Work(ctx: any) {`,
      `  await new Promise((r) => setTimeout(r, 2));`,
      `  await ctx.files.write("n.txt", String(ctx.visit));`,
      `}`,
      ``,
    ].join("\n"),
    "Late/triggers/work.ts": [
      `import { observe } from "@statewalker/fsm-process.core/triggers";`,
      `export const Work = observe({ watch: ["var:n"] }, (d) =>`,
      `  (d.get("state:visit") as number) < (d.get("var:n") as number) ? "again" : "stop",`,
      `);`,
      ``,
    ].join("\n"),
    "Asker/process.json": json({ name: "Asker", version: 1, description: "Ask." }),
    "Asker/process.fsm.json": json({
      key: "Asker",
      description: "Ask once.",
      outcome: "Done.",
      transitions: [
        ["", "*", "Ask"],
        ["Ask", "done", ""],
      ],
      states: [
        state("Ask", {
          events: { done: "Answered." },
          outputs: { variables: [{ name: "before", required: false }] },
          asks: { ok: { kind: "approval", message: "Approve?" } },
        }),
      ],
    }),
    "Asker/handlers/main/ask.ts": [
      `export async function Ask(ctx: any) {`,
      `  await new Promise((r) => setTimeout(r, 2));`,
      `  ctx.variables.before = true;`,
      `  ctx.form("ok");`,
      `}`,
      ``,
    ].join("\n"),
    "Asker/triggers/ask.ts": [
      `import { observe } from "@statewalker/fsm-process.core/triggers";`,
      `export const Ask = observe({ watch: ["form:ok"] }, (d) =>`,
      `  (d.get("form:ok") as any)?.status === "answered" ? "done" : undefined,`,
      `);`,
      ``,
    ].join("\n"),
  };
}

async function setup() {
  const runStore: RunStore = filesRunStore(new MemFilesApi());
  let history: History | undefined;
  const env = await engineFor(treeLibrary(), {
    runStore,
    extensions: (store) => {
      history = createHistory(store, { vcs: webrunVcs({ reflog: false }) });
      return [history.extension];
    },
  });
  const hashOf = (name: string) =>
    [...env.bundles.values()].find((b) => b.manifest.name === name)?.manifest.hash as string;
  return { ...env, history: history as History, hashOf };
}

/** Every entry of a run, newest last. */
async function allEntries(history: History, instances: string[]) {
  const out: Array<{ stamp: string; type: string }> = [];
  for (const instance of instances) {
    for await (const e of history.entries("r1", instance)) out.push(e);
  }
  return out.sort((a, b) => (a.stamp < b.stamp ? -1 : 1));
}

describe("history.settled", () => {
  it("waits for children that outlive the root, and for the commit of their end", async () => {
    const { engine, history, hashOf, runStore } = await setup();
    const run = await engine.start({ process: hashOf("Early"), actor: user, runId: "r1" });
    await run.finished;
    await history.settled("r1");
    expect(engine.handle("r1")).toBeUndefined();
    const entries = await allEntries(history, ["root", "root.1"]);
    expect(entries.filter((e) => e.type === "end")).toHaveLength(2);
    const repo = await webrunVcs().open(runStore.files, runFolder("r1"));
    let head = "";
    for await (const c of repo.log()) {
      head = c.message.split(" ")[0];
      break;
    }
    expect(head).toBe(entries[entries.length - 1].stamp);
  });

  it("commits a write that lands once the root ended: no later run commit would take it (statewalker-fsm#272)", async () => {
    const { engine, history, hashOf, runStore } = await setup();
    // `Late` alone: no child ends after the root's end to commit what lands after it.
    const run = await engine.start({ process: hashOf("Late"), actor: user, runId: "r1" });
    await run.finished;
    // A handler's write in flight when its visit was cancelled lands after the run's end.
    await engine.bus.emit("data.written", {
      run: "r1",
      instance: "root",
      path: "late.txt",
      content: "late",
    });
    await history.settled("r1");
    const entries = await allEntries(history, ["root"]);
    const repo = await webrunVcs().open(runStore.files, runFolder("r1"));
    const heads: string[] = [];
    for await (const c of repo.log()) heads.push(c.message.split(" ")[0]);
    expect(entries[entries.length - 1].type).toBe("write");
    expect(heads[0]).toBe(entries[entries.length - 1].stamp);
  });

  it("commits a write that lands once the history dropped the run's recording (statewalker-fsm#291)", async () => {
    const { engine, history, hashOf, runStore } = await setup();
    const run = await engine.start({ process: hashOf("Late"), actor: user, runId: "r1" });
    await run.finished;
    await history.settled("r1");
    // The recording is dropped a turn after the last end: the write lands later still.
    await new Promise((resolve) => setTimeout(resolve, 10));
    await engine.bus.emit("data.written", {
      run: "r1",
      instance: "root",
      path: "late.txt",
      content: "late",
    });
    await history.settled("r1");
    const entries = await allEntries(history, ["root"]);
    const last = entries[entries.length - 1];
    const repo = await webrunVcs().open(runStore.files, runFolder("r1"));
    const heads: string[] = [];
    for await (const c of repo.log()) heads.push(c.message.split(" ")[0]);
    expect(last.type).toBe("write");
    // Stamped after the run's last entry, and committed: the head covers it.
    expect(last.stamp > entries[entries.length - 2].stamp).toBe(true);
    expect(heads[0]).toBe(last.stamp);
    // The run stays ended.
    expect((await history.record("r1"))?.status).toBe("completed");
    // Its ended instances' summary knows the write came after the end: a page from the end reads it.
    const end = entries[entries.length - 2];
    expect(end.type).toBe("end");
    const fresh = createHistory(runStore, { vcs: webrunVcs({ reflog: false }) });
    await fresh.restore("r1");
    const page = await fresh.page("r1", { since: end.stamp });
    expect(page.entries.map((e) => `${e.type}@${e.stamp}`)).toEqual([`write@${last.stamp}`]);
  });

  it("resolves while the run waits for an answer, its last checkpoint written", async () => {
    const { engine, history, hashOf, runStore } = await setup();
    await engine.start({ process: hashOf("Asker"), actor: user, runId: "r1" });
    await history.settled("r1");
    const open = (engine.data("r1")?.list() ?? []).filter(
      (i) => i.record.type === "request" && i.record.request.status === "open",
    );
    expect(open).toHaveLength(1);
    // The checkpoint of its last leaf entry is written (the root's snapshot; run.json only when
    // it changes beyond its stamp, #265); the request after it is in the log.
    const steps = (await allEntries(history, ["root"])).filter((e) => e.type === "step");
    let text = "";
    for await (const b of runStore.files.read(`${runFolder("r1")}/instances/root/snapshot.json`)) {
      text += decoder.decode(b);
    }
    expect(JSON.parse(text).stamp).toBe(steps[steps.length - 1].stamp);
  });

  it("resolves for a paused run whose next proposal is held", async () => {
    const { engine, history, hashOf } = await setup();
    const run = await engine.start({
      process: hashOf("Early"),
      actor: user,
      runId: "r1",
      paused: true,
    });
    await history.settled("r1");
    expect(run.control.held.length).toBeGreaterThan(0);
  });

  it("resolves at once for a run this engine does not advance", async () => {
    const { history } = await setup();
    await history.settled("nope");
  });
});
