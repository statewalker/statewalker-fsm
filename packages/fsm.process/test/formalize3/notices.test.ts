// What somebody is told stays open until they read it, whatever else they are told meanwhile: played on the real engine.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { onEngine } from "./helpers.ts";

// biome-ignore lint/suspicious/noExplicitAny: a model as written, and the engine's records
type Any = any;

/** A baker who may say at any time what is new, which the shop is told, and who closes the day in the end. */
const model = {
  title: "Bakery",
  roles: [
    { id: "baker", kind: "person", description: "Bakes.", starts: true, src: "x" },
    { id: "shop", kind: "person", description: "Sells.", src: "x" },
  ],
  facts: [
    {
      name: "changes",
      description: "What is new.",
      form: "list",
      fields: { what: { type: "string", description: "What is new." } },
      writtenBy: ["Say"],
      concerns: [],
      tells: [{ role: "shop", text: "New: ${it.what}" }],
      src: "x",
    },
  ],
  conditions: [],
  doors: [
    {
      id: "Say",
      role: "baker",
      about: "The baker says what is new.",
      message: "What is new?",
      fields: [{ name: "what", type: "string", description: "What is new.", example: "rye" }],
      shares: [{ fact: "changes", value: { what: "answer.what" } }],
      src: "x",
    },
  ],
  duties: [],
  processes: [
    {
      name: "Bakery",
      description: "Bake and sell.",
      outcome: "The day is closed.",
      goal: "The next day can begin.",
      acceptance: [{ says: "The baker closed the day.", by: "Close", src: "x" }],
      src: "x",
      parameters: [],
      cells: [],
      steps: [
        {
          id: "Close",
          kind: "form",
          role: "baker",
          description: "Close the day.",
          outcome: "The day is closed.",
          goal: "The next day can begin.",
          acceptance: [{ says: "The baker closed the day.", by: "Close" }],
          src: "x",
          form: {
            kind: "questions",
            message: "Close the day?",
            fields: [{ name: "close", type: "boolean", description: "Close it.", example: true }],
          },
          answers: [
            { event: "shut", description: "It is closed.", when: { close: true } },
            { event: "kept", description: "It is left.", when: { close: false } },
            { event: "kept", description: "It is left.", declined: true },
          ],
          next: { shut: "closed", kept: "left" },
        },
      ],
      ends: [
        {
          event: "closed",
          description: "The day is closed.",
          success: true,
          src: "x",
          tells: [{ role: "shop", text: "The day is closed." }],
        },
        {
          event: "left",
          description: "The day is left open.",
          success: false,
          src: "x",
          tells: [{ role: "shop", text: "The day is left open." }],
        },
      ],
    },
  ],
};

describe("what somebody is told", () => {
  const dir = mkdtempSync(join(tmpdir(), "notices-"));
  const files: Record<string, string> = {};
  // as a program of its own, with one run of the library: it bundles the engine for it
  beforeAll(() => {
    const compiler = fileURLToPath(
      new URL("../../docs/from-description-to-run/formalize3/compiler/compile.ts", import.meta.url),
    );
    const [file, work] = [join(dir, "model.json"), join(dir, "work")];
    writeFileSync(file, JSON.stringify(model));
    execFileSync("node", [compiler, file, work], {
      env: { ...process.env, F3_WALKS: "1" },
      stdio: "ignore",
    });
    for (const path of readdirSync(work, { recursive: true, encoding: "utf8" }))
      if (path === "model.json" || (path.startsWith("processes/") && /\.\w+$/.test(path)))
        files[path] = readFileSync(join(work, path), "utf8");
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  const start = async () => {
    const run = await onEngine(files, "baker", {});
    const by = (state: string, role?: string) =>
      run
        .open()
        .filter(
          (x) =>
            x.record.state.endsWith(state) &&
            (!role || x.record.request.addressee?.roles?.includes(role)),
        );
    const say = async (what: string) => run.answer(by("Open")[0], { what });
    let hours = 0;
    /** Says each an hour after the last. */
    const tell = async (...all: string[]) => {
      for (const what of all) {
        await run.until(++hours / 24);
        await say(what);
      }
    };
    const text = (x: Any): string => x.record.request.message;
    const id = (x: Any) => `${x.instance}#${x.record.visit}`;
    return { ...run, by, say, tell, text, id };
  };

  it("stays open until it is read, and takes a late answer", async () => {
    const run = await start();
    await run.say("rye");
    const [rye] = run.by("Told", "shop");
    expect(run.text(rye)).toContain("New: rye");
    await run.until(20);
    expect(run.by("Told", "shop").map(run.id)).toEqual([run.id(rye)]);
    expect(await run.answer(rye, { reply: "Too dear." })).toMatchObject({ accepted: true });
    expect(run.by("Told", "shop")).toEqual([]);
    expect(run.text(run.by("Told", "baker")[0])).toContain("shop answers: Too dear.");
  });

  it("stays open however much else they are told and read meanwhile", async () => {
    const run = await start();
    await run.say("rye");
    const [rye] = run.by("Told", "shop");
    for (const what of ["oats", "spelt", "corn", "wheat", "barley", "millet", "teff"]) {
      await run.tell(what);
      const newer = run.by("Told", "shop").filter((x) => run.id(x) !== run.id(rye));
      expect(newer.map(run.text)).toEqual([expect.stringContaining(`New: ${what}`)]);
      await run.answer(newer[0], {});
    }
    expect(await run.answer(rye, { reply: "Too dear." })).toMatchObject({ accepted: true });
    expect(run.text(run.by("Told", "baker")[0])).toContain("shop answers: Too dear.");
  });

  it("stays open beside newer news, and comes back with them once there is too much", async () => {
    const run = await start();
    await run.tell("rye");
    const [rye] = run.by("Told", "shop");
    await run.tell("oats", "spelt");
    const open = run.by("Told", "shop");
    expect(open.map(run.id)).toContain(run.id(rye));
    expect(open.map((x) => run.text(x).match(/New: \w+/g)).sort()).toEqual([
      ["New: oats"],
      ["New: rye"],
      ["New: spelt"],
    ]);
    await run.tell("corn");
    const later = run.by("Told", "shop");
    expect(later).toHaveLength(3);
    expect(later.map(run.id)).not.toContain(run.id(rye));
    const both = later.map(run.text).find((x) => x.includes("corn"));
    expect(both).toMatch(/New: corn[\s\S]*not yet read:[\s\S]*New: rye/);
    // each answer is taken, and what was read is not told again
    for (const x of later) expect(await run.answer(x, {})).toMatchObject({ accepted: true });
    await run.tell("wheat");
    expect(run.by("Told", "shop").map(run.text)).toHaveLength(1);
    expect(run.text(run.by("Told", "shop")[0])).not.toContain("not yet read");
  });

  it("shows news of one moment together", async () => {
    const run = await start();
    await run.say("rye");
    await run.say("oats");
    const open = run.by("Told", "shop").map(run.text);
    expect(open).toHaveLength(1);
    expect(open[0]).toMatch(/New: oats[\s\S]*New: rye/);
  });

  it("ends the run when all is read, or a day after its last words", async () => {
    const run = await start();
    await run.tell("rye", "oats");
    await run.answer(run.by("Close")[0], { close: true });
    for (const x of run.by("Told", "shop").slice(1)) await run.answer(x, {});
    expect(run.end()).toBeUndefined();
    await run.answer(run.by("Told", "shop")[0], {});
    expect(run.end()).toEqual({ event: "closed", day: 2 / 24 });

    const unread = await start();
    await unread.answer(unread.by("Close")[0], { close: true });
    await unread.until(3);
    expect(unread.end()).toEqual({ event: "closed", day: 1 });
  });
});
