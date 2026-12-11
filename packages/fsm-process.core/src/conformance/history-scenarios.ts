// History scenarios: run repositories, restore at any stamp, and resume of a stopped run.
import { type RunStore, runFolder } from "../core/index.ts";
import type { HistoryEntry } from "../history/index.ts";
import { linearLibrary, readEntries, setup, user } from "./engine-scenarios.ts";
import type { Scenario } from "./index.ts";
import { check, json } from "./util.ts";

const DRAFT = "# Draft\n\nfour words of text\n";
const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/**
 * Note: Write writes note.md as "kept", then tries "lost" (the store refuses it, below) and goes on;
 * its trigger moves on once the note is "kept". Wait then waits for a form.
 */
function noteLibrary(): Record<string, string> {
  return {
    "Note/process.json": file({ name: "Note", version: 1, description: "A note." }),
    "Note/process.fsm.json": file({
      key: "Note",
      description: "Write a note, then wait.",
      outcome: "Done.",
      transitions: [
        ["", "*", "Write"],
        ["Write", "written", "Wait"],
        ["Write", "spoiled", ""],
        ["Wait", "done", ""],
        ["Wait", "spoiled", ""],
      ],
      states: [
        {
          key: "Write",
          description: "Write the note.",
          outcome: "Written.",
          outputs: { files: [{ path: "note.md", description: "The note." }] },
          events: { written: "Written.", spoiled: "The note is not as written." },
        },
        {
          key: "Wait",
          description: "Wait.",
          outcome: "Done.",
          events: { done: "Done.", spoiled: "The note is not as written." },
          outputs: { variables: [{ name: "decision", description: "The answer." }] },
          asks: { ok: { kind: "approval", message: "Done?" } },
        },
      ],
    }),
    "Note/handlers/main/note.ts": [
      `export async function Write(ctx: any) {`,
      `  await ctx.files.write("note.md", "kept");`,
      `  try {`,
      `    await ctx.files.write("note.md", "lost");`,
      `  } catch {`,
      `    // The store refused it: the note stays "kept".`,
      `  }`,
      `}`,
      `export function Wait(ctx: any) {`,
      `  ctx.form("ok");`,
      `}`,
      ``,
    ].join("\n"),
    "Note/triggers/note.ts": [
      `import { observe } from "@statewalker/fsm-process.core/triggers";`,
      `const note = (d: any) => d.get("file:/note.md");`,
      `export const Write = observe({ watch: ["file:/note.md"] }, (d) =>`,
      `  note(d) === "kept" ? "written" : note(d) === "lost" ? "spoiled" : undefined,`,
      `);`,
      `export const Wait = observe({ watch: ["file:/note.md", "form:ok"] }, (d) => {`,
      `  if (note(d) !== "kept") return "spoiled";`,
      `  const ok: any = d.get("form:ok");`,
      `  if (ok?.status === "answered") return { event: "done", assign: { decision: ok.answer.value.decision } };`,
      `  return undefined;`,
      `});`,
      ``,
    ].join("\n"),
  };
}

/** `target` with `overrides` in place of its members; the others stay bound to it. */
function overriding<T extends object>(target: T, overrides: Partial<T>): T {
  return new Proxy(target, {
    get(t, key) {
      if (key in overrides) return overrides[key as keyof T];
      const value = Reflect.get(t, key, t);
      return typeof value === "function" ? value.bind(t) : value;
    },
  });
}

/** A store that refuses every write of "lost" to an instance's note.md (a full disk, say). */
function refusingLost(store: RunStore): RunStore {
  const decoder = new TextDecoder();
  const files = overriding(store.files, {
    async write(path, content) {
      const parts: Uint8Array[] = [];
      for await (const part of content) parts.push(part);
      let text = "";
      for (const part of parts) text += decoder.decode(part, { stream: true });
      text += decoder.decode();
      if (path.endsWith("/note.md") && text === "lost") throw new Error(`refused: ${path}`);
      return store.files.write(path, parts);
    },
  });
  return overriding(store, { files });
}

async function stampsOf(history: { entries(run: string, i: string): AsyncIterable<HistoryEntry> }) {
  const out: HistoryEntry[] = [];
  for await (const e of history.entries("r1", "root")) out.push(e);
  return out;
}

export const historyScenarios: Scenario[] = [
  {
    name: "history: a run restored at any stamp is the run as it was then",
    replay: true,
    async run(host) {
      const { engine, history, hashes, runStore } = await setup(host, linearLibrary());
      const run = await engine.start({
        process: hashes.get("Linear") as string,
        actor: user,
        runId: "r1",
      });
      await run.finished;
      check(
        await runStore.files.exists(`${runFolder("r1")}/.git/HEAD`),
        "the run folder is a git repository",
      );
      const entries = await stampsOf(history);
      const expected: Array<[string, string[], string | undefined, string]> = [
        ["start", [], undefined, "running"],
        ["step 0", ["Linear", "Draft"], undefined, "running"],
        ["outputs", ["Linear", "Draft"], undefined, "running"],
        ["write", ["Linear", "Draft"], DRAFT, "running"],
        ["step 1", ["Linear", "Review"], DRAFT, "running"],
        ["step 2", [], DRAFT, "running"],
        ["end", [], DRAFT, "completed"],
      ];
      check(entries.length === expected.length, `entries: ${json(entries)}`);
      for (const [i, entry] of entries.entries()) {
        const [label, path, draft, status] = expected[i];
        const state = await history.restore("r1", entry.stamp);
        const root = state.instances[0];
        const actual = [root.machine.path, await state.read("root", "draft.md"), root.status];
        check(
          json(actual) === json([path, draft, status]) && state.stamp === entry.stamp,
          `restored at ${label}: ${json(actual)}, expected ${json([path, draft, status])}`,
        );
      }
    },
  },
  {
    name: "history: a stopped run resumes from its repository and ends as an unstopped run does",
    replay: true,
    async run(host) {
      const first = await setup(host, linearLibrary());
      const run = await first.engine.start({
        process: first.hashes.get("Linear") as string,
        actor: user,
        runId: "r1",
      });
      run.control.hold();
      // Draft's proposal is held, then committed; Review's proposal stays held: the engine stops.
      for (let i = 0; i < 200 && run.control.held.length === 0; i++) {
        await new Promise((r) => setTimeout(r, 0));
      }
      check(await run.control.step(), "drafted is committed");
      for (let i = 0; i < 200 && run.control.held.length === 0; i++) {
        await new Promise((r) => setTimeout(r, 0));
      }
      check(run.control.held.length === 1, "reviewed is held");

      const second = first.another();
      const resumed = await second.history.resume("r1");
      const end = await resumed.finished;
      check(end.status === "completed", `the resumed run completes: ${json(end)}`);
      const steps = (await readEntries(second.history, "r1"))
        .filter((e) => e.type === "step")
        .map((e) => [e.step, e.event, e.to]);
      check(
        json(steps) ===
          json([
            [0, "", ["Linear", "Draft"]],
            [1, "drafted", ["Linear", "Review"]],
            [2, "reviewed", []],
          ]),
        `the history goes on where it stopped: ${json(steps)}`,
      );
      const index = await second.history.runs({ status: "completed" });
      check(index.length === 1 && index[0].run === "r1", `the run index: ${json(index)}`);
    },
  },
  {
    // statewalker/statewalker-fsm#99: the resumed visit's handler writes the same draft again.
    name: "history: a visit resumed after its handler wrote its outputs passes the outputs check",
    replay: true,
    async run(host) {
      const first = await setup(host, linearLibrary());
      const run = await first.engine.start({
        process: first.hashes.get("Linear") as string,
        actor: user,
        runId: "r1",
      });
      run.control.hold();
      // Draft's handler wrote draft.md and its trigger proposed `drafted`, held: the engine stops.
      for (let i = 0; i < 200 && run.control.held.length === 0; i++) {
        await new Promise((r) => setTimeout(r, 0));
      }
      check(run.control.held.length === 1, "drafted is held");

      const second = first.another();
      const resumed = await second.history.resume("r1");
      const end = await resumed.finished;
      check(end.status === "completed", `the resumed run completes: ${json(end)}`);
      const steps = (await readEntries(second.history, "r1"))
        .filter((e) => e.type === "step")
        .map((e) => e.event);
      check(json(steps) === json(["", "drafted", "reviewed"]), `the steps: ${json(steps)}`);
    },
  },
  {
    // statewalker/statewalker-fsm#168: the file write fails while its entry's append succeeds.
    name: "history: a failed instance file write leaves the file as the live run saw it",
    replay: true,
    async run(host) {
      const first = await setup(host, noteLibrary(), { store: refusingLost });
      await first.engine.start({
        process: first.hashes.get("Note") as string,
        actor: user,
        runId: "r1",
      });
      const live = first.engine.data("r1");
      check(live, "the run is live");
      for (let i = 0; i < 400 && !live.list().length; i++)
        await new Promise((r) => setTimeout(r, 10));
      check(live.list().length === 1, "the run waits in Wait: the live run saw the note kept");
      await first.history.settled("r1");

      // Restored at any stamp, the note is never the content the live run was told failed.
      for (const entry of await stampsOf(first.history)) {
        const state = await first.history.restore("r1", entry.stamp);
        const note = await state.read("root", "note.md");
        check(
          note !== "lost",
          `restored at ${entry.stamp} (${entry.type}): the note is ${json(note)}`,
        );
      }
      const latest = await first.history.restore("r1");
      const note = await latest.read("root", "note.md");
      check(note === "kept", `the latest restore reads the note as ${json(note)}`);

      // Another engine, as after a restart: the run goes on with the note as it was.
      const second = first.another();
      const resumed = await second.history.resume("r1");
      const data = second.engine.data("r1");
      check(data, "the resumed run is live");
      for (let i = 0; i < 400 && !data.list().length; i++)
        await new Promise((r) => setTimeout(r, 10));
      check(data.list().length === 1, "the resumed run waits in Wait");
      const outcome = await data.answer(
        { instance: "root", state: "Wait", key: "ok" },
        { action: "accept", value: { decision: "approve" } },
        user,
      );
      check(outcome.accepted, `the answer is accepted: ${json(outcome)}`);
      const end = await resumed.finished;
      check(end.status === "completed", `the resumed run completes: ${json(end)}`);
      const steps = (await readEntries(second.history, "r1"))
        .filter((e) => e.type === "step")
        .map((e) => e.event);
      check(json(steps) === json(["", "written", "done"]), `the steps: ${json(steps)}`);
      const ended = await second.history.restore("r1");
      const last = await ended.read("root", "note.md");
      check(last === "kept", `the ended run's note is ${json(last)}`);
    },
  },
];
