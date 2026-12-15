// Run commits a process definition asks for (statewalker-fsm#381): a declared file with
// `commit: "on-write"` makes the next step of its instance a run commit whenever it changed, and a
// state with `commit: "on-exit"` makes the step that leaves it one. Without either, a run commits
// only at its start, its end and once the log timeout passed (checkpoint.test.ts).
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { type AgentStates, filesRunStore, runFolder } from "../../src/core/index.ts";
import { createHistory, type History } from "../../src/history/index.ts";
import { engineFor, library, user } from "../helpers.ts";

const decoder = new TextDecoder();
const encoder = new TextEncoder();

/**
 * `Work` writes out.txt and notes.txt with its visit number and loops until its third visit, then
 * `Rest` loops three times writing nothing and the run ends. `out` and `work` are the chart's
 * declarations of out.txt and of Work.
 */
function workLibrary(out: Record<string, unknown>, work: Record<string, unknown> = {}) {
  return library(
    [
      {
        key: "Work",
        events: { again: "Once more.", next: "Enough." },
        outputs: { files: [{ path: "out.txt", ...out }, { path: "notes.txt" }] },
        ...work,
      },
      { key: "Rest", events: { again: "Once more.", done: "Rested." } },
    ],
    [
      ["", "*", "Work"],
      ["Work", "again", "Work"],
      ["Work", "next", "Rest"],
      ["Rest", "again", "Rest"],
      ["Rest", "done", ""],
    ],
    {
      "handlers/main/p.ts": [
        `export async function Work(ctx: any) {`,
        `  await ctx.files.write("out.txt", "visit " + ctx.visit);`,
        `  await ctx.files.write("notes.txt", "visit " + ctx.visit);`,
        `}`,
        ``,
      ].join("\n"),
      "triggers/p.ts": [
        `import { observe } from "@statewalker/fsm-process.core/triggers";`,
        `export const Work = observe({ watch: ["file:/out.txt", "file:/notes.txt"] }, (d) => {`,
        `  if (d.get("file:/notes.txt") !== "visit " + d.get("state:visit")) return undefined;`,
        `  return (d.get("state:visit") as number) < 3 ? "again" : "next";`,
        `});`,
        `export const Rest = observe({ watch: [] }, (d) =>`,
        `  (d.get("state:visit") as number) < 3 ? "again" : "done",`,
        `);`,
        ``,
      ].join("\n"),
    },
  );
}

async function run(files: Record<string, string>, agents?: AgentStates) {
  const runStore = filesRunStore(new MemFilesApi());
  let history: History | undefined;
  const env = await engineFor(files, {
    runStore,
    ...(agents ? { agents } : {}),
    extensions: (store) => {
      // The default log timeout (60 s) never passes: the manual clock does not move.
      history = createHistory(store, { vcs: webrunVcs({ reflog: false }) });
      return [history.extension];
    },
  });
  const commits: { id: string; stamp: string }[] = [];
  env.engine.bus.on("run.committed", (c) => {
    commits.push({ id: c.commit, stamp: c.stamp });
  });
  const started = await env.engine.start({
    process: env.hash,
    actor: user,
    runId: "r1",
    ...(agents ? { agents: { default: "hand" } } : {}),
  });
  await started.finished;
  const h = history as History;
  const names = new Map<string, string>();
  for await (const e of h.entries("r1", "root")) {
    names.set(e.stamp, e.type === "step" ? `step ${e.step}: ${e.event}` : e.type);
  }
  const repo = await webrunVcs().open(runStore.files, runFolder("r1"));
  /** A file of the instance's data at each commit. */
  const versions = async (path: string) => {
    const out: (string | undefined)[] = [];
    for (const c of commits) {
      const bytes = await repo.read(c.id, `instances/root/data/${path}`);
      out.push(bytes ? decoder.decode(bytes) : undefined);
    }
    return out;
  };
  return { labels: commits.map((c) => names.get(c.stamp) ?? c.stamp), versions, history: h };
}

describe("run commits a definition asks for", () => {
  it("without commit declarations: only the start and the end", async () => {
    const { labels } = await run(workLibrary({}));
    expect(labels).toEqual(["start", "end"]);
  });

  it('commit: "on-write" on a declared file: each version gets its own commit', async () => {
    const { labels, versions } = await run(workLibrary({ commit: "on-write" }));
    // Each write is committed by the next step of its instance; Rest writes nothing.
    expect(labels).toEqual(["start", "step 1: again", "step 2: again", "step 3: next", "end"]);
    expect(await versions("out.txt")).toEqual([
      undefined,
      "visit 1",
      "visit 2",
      "visit 3",
      "visit 3",
    ]);
    // An unmarked file is committed along with it, as it is at that moment.
    expect(await versions("notes.txt")).toEqual([
      undefined,
      "visit 1",
      "visit 2",
      "visit 3",
      "visit 3",
    ]);
  });

  it('commit: "on-write": an unchanged rewrite asks for no commit', async () => {
    const files = workLibrary({ commit: "on-write" });
    // Work writes the same text on every visit.
    files["P/handlers/main/p.ts"] = files["P/handlers/main/p.ts"].replace(
      `"out.txt", "visit " + ctx.visit`,
      `"out.txt", "same"`,
    );
    // Its first visit must change it (a declared output): only that write is committed.
    const { labels } = await run(files);
    expect(labels).toEqual(["start", "step 1: again", "end"]);
  });

  it('commit: "on-exit" on a state: one commit per exit', async () => {
    const { labels, versions } = await run(workLibrary({}, { commit: "on-exit" }));
    // Work exits three times (twice into itself, once into Rest); Rest's steps do not commit.
    expect(labels).toEqual(["start", "step 1: again", "step 2: again", "step 3: next", "end"]);
    expect(await versions("out.txt")).toEqual([
      undefined,
      "visit 1",
      "visit 2",
      "visit 3",
      "visit 3",
    ]);
  });

  it("both on the same step: one commit", async () => {
    const { labels } = await run(workLibrary({ commit: "on-write" }, { commit: "on-exit" }));
    expect(labels).toEqual(["start", "step 1: again", "step 2: again", "step 3: next", "end"]);
  });

  it("an end asked to commit: only the history event carries the request, not the run's result", async () => {
    const files = library(
      [{ key: "Work", events: { done: "Done." }, commit: "on-exit" }],
      [
        ["", "*", "Work"],
        ["Work", "done", ""],
      ],
      {
        "triggers/p.ts": [
          `import { observe } from "@statewalker/fsm-process.core/triggers";`,
          `export const Work = observe({ watch: [] }, () => undefined);`,
          ``,
        ].join("\n"),
      },
    );
    const env = await engineFor(files, {
      extensions: (store) => [
        createHistory(store, { vcs: webrunVcs({ reflog: false }) }).extension,
      ],
    });
    const ends: unknown[] = [];
    env.engine.bus.on("instance.ended", (e) => {
      ends.push(e.commit);
    });
    const started = await env.engine.start({ process: env.hash, actor: user, runId: "r1" });
    const terminated = await started.terminate({ actor: user });
    expect(terminated).toEqual({ status: "terminated", event: "terminate" });
    expect(await started.finished).toEqual({ status: "terminated", event: "terminate" });
    // The history's event still carries it: Work was left as the run ended.
    expect(ends).toEqual([true]);
  });

  it("the step entry does not carry the request", async () => {
    const { history } = await run(workLibrary({ commit: "on-write" }));
    for await (const e of history.entries("r1", "root")) expect(e).not.toHaveProperty("commit");
  });
});

/** Draft is an agent state; its agent writes draft.md straight into the store, not through ctx. */
function draftLibrary(draft: Record<string, unknown>) {
  return library(
    [
      {
        key: "Draft",
        outputs: { files: [{ path: "draft.md", ...draft }] },
        events: { drafted: "The draft is written." },
      },
      { key: "Rest", events: { again: "Once more.", done: "Rested." } },
    ],
    [
      ["", "*", "Draft"],
      ["Draft", "drafted", "Rest"],
      ["Rest", "again", "Rest"],
      ["Rest", "done", ""],
    ],
    {
      "prompts/Draft.md": "Write draft.md.\n",
      "triggers/p.ts": [
        `import { observe } from "@statewalker/fsm-process.core/triggers";`,
        `export const Draft = observe({ watch: ["file:/draft.md"] }, (d) =>`,
        `  d.get("file:/draft.md") ? "drafted" : undefined,`,
        `);`,
        `export const Rest = observe({ watch: [] }, (d) =>`,
        `  (d.get("state:visit") as number) < 3 ? "again" : "done",`,
        `);`,
        ``,
      ].join("\n"),
    },
  );
}

/** An agent that edits its files on disk, as the CLI adapter's agent does: no ctx.files call. */
const onDisk: AgentStates = {
  async run(visit) {
    await visit.store.write(`${visit.folder}/draft.md`, [encoder.encode("# Draft\n")]);
  },
};

describe("an agent state's outputs edited on disk", () => {
  it("are logged as write entries", async () => {
    const { history } = await run(draftLibrary({}), onDisk);
    const writes = [];
    for await (const e of history.entries("r1", "root")) if (e.type === "write") writes.push(e);
    expect(writes).toMatchObject([{ type: "write", path: "draft.md", content: "# Draft\n" }]);
  });

  it('with commit: "on-write", are in the commit of the step that leaves the state', async () => {
    const { labels, versions } = await run(draftLibrary({ commit: "on-write" }), onDisk);
    expect(labels).toEqual(["start", "step 1: drafted", "end"]);
    expect(await versions("draft.md")).toEqual([undefined, "# Draft\n", "# Draft\n"]);
  });
});
