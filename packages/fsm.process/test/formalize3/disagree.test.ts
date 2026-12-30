// The guide's rule for two who disagree, as a model: another round first, then somebody both chose decides. Played on
// the real engine.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { onEngine } from "./helpers.ts";

// biome-ignore lint/suspicious/noExplicitAny: a model as written, and the engine's records
type Any = any;

const text = (name: string, example: string) => ({
  name,
  type: "string",
  description: `The ${name}.`,
  example,
});
const cell = (name: string) => ({
  name,
  kind: "var",
  schema: { type: "string" },
  description: `The ${name}.`,
});
const step = (id: string, role: string, description: string, rest: Any) => ({
  id,
  kind: "form",
  role,
  description,
  outcome: `${description.slice(0, -1)}: done.`,
  goal: "The menu comes closer.",
  acceptance: [{ says: "Whoever was asked answered.", by: id }],
  src: "x",
  deadline: { after: "7d", event: "silent", description: "Nobody answered in a week." },
  ...rest,
  next: { ...rest.next, silent: "nobodyAnswered" },
});
const answer = (event: string, when: Any, set: Any = {}) => ({
  event,
  description: `It is ${event}.`,
  when,
  set,
});
const declined = { event: "stepsBack", description: "They step back.", declined: true };

/** Two cooks settle the menu of a feast; a baker both name decides what they cannot agree on. */
const model = {
  title: "Menu",
  roles: [
    { id: "cook", kind: "person", description: "Proposes the menu.", starts: true, src: "x" },
    { id: "second cook", kind: "person", description: "Must agree to it.", src: "x" },
    { id: "baker", kind: "person", description: "Decides where they cannot agree.", src: "x" },
  ],
  processes: [
    {
      name: "Menu",
      description: "Settle the menu of the feast.",
      outcome: "The menu is settled, or nobody settled it.",
      goal: "The cooking can begin.",
      acceptance: [{ says: "Both agreed or the baker decided.", by: "Agree", src: "x" }],
      src: "x",
      parameters: [],
      cells: ["menu", "why", "objection", "name"]
        .map(cell)
        .concat([{ ...cell("rounds"), schema: { type: "integer" } } as Any]),
      steps: [
        step("Propose", "cook", "Propose the menu, or stand by it and say why.", {
          reads: ["objection?"],
          form: {
            kind: "questions",
            message:
              'Propose the menu.${has(vars.objection) && vars.objection != "" ? " The second cook does not agree: " + vars.objection : ""}',
            fields: [text("menu", "Soup"), text("why", "It is warm")],
          },
          answers: [
            answer("proposed", "true", { menu: "answer.menu", why: "answer.why" }),
            declined,
          ],
          next: { proposed: "Agree", stepsBack: "unsettled" },
        }),
        step("Agree", "second cook", "Agree to the menu, or say what is wrong.", {
          reads: ["menu", "why"],
          form: {
            kind: "questions",
            message: "The cook proposes: ${vars.menu}. Why: ${vars.why}",
            fields: [
              { name: "agree", type: "boolean", description: "Agreed.", example: true },
              { ...text("objection", "Too plain"), required: false },
            ],
          },
          answers: [
            answer("agreed", { agree: true }),
            {
              ...answer("differs", { agree: false }, { objection: "answer.objection" }),
              require: ["objection"],
              message: "Say what is wrong.",
            },
            declined,
          ],
          next: { agreed: "Another", differs: "Propose", stuck: "Name", stepsBack: "unsettled" },
        }),
        step("Name", "cook", "Name a baker who decides.", {
          form: { kind: "questions", message: "Who decides?", fields: [text("name", "Ida")] },
          answers: [answer("named", "true", { name: "answer.name" }), declined],
          next: { named: "Accept", stepsBack: "unsettled" },
        }),
        step("Accept", "second cook", "Accept that baker, or ask for another.", {
          reads: ["name"],
          form: {
            kind: "questions",
            message: "Shall ${vars.name} decide?",
            fields: [{ name: "accept", type: "boolean", description: "Accepted.", example: true }],
          },
          answers: [
            answer("accepted", { accept: true }),
            answer("another", { accept: false }),
            declined,
          ],
          next: { accepted: "Decide", another: "Name", stepsBack: "unsettled" },
        }),
        step("Decide", "baker", "Decide what the two cannot agree on.", {
          reads: ["menu", "why", "objection"],
          form: {
            kind: "questions",
            message:
              "Both cooks chose you. Proposed: ${vars.menu}. Why: ${vars.why}. Not accepted: ${vars.objection}",
            fields: [text("menu", "Stew")],
          },
          answers: [answer("decided", "true", { menu: "answer.menu" }), declined],
          next: { decided: "Another", stepsBack: "unsettled" },
        }),
        step("Another", "cook", "Say whether there is another menu to settle.", {
          form: {
            kind: "questions",
            message: "Is there another menu to settle?",
            fields: [{ name: "more", type: "boolean", description: "There is.", example: true }],
          },
          answers: [
            answer("begins", { more: true }, { rounds: "0", objection: '""' }),
            answer("allDone", { more: false }),
            declined,
          ],
          next: { begins: "Propose", allDone: "settled", stepsBack: "unsettled" },
        }),
      ],
      loops: [
        {
          id: "rounds",
          step: "Agree",
          event: "differs",
          bound: 2,
          exhausted: {
            event: "stuck",
            description: "Two more rounds did not bring them together.",
            src: "(assumed) two rounds",
          },
          src: "(assumed) two rounds",
        },
      ],
      ends: [
        { event: "settled", description: "The menu is settled.", success: true, src: "x" },
        {
          event: "nobodyAnswered",
          description: "Somebody did not answer in a week.",
          success: false,
          src: "x",
        },
        { event: "unsettled", description: "Somebody stepped back.", success: false, src: "x" },
      ],
    },
  ],
};

describe("two who disagree", () => {
  const dir = mkdtempSync(join(tmpdir(), "disagree-"));
  const files: Record<string, string> = {};
  let said = "";
  beforeAll(() => {
    const compiler = fileURLToPath(
      new URL("../../docs/from-description-to-run/formalize3/compiler/compile.ts", import.meta.url),
    );
    const [file, work] = [join(dir, "model.json"), join(dir, "work")];
    writeFileSync(file, JSON.stringify(model));
    try {
      said = execFileSync("node", [compiler, file, work], { encoding: "utf8", stdio: "pipe" });
    } catch (e) {
      throw new Error(`${(e as Any).stdout}${(e as Any).stderr}`);
    }
    for (const path of readdirSync(work, { recursive: true, encoding: "utf8" }))
      if (path === "model.json" || (path.startsWith("processes/") && /\.\w+$/.test(path)))
        files[path] = readFileSync(join(work, path), "utf8");
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  const play = async (answers: Any[]) => {
    const run = await onEngine(files, "cook", {});
    const asked: string[] = [];
    for (const value of answers) {
      const [open] = run.open();
      asked.push(`${open.record.state}: ${open.record.request.message}`);
      expect(await run.answer(open, value)).toMatchObject({ accepted: true });
    }
    return { asked, end: run.end()?.event };
  };
  const no = (objection: string) => ({ agree: false, objection });

  it("raises no finding on its rounds", () => {
    expect(said).not.toMatch(/LIMIT|round and round|for ever/);
  });

  it("takes the no back to who proposed, and asks again about the new version", async () => {
    const { asked, end } = await play([
      { menu: "Soup", why: "It is warm" },
      no("Too plain"),
      { menu: "Pie", why: "It is richer" },
      { agree: true },
      { more: false },
    ]);
    expect(asked[2]).toContain("does not agree: Too plain");
    expect(asked[3]).toContain("Pie. Why: It is richer");
    expect(end).toBe("settled");
  });

  it("lets somebody both chose decide once the rounds are used up, who sees both sides; the next matter has its own rounds", async () => {
    const { asked, end } = await play([
      { menu: "Soup", why: "It is warm" },
      no("Too plain"),
      { menu: "Soup", why: "Guests asked for it" },
      no("Still too plain"),
      { menu: "Soup", why: "No time for more" },
      no("Then no soup"),
      { name: "Ida" },
      { accept: false },
      { name: "Bo" },
      { accept: true },
      { menu: "Stew" },
      { more: true },
      { menu: "Fish", why: "It is Friday" },
      no("Too dear"),
      { menu: "Eggs", why: "They are cheap" },
      { agree: true },
      { more: false },
    ]);
    expect(asked.map((x) => x.split(":")[0]).join(" ")).toBe(
      "Propose Agree Propose Agree Propose Agree Name Accept Name Accept Decide Another Propose Agree Propose Agree Another",
    );
    expect(asked[10]).toContain("Soup. Why: No time for more. Not accepted: Then no soup");
    expect(end).toBe("settled");
  });
});
