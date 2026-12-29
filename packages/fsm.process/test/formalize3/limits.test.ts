// A form's limit runs from the first asking of the same question: the compiled library, played on the real engine.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { loadModel } from "../../docs/from-description-to-run/formalize3/compiler/compile.ts";
import * as E from "../../docs/from-description-to-run/formalize3/compiler/explore-entry.ts";
import { findingsOf } from "../../docs/from-description-to-run/formalize3/compiler/findings.ts";
import { withoutLimits } from "../../docs/from-description-to-run/formalize3/compiler/weave.ts";
import { compiled, dropCache } from "./helpers.ts";

const dir = mkdtempSync(join(tmpdir(), "limits-"));
afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
  dropCache();
});

const DAY = 86_400_000;
// biome-ignore lint/suspicious/noExplicitAny: a model as written, and the engine's records
type Any = any;

/** A clerk names a price above zero within three days, and a buyer takes it or asks for another. */
const model = (): Any => ({
  title: "Price",
  roles: [
    { id: "clerk", kind: "person", description: "Names the price.", starts: true, src: "x" },
    { id: "buyer", kind: "person", description: "Takes it or not.", src: "x" },
  ],
  processes: [
    {
      name: "Price",
      description: "Agree on a price.",
      outcome: "A price is agreed, or none was named.",
      goal: "The sale can go on.",
      acceptance: [{ says: "The buyer took the price.", by: "Take", src: "x" }],
      src: "x",
      parameters: [],
      cells: [
        {
          name: "price",
          kind: "var",
          schema: { type: "number" },
          description: "The price.",
          example: 5,
        },
      ],
      steps: [
        {
          id: "Name",
          kind: "form",
          role: "clerk",
          description: "Name a price.",
          outcome: "price is above zero.",
          goal: "The buyer can decide.",
          acceptance: [{ says: "The price is above zero.", by: "Name" }],
          src: "x",
          form: {
            kind: "questions",
            message: "Which price?",
            fields: [{ name: "price", type: "number", description: "The price.", example: 5 }],
          },
          answers: [
            {
              event: "named",
              description: "A price is named.",
              when: "answer.price > 0.0",
              message: "Name a price above zero.",
              set: { price: "answer.price" },
            },
            { event: "later", description: "Not yet.", declined: true },
          ],
          deadline: { after: "3d", event: "tooLate", description: "No price in three days." },
          next: { named: "Take", later: "Name", tooLate: "none" },
        },
        {
          id: "Take",
          kind: "form",
          role: "buyer",
          description: "Take the price or ask for another.",
          outcome: "The buyer took the price or did not.",
          goal: "The sale can go on.",
          acceptance: [{ says: "The buyer decided.", by: "Take" }],
          src: "x",
          reads: ["price"],
          form: {
            kind: "questions",
            message: "Take ${vars.price}?",
            fields: [{ name: "take", type: "boolean", description: "Take it.", example: true }],
          },
          answers: [
            { event: "agreed", description: "Taken.", when: { take: true } },
            { event: "another", description: "Another one.", when: { take: false } },
            { event: "gone", description: "The buyer leaves.", declined: true },
          ],
          next: { agreed: "agreed", another: "Name", gone: "none" },
        },
      ],
      ends: [
        { event: "agreed", description: "The price is agreed.", success: true, src: "x" },
        { event: "none", description: "There is no price.", success: false, src: "x" },
      ],
    },
  ],
});

/** Plays the library: each day one answer to the open form, or none. What was asked each day, and when it ended. */
async function play(m: Any, answers: Any[]) {
  const file = join(dir, "model.json");
  writeFileSync(file, JSON.stringify(m));
  const loaded = loadModel(file);
  expect(loaded.problems).toEqual([]);
  const { files } = await compiled(loaded.model!);
  const library = Object.fromEntries(
    Object.entries(files).flatMap(([k, v]) =>
      k.startsWith("processes/") ? [[k.slice("processes/".length), v]] : [],
    ),
  );
  const built: Any = await E.buildLibrary(library, { bundler: E.nodeBundler() });
  expect(built.issues.filter((i: Any) => i.severity === "error")).toEqual([]);
  const bundles = new Map<string, Any>(built.bundles.map((x: Any) => [x.manifest.hash, x]));
  const start = Date.parse("2030-01-07T08:00:00Z");
  const clock = E.manualClock(start);
  const runStore = E.filesRunStore(new E.MemFilesApi());
  const history = E.createHistory(runStore, { vcs: E.webrunVcs({ reflog: false }) });
  const actor = { kind: "person", id: "clerk" } as const;
  const engine = E.createEngine({
    runStore,
    clock,
    loader: E.importLoader(async (h: string) => bundles.get(h)),
    policy: E.singleUserPolicy(actor),
    extensions: [history.extension],
    hotSet: false,
  });
  const run: Any = await engine.start({
    process: built.bundles[0].manifest.hash,
    actor,
    parameters: {},
  });
  let end: { event: string; day: number } | undefined;
  run.finished.then((x: Any) => {
    end = { event: x.event, day: (clock.now() - start) / DAY };
  });
  const rest = async () => {
    for (let i = 0; i < 4; i++) {
      await history.settled(run.id);
      await new Promise((r) => setTimeout(r, 0));
    }
  };
  const data: Any = engine.data(run.id);
  const asked: string[] = [];
  for (const [day, value] of answers.entries()) {
    await rest();
    if (end) break;
    const open: Any = data
      .list()
      .find(({ record: r }: Any) => r.type === "request" && r.request.status === "open");
    if (!open) throw new Error(`day ${day}: nothing is asked`);
    asked.push(open.record.state);
    if (value !== null)
      await data.answer(
        { instance: open.instance, state: open.record.state, key: open.record.key },
        value === "decline"
          ? { action: "decline", reason: "Not yet." }
          : { action: "accept", value },
        actor,
      );
    await rest();
    const next = start + (day + 1) * DAY;
    while (!end && clock.alarm !== undefined && clock.alarm <= next) {
      clock.set(clock.alarm);
      await rest();
    }
    if (!end) clock.set(next);
  }
  await rest();
  return { asked, end };
}

describe("a form's limit, in a model without storylines", () => {
  const bad = { price: 0 };
  it("runs on while an answer is refused, or put off", async () => {
    const { end } = await play(model(), [bad, "decline", bad, bad, bad, bad]);
    expect(end).toEqual({ event: "none", day: 3 });
  });

  it("runs on while a half answer is kept and the rest asked for", async () => {
    const m = model();
    const name = m.processes[0].steps[0];
    name.answers.splice(1, 0, {
      event: "half",
      description: "Too low, kept for the record.",
      when: "answer.price < 0.0",
      set: { price: "answer.price" },
    });
    name.next.half = "Name";
    const half = { price: -1 };
    const { end } = await play(m, [half, half, half, half, half]);
    expect(end).toEqual({ event: "none", day: 3 });
  });

  it("starts anew when the work comes back for another round", async () => {
    // named on the third day; sent back; then three days more
    const answers = [bad, bad, { price: 5 }, { take: false }, bad, bad, bad, bad];
    const { asked, end } = await play(model(), answers);
    expect(asked.slice(2, 5)).toEqual(["Name", "Take", "Name"]);
    expect(end).toEqual({ event: "none", day: 6 });
  });

  it("leaves the written model as it is, and asks the writer nothing about the step it adds", () => {
    const file = join(dir, "written.json");
    const work = join(dir, "work");
    const written = model();
    writeFileSync(file, JSON.stringify(written));
    const compiler = fileURLToPath(
      new URL("../../docs/from-description-to-run/formalize3/compiler/", import.meta.url),
    );
    execFileSync("node", [`${compiler}compile.ts`, file, work, "source.md"]);
    expect(JSON.parse(readFileSync(join(work, "model.json"), "utf8"))).toEqual(written);
    const lowered = loadModel(file).model as Any;
    expect(lowered.processes[0].start).toBe("BeforeName");
    // what is asked of the writer is asked of the model as written
    expect(withoutLimits(lowered).processes[0].steps).toEqual(written.processes[0].steps);
    expect(withoutLimits(lowered).processes[0].cells).toEqual(written.processes[0].cells);
    const rule = "Price/BeforeName: a rule reads the clock: int(state.enteredAt) + 259200000";
    const found = findingsOf(lowered, {
      compile: "",
      strict: "",
      setup: "",
      summary: `RULE  IMPURE      ${rule}`,
    });
    expect(found.find((f) => f.rule === "rule-impure")?.to).toBe("note");
    expect(found.filter((f) => f.to !== "note" && f.id.includes("BeforeName"))).toEqual([]);
  });
});
