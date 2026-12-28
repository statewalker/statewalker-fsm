// The Formalize3 compiler (docs/from-description-to-run/formalize3): a model in, a library the
// engine accepts out. The seams are the compiler's own: loadModel, compile, completeness.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { modelProblems } from "../../docs/from-description-to-run/formalize3/compiler/model.ts";
import { type Compiled, compiled, dropCache, leaf, talkModel } from "./helpers.ts";

afterAll(dropCache);

describe("the talk example", () => {
  let talk: Compiled;
  beforeAll(async () => {
    talk = await compiled(talkModel());
  });

  it("compiles to a library the engine validates with no issue", () => {
    expect(talk.problems).toEqual([]);
    expect(talk.validation.issues).toEqual([]);
  });

  it("generates a path to each end of the root process", () => {
    const ends = new Set(Object.values(talk.paths).map((p) => p.expect));
    expect([...ends].sort()).toEqual([
      "checkFailed",
      "declined",
      "failed",
      "scheduled",
      "withdrawn",
    ]);
  });

  it("gives the same bytes for the same model", async () => {
    const again = await compiled(talkModel());
    expect(again.files).toEqual(talk.files);
  });

  it("plays the counter-example a check must refuse as the answer the run sends back", () => {
    const rows = JSON.parse(talk.files["processes/Talk/scripted/standins.json"]).Draft;
    const bad = rows.find((r: { summary?: string }) => /must refuse/.test(r.summary ?? ""));
    expect(bad.outputs).toEqual({ event: "drafted", level: "advanced" });
    expect(bad.files["blurb.md"]).toContain("Level: beginner");
  });

  it("names a check that accepts its counter-example", async () => {
    const m = talkModel();
    const draft = m.processes[0].steps.find((s) => s.id === "Draft");
    if (!draft?.outcomes) throw new Error("no Draft");
    draft.outcomes[0].counterExample = { level: "beginner" };
    const c = await compiled(m);
    expect(c.files["logs/compile.json"] ?? "").toMatch(
      /EXAMPLE Talk\/Draft: the check accepts the counterExample/,
    );
  });

  it("lets a parameter an expression tests for being empty be left out", async () => {
    const m = talkModel();
    const root = m.processes[0];
    const text = (name: string) => ({
      name,
      schema: { type: "string" as const },
      description: "What the caller said.",
      example: "said",
      src: "The chair",
    });
    root.parameters = [...(root.parameters ?? []), text("asked"), text("needed")];
    const length = root.steps.find((s) => s.id === "Length");
    if (!length?.branches) throw new Error("no Length");
    length.reads = [...(length.reads ?? []), "asked", "needed"];
    length.branches[0].when = `(${length.branches[0].when}) && trim(params.asked) != "" && params.needed != "x"`;
    const { parameters } = (await compiled(m)).read("processes/Talk/process.json");
    expect(parameters.properties.asked.default).toBe("");
    expect(parameters.required).toEqual(["needed"]);
  });

  it("ends a run by a step where the engine's own event cannot carry the end's name", async () => {
    const m = talkModel();
    const p = m.processes[0];
    const draft = p.steps.find((s) => s.id === "Draft");
    if (!draft) throw new Error("no Draft");
    draft.next.failed = "declined";
    const c = await compiled(m);
    expect(c.problems).toEqual([]);
    expect(
      Object.values(c.paths).some(
        (x) => x.expect === "declined" && x.route?.includes("Draft:failed"),
      ),
    ).toBe(true);
    // the event keeps its name: the engine sends it
    expect(c.files["processes/Talk/process.fsm.json"]).toContain('"EndDeclined"');
  });

  it("hands on the cells a phase's outcome names, though no step outside reads them", async () => {
    const m = talkModel();
    const phase = (m.processes[0].phases ?? [])[0];
    phase.outcome = "blurb.md holds the blurb; level names its level.";
    const chart = (await compiled(m)).read("processes/Talk/process.fsm.json");
    const names = leaf(chart, phase.id).outputs.variables.map((v: { name: string }) => v.name);
    expect(names).toContain("level");
  });

  it("gives a form's case the values its answer reads", async () => {
    const m = talkModel();
    const step = m.processes[0].steps.find((s) => s.kind === "form" && s.id !== "Propose");
    const answer = step?.answers?.find((a) => !a.declined);
    if (!step || !answer) throw new Error("no form after the first");
    answer.reason = '"About " + vars.title';
    const cases = JSON.parse((await compiled(m)).files["processes/cases.json"]);
    const mine = cases[`Talk/${step.id}`].find((c: { name: string }) =>
      c.name.endsWith(`for ${answer.event}`),
    );
    expect(mine.vars?.title).toBeTruthy();
  });
});

describe("a cell an agent's outcome sets", () => {
  it("is not the agent's to write, though the model lists it among what the step writes", async () => {
    const m = talkModel();
    const [talk] = m.processes;
    const agent = talk.steps.find((s) => s.kind === "agent");
    const [first] = agent?.outcomes ?? [];
    if (!agent || !first) throw new Error("no agent step");
    talk.cells?.push({
      name: "stage",
      kind: "var",
      schema: { type: "string" },
      description: "How far the talk is.",
    });
    agent.writes = [...(agent.writes ?? []), "stage"];
    for (const o of agent.outcomes ?? []) o.set = { ...o.set, stage: '"seen"' };
    const out = await compiled(m);
    expect(out.problems).toEqual([]);
    expect(out.validation.issues).toEqual([]);
  });
});

describe("a generated answer", () => {
  it("fills an optional field only where the answer uses it", async () => {
    const out = await compiled(talkModel());
    const chair = Object.values(out.paths)
      .flatMap((p) => p.answers)
      .filter((a: { request: string; value?: unknown }) => a.request === "chair" && a.value)
      .map((a: { value: { verdict: string; question?: string } }) => a.value);
    expect(chair.length).toBeGreaterThan(1);
    for (const v of chair) expect(v.question !== undefined).toBe(v.verdict === "ask");
  });
});

describe("an agent's failure that leads to another step", () => {
  it("gets a path", async () => {
    const m = talkModel();
    const [talk] = m.processes;
    const agent = talk.steps.find((s) => s.kind === "agent");
    const last = talk.steps.find((s) => s.kind === "form" && s.id !== "Propose");
    if (!agent || !last) throw new Error("no such step");
    agent.next = { ...agent.next, failed: last.id };
    const out = await compiled(m);
    expect(out.problems).toEqual([]);
    const routes = Object.values(out.paths).map((p) => (p.route ?? []).join(" "));
    // its phase sends every other agent's failure to the end: a step inside sends this one on under its own name
    const sent = new RegExp(`${agent.id}:failed (${agent.id}Failed:\\S+ )?${last.id}:`);
    expect(routes.some((r) => sent.test(r))).toBe(true);
  });
});

describe("a model that names what does not exist", () => {
  it("is refused with the field at fault", () => {
    const model = talkModel();
    for (const s of model.processes[0].steps) if (s.id === "Edit") s.next.edited = "Nowhere";
    expect(modelProblems(model)).toContain(
      "Talk/Edit: next edited → Nowhere: no step, phase or end of Talk",
    );
  });
});
