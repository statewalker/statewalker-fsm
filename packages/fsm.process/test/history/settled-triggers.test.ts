// history.settled with declared triggers (statewalker-root#693): it waits for a trigger's
// proposal to commit, even on a slow store, and resolves while a cancelled child waits in its
// compensation state (merge-gate pass 2 of statewalker/statewalker-fsm#137).
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { filesRunStore } from "../../src/core/index.ts";
import { createHistory, type History } from "../../src/history/index.ts";
import { engineFor, library, until, user } from "../helpers.ts";

describe("history.settled with declared triggers", () => {
  function slowFiles() {
    const mem = new MemFilesApi();
    return new Proxy(mem, {
      get(t: any, k) {
        const v = t[k];
        if (k === "read") {
          return async function* (path: string, ...rest: unknown[]) {
            if (String(path).includes("/data/")) await new Promise((r) => setTimeout(r, 20));
            yield* v.call(t, path, ...rest);
          };
        }
        return typeof v === "function" ? v.bind(t) : v;
      },
    });
  }

  it("does not resolve while a trigger's proposal is committing", async () => {
    const runStore = filesRunStore(slowFiles() as any);
    let history: History | undefined;
    const env = await engineFor(
      library(
        [{ key: "Work", events: { done: "Done." }, outputs: { files: [{ path: "n.txt" }] } }],
        [
          ["", "*", "Work"],
          ["Work", "done", ""],
        ],
        {
          "handlers/main/work.ts":
            "export async function Work(ctx: any) { await ctx.files.write('n.txt', 'x'); }\n",
          "triggers/work.ts": "export const Work = { watch: [], observe: () => 'done' };\n",
        },
      ),
      {
        runStore,
        extensions: (s) => {
          history = createHistory(s, { vcs: webrunVcs({ reflog: false }) });
          return [history.extension];
        },
      },
    );
    const run = await env.engine.start({ process: env.hash, actor: user, runId: "r1" });
    await history!.settled("r1");
    const snap = env.engine.snapshot("r1");
    await run.finished;
    expect(snap).toBeUndefined();
  });

  const json = (v: unknown) => JSON.stringify(v, null, 2) + "\n";
  const st = (key: string, extra: Record<string, unknown> = {}) => ({
    key,
    description: key + ".",
    outcome: "Done.",
    ...extra,
  });

  async function withHistory(files: Record<string, string>, name?: string) {
    let history: History | undefined;
    const env = await engineFor(files, {
      runStore: filesRunStore(new MemFilesApi()),
      extensions: (s) => {
        history = createHistory(s, { vcs: webrunVcs({ reflog: false }) });
        return [history.extension];
      },
    });
    const hash = name
      ? [...env.bundles.values()].find((b) => b.manifest.name === name)!.manifest.hash
      : env.hash;
    return { ...env, hash, history: history! };
  }
  const race = (p: Promise<unknown>, ms = 1500) =>
    Promise.race([p.then(() => "settled"), new Promise((r) => setTimeout(() => r("HUNG"), ms))]);

  it("A: handled cancel at the root, compensation leaf waits for data", async () => {
    const { engine, hash, history } = await withHistory(
      library(
        [st("Work", { events: { done: "D." } }), st("Undo", { events: { undone: "U." } })],
        [
          ["", "*", "Work"],
          ["Work", "done", ""],
          ["*", "cancel", "Undo"],
          ["Undo", "undone", ""],
        ],
        {
          "triggers/t.ts":
            "export const Work = { watch: [], observe: () => undefined };\nexport const Undo = { watch: [], observe: () => undefined };\n",
        },
      ),
    );
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    expect(await race(history.settled("r1"))).toBe("settled");
    void run.cancel({ actor: user }).catch(() => {});
    const r = await race(history.settled("r1"));
    expect(r).toBe("settled");
  });

  it("resolves when the end of a job nobody watches cannot be stored", async () => {
    // The end counts as work until it is dealt with, and nothing of the run is said afterwards.
    const mem = new MemFilesApi();
    let reached = () => {};
    const writing = new Promise<void>((resolve) => {
      reached = resolve;
    });
    const refusing = new Proxy(mem, {
      get(t: any, k) {
        const v = t[k];
        if (typeof v !== "function") return v;
        if (k !== "write") return v.bind(t);
        return async (path: string, content: Uint8Array[], ...rest: unknown[]) => {
          const text = path.includes("/jobs/")
            ? content.map((c) => new TextDecoder().decode(c)).join("")
            : "{}";
          if (JSON.parse(text).status === "done") {
            reached();
            await new Promise((resolve) => setTimeout(resolve, 100));
            throw new Error("the store refuses");
          }
          return v.call(t, path, content, ...rest);
        };
      },
    });
    let history: History | undefined;
    const { engine, hash } = await engineFor(
      library(
        [
          st("Work", {
            events: { done: "D." },
            outputs: { files: [{ path: "n.txt", required: false }] },
          }),
        ],
        [
          ["", "*", "Work"],
          ["Work", "done", ""],
        ],
        {
          "handlers/main/work.ts":
            "export function Work(ctx: any) { ctx.job('j', { kind: 'call', input: {} }); }\n",
          "triggers/t.ts": "export const Work = { watch: [], observe: () => undefined };\n",
        },
      ),
      {
        runStore: filesRunStore(refusing as any),
        jobs: { call: { run: async () => ({ ok: true }) } },
        extensions: (s) => {
          history = createHistory(s, { vcs: webrunVcs({ reflog: false }) });
          return [history.extension];
        },
      },
    );
    await engine.start({ process: hash, actor: user, runId: "r1" });
    await writing;
    expect(await race(history!.settled("r1"))).toBe("settled");
  });

  it("B: parent does not handle cancel; child handles it into a waiting leaf", async () => {
    const files = {
      "Par/process.json": json({ name: "Par", version: 1, description: "P." }),
      "Par/process.fsm.json": json({
        key: "Par",
        description: "P.",
        outcome: "D.",
        transitions: [
          ["", "*", "Go"],
          ["Go", "done", ""],
        ],
        states: [
          st("Go", {
            spawns: ["Kid"],
            events: { done: "D." },
            outputs: { variables: [{ name: "x", required: false }] },
          }),
        ],
      }),
      "Par/handlers/main/go.ts":
        "export async function Go(ctx: any) { ctx.spawn('kid', { process: 'Kid' }); }\n",
      "Par/triggers/go.ts": "export const Go = { watch: [], observe: () => undefined };\n",
      "Kid/process.json": json({ name: "Kid", version: 1, description: "K." }),
      "Kid/process.fsm.json": json({
        key: "Kid",
        description: "K.",
        outcome: "D.",
        transitions: [
          ["", "*", "Wait"],
          ["Wait", "done", ""],
          ["*", "cancel", "Undo"],
          ["Undo", "undone", ""],
        ],
        states: [st("Wait", { events: { done: "D." } }), st("Undo", { events: { undone: "U." } })],
      }),
      "Kid/triggers/t.ts":
        "export const Wait = { watch: [], observe: () => undefined };\nexport const Undo = { watch: [], observe: () => undefined };\n",
    };
    const { engine, hash, history } = await withHistory(files, "Par");
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    await until(() => (engine.snapshot("r1") ?? []).length === 2);
    expect(await race(history.settled("r1"))).toBe("settled");
    void run.cancel({ actor: user }).catch(() => {});
    await until(() => JSON.stringify(engine.snapshot("r1")).includes("Undo"));
    const r = await race(history.settled("r1"));
    expect(r).toBe("settled");
  });
});
