// The Formalize3 compiler (docs/from-description-to-run/formalize3): a model in, a library the
// engine accepts out. The seams are the compiler's own: loadModel, compile, completeness.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { modelProblems } from "../../docs/from-description-to-run/formalize3/compiler/model.ts";
import { type Compiled, compiled, dropCache, talkModel } from "./helpers.ts";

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
    expect(routes.some((r) => r.includes(`${agent.id}:failed ${last.id}:`))).toBe(true);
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
