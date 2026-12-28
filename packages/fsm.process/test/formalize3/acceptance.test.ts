import { afterAll, describe, expect, it } from "vitest";
import {
  gapsOf,
  proofOf,
  unprovenOf,
} from "../../docs/from-description-to-run/formalize3/compiler/acceptance.ts";
import { compiled, dropCache, leaf, talkModel } from "./helpers.ts";

afterAll(dropCache);

const rules = (m: ReturnType<typeof talkModel>) =>
  m.processes.flatMap((p) => gapsOf(m, p)).map((g) => `${g.rule} ${g.field}`);
const step = (m: ReturnType<typeof talkModel>, id: string) =>
  m.processes[0].steps.find((s) => s.id === id)!;

describe("goals and acceptance criteria", () => {
  it("finds nothing wrong in the example", () => {
    expect(rules(talkModel())).toEqual([]);
    expect(unprovenOf(talkModel())).toEqual([]);
  });

  it("puts a goal and criteria on every state of every chart, and in the agents' prompts", async () => {
    const out = await compiled(talkModel());
    const lacks: string[] = [];
    // biome-ignore lint/suspicious/noExplicitAny: a chart as authored
    const walk = (s: any) => {
      if (!s.goal || !s.acceptance?.length) lacks.push(s.key);
      (s.states ?? []).forEach(walk);
    };
    for (const p of ["Talk", "Bio"]) walk(out.read(`processes/${p}/process.fsm.json`));
    expect(lacks).toEqual([]);
    const chart = out.read("processes/Talk/process.fsm.json");
    expect(leaf(chart, "Draft").acceptance.map((c: { provenBy: string }) => c.provenBy)).toEqual([
      "Talk/Draft.drafted",
      "Talk/Review",
    ]);
    expect(out.files["processes/Talk/prompts/Draft.md"]).toContain("## When it is done");
    expect(out.files["MAPPING.md"]).toContain("reviewer (an agent) judges it at Review");
    expect(out.validation.valid).toBe(true);
  });

  it("names the stages that lack them, once for a process", () => {
    const m = talkModel();
    delete step(m, "Draft").goal;
    delete step(m, "Chair").acceptance;
    expect(rules(m)).toEqual(["no-acceptance Talk"]);
    expect(gapsOf(m, m.processes[0])[0].text).toContain("Chair, Draft");
  });

  it("refuses an agent's word for its own work, and a proof that is not there", () => {
    const m = talkModel();
    step(m, "Review").acceptance = [
      { says: "The verdict is right.", by: "Review.accepted" },
      { says: "The verdict is right.", by: "Reviewer" },
      { says: "The verdict is right.", by: "Review.praised" },
    ];
    expect(rules(m)).toEqual([
      "acceptance-word Talk/Review.acceptance[0]",
      "acceptance-unknown Talk/Review.acceptance[1]",
      "acceptance-unknown Talk/Review.acceptance[2]",
    ]);
  });

  it("finds a successful route round the proving step, unless the criterion says when it holds", () => {
    const m = talkModel();
    const committee = m.processes[0].acceptance!.find((c) => c.by.startsWith("Committee"))!;
    delete committee.when;
    expect(rules(m)).toEqual(["acceptance-skipped Talk.acceptance[1]"]);
  });

  it("lists what nothing proves, and tells what is only handed over", () => {
    const m = talkModel();
    step(m, "Draft").acceptance = [{ says: "Readers like it.", by: "none" }];
    expect(rules(m)).toEqual([]);
    expect(unprovenOf(m)).toEqual(["`Talk/Draft`: Readers like it."]);
    expect(proofOf(m, m.processes[0], "Review", { says: "", by: "Review.fixesNeeded" }).how).toBe(
      "presence",
    );
  });

  it("gives a process's ends and shared files with their meaning, as its contract", async () => {
    const out = await compiled(talkModel());
    const chart = out.read("processes/Bio/process.fsm.json");
    expect(chart.ends.length).toBeGreaterThan(0);
    for (const end of chart.ends) expect(end.description).toBeTruthy();
  });
});
