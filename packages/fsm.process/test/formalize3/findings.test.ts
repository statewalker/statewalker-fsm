// Every check's output becomes one list in one format, each finding addressed to the one who can
// act on it: the writer (the model), the owner (the source), the compiler (a defect), or nobody.
import { describe, expect, it } from "vitest";
import { dataFindings } from "../../docs/from-description-to-run/formalize3/compiler/compile.ts";
import {
  completeness,
  type Item,
} from "../../docs/from-description-to-run/formalize3/compiler/completeness.ts";
import {
  type Finding,
  findingsOf,
  type Logs,
  listedOf,
  questionsOf,
  TRIES,
  writerText,
} from "../../docs/from-description-to-run/formalize3/compiler/findings.ts";
import { talkModel } from "./helpers.ts";

const CLEAN: Logs = {
  compile: "{}",
  strict: "valid: Talk",
  setup: "",
  summary: "PASS       a (b)",
};
const item = (
  rule: string,
  kind: "ask" | "fix",
  field: string,
  affects = 1,
  src = field,
): Item => ({
  id: `${rule}:${field}`,
  rule,
  kind,
  field,
  src,
  text: `${field} is unclear`,
  affects,
});
const to = (fs: Finding[], who: Finding["to"]) => fs.filter((f) => f.to === who).map((f) => f.id);

describe("the findings", () => {
  it("are none on a clean run", () => {
    expect(findingsOf(talkModel(), CLEAN, [])).toEqual([]);
  });

  it("give up a branch without a test after a few checks, and list it, but never an end", () => {
    const compile = JSON.stringify({
      data: [
        "COVER   Talk/Review: no generated path sends declined (no way there)",
        "COVER   Talk: the end declined has no generated path",
      ],
    });
    const summary = "RULE  NO CASE     Talk/Draft: drafted: no case makes its rule hold";
    const at = (tries: number) =>
      findingsOf(talkModel(), { ...CLEAN, compile, summary, tries }, []);
    const all = ["cover:Talk/Review", "cover:Talk", "rule-no-case:Talk/Draft"];
    expect(to(at(TRIES), "writer")).toEqual(all);
    expect(to(at(TRIES + 1), "writer")).toEqual(["cover:Talk"]);
    expect(listedOf(talkModel(), at(TRIES + 1)).map((f) => f.id)).toEqual(all);
  });

  it("name a form that uses a value not there yet", () => {
    const at = (value: string) => {
      const m = talkModel();
      const p = m.processes[0];
      const s = p.steps.find((x) => x.kind === "form")!;
      s.reads = [...(s.reads ?? []).filter((r) => !/^late\\??$/.test(r)), "late?"];
      s.form = { ...s.form!, defaults: { x: value } };
      return dataFindings(m).filter((x) => x.includes("may not be there yet"));
    };
    expect(at("vars.late")).toHaveLength(1);
    expect(at("vars.late")[0]).toContain("default for x uses vars.late");
    expect(at('has(vars.late) ? vars.late : ""')).toEqual([]);
    expect(at("vars.later")).toEqual([]);
  });

  it("name an event that tells its effect with its fact", () => {
    const at = (says: string) => {
      const m = talkModel();
      m.processes[0].steps.find((x) => x.kind === "form")!.answers![0].description = says;
      return completeness(m).filter((x) => x.rule === "fact-and-effect");
    };
    expect(at("The organiser gave no talk, which stopped the process.")).toHaveLength(1);
    expect(at("The item had changed, so the triager changed nothing.")).toHaveLength(1);
    expect(at("The organiser gave no talk.")).toEqual([]);
    expect(at("The organiser said which talk to hold.")).toEqual([]);
  });

  it("name a value an agent's answer is checked against and it is not given", () => {
    const at = (check: string, reads: string[] = []) => {
      const m = talkModel();
      const s = m.processes[0].steps.find((x) => x.kind === "agent")!;
      s.reads = [...(s.reads ?? []), ...reads];
      s.outcomes![0].check = check;
      return dataFindings(m).filter((x) => x.includes("not given it"));
    };
    expect(at("outputs.pr.startsWith(params.repo)")).toHaveLength(1);
    expect(at("outputs.pr.startsWith(params.repo)")[0]).toContain('add "repo" to its reads');
    expect(at("outputs.pr.startsWith(params.repo)", ["repo"])).toEqual([]);
    expect(at('outputs.pr != ""')).toEqual([]);
  });

  it("never give up one cause that stops much of the process", () => {
    const at = (more: number) =>
      findingsOf(
        talkModel(),
        {
          ...CLEAN,
          compile: JSON.stringify({
            data: [
              `COVER   Talk/Review: no generated path sends accepted (a path made for it stops: Draft sends revise, not drafted): give the outcomes examples that lead there. The same stops ${more} more: Talk/Publish (no generated path sends published)`,
            ],
          }),
          tries: TRIES + 1,
        },
        [],
      );
    expect(to(at(25), "writer")).toEqual(["cover:Talk/Review"]);
    expect(to(at(2), "writer")).toEqual([]);
  });

  it("do not ask again what follows an agent's failure, whatever its steps are called since", () => {
    const m = talkModel();
    const f = findingsOf(m, CLEAN, [item("agent-failure", "ask", "Talk.steps[Draft].next.failed")]);
    expect(questionsOf(m, f).questions).toHaveLength(1);
    m.answers = [
      {
        id: "agent-failure:Talk.steps[Old].next.failed",
        question: "?",
        answer: "Yes.",
        applied: "",
      },
    ];
    expect(questionsOf(m, f).questions).toEqual([]);
  });

  it("say why a path failed, where its run did", () => {
    const summary = "FAIL       given-up (expected declined, got failed)";
    const [f] = findingsOf(
      talkModel(),
      { ...CLEAN, summary, causes: { "given-up": "No such key: stopped" } },
      [],
    );
    expect(f.text).toBe("expected declined, got failed, because No such key: stopped");
  });

  it("list a question until it is answered, and a value no path checks", () => {
    const m = talkModel();
    const summary = `${CLEAN.summary}\n  NEEDED      Talk: var level (Draft → Review): no path checks it where it is used`;
    const fs = findingsOf(m, { ...CLEAN, summary }, [
      item("child-failure", "ask", "Talk/Bios.next.childFailed"),
    ]);
    const listed = () => listedOf(m, fs).map((x) => x.id);
    expect(listed()).toEqual(["needed:Talk", "child-failure:Talk/Bios.next.childFailed"]);
    m.answers = [
      {
        id: "child-failure:Talk/Bios.next.childFailed",
        question: "?",
        answer: "Go on.",
        applied: "",
      },
    ];
    expect(listed()).toEqual(["needed:Talk"]);
  });

  it("ask what follows the failure of a step the owner was not asked about", () => {
    const m = talkModel();
    const of = (steps: string) => `agent-failure:Talk.steps[${steps}].next.failed`;
    m.answers = [{ id: of("Draft"), question: "?", answer: "Yes.", applied: "" }];
    const asked = (steps: string) => {
      const field = `Talk.steps[${steps}].next.failed`;
      return questionsOf(m, findingsOf(m, CLEAN, [item("agent-failure", "ask", field)])).questions;
    };
    expect(asked("Draft")).toEqual([]);
    expect(asked("Draft,Review")).toHaveLength(1);
  });

  it("ask nothing of the writer about the example it learns from", () => {
    expect(writerText(findingsOf(talkModel(), CLEAN))).toBe("");
  });

  it("go to the writer when the model is at fault", () => {
    const fs = findingsOf(
      talkModel(),
      {
        compile: JSON.stringify({
          data: ["DATA    Talk/Edit: reads notes, which some route into it has not written"],
          routes: [{ name: "late", why: "`Edit` sends `late`" }],
        }),
        strict: "error T1 Talk Talk/Edit: no way out\nwarning D5 Talk Talk: shares nothing",
        setup: "FIXTURE fixtures/setup.sh fails: no such file",
        summary: [
          "RULE  NO CASE     Talk/Edit: edited: no case makes its rule hold",
          "ROUTE UNREACHED   Talk/Lost: no route enters it",
          "FAIL       late (expected late, got failed)",
          "NOT ENDED  slow (expected scheduled; it waits on a form: edit)",
        ].join("\n"),
      },
      [item("merged-event", "fix", "Talk.ends.declined")],
    );
    expect(to(fs, "writer")).toEqual([
      "T1:Talk/Edit",
      "D5:Talk",
      "data:Talk/Edit",
      "fixture:fixtures/setup.sh",
      "rule-no-case:Talk/Edit",
      "route-unreached:Talk/Lost",
      "path:late",
      "path:slow",
      "merged-event:Talk.ends.declined",
    ]);
    expect(fs.find((f) => f.id === "path:late")?.text).toBe(
      "expected late, got failed (this path: `Edit` sends `late`)",
    );
  });

  it("go to the owner when the source leaves it open, never to the writer", () => {
    const fs = findingsOf(talkModel(), CLEAN, [item("wait-untimed", "ask", "Talk/Edit.deadline")]);
    expect(to(fs, "owner")).toEqual(["wait-untimed:Talk/Edit.deadline"]);
    expect(writerText(fs)).toBe("");
  });

  it("ask for a cell that holds what a person decided, after every answer", () => {
    const m = talkModel();
    const step = m.processes[0].steps.find((s) => s.id === "Committee");
    const declined = step?.answers?.find((a) => a.declined);
    if (!declined) throw new Error("no declined answer");
    delete declined.set;
    expect(completeness(m).map((i) => i.id)).toContain("verdict-unkept:Talk/Committee.outcome");
  });

  it("ask for a fake only of a system some step reaches, and what a role does only when no end names it", () => {
    const m = talkModel();
    const rules = () => completeness(m).map((i) => i.id);
    const before = rules();
    m.roles.push(
      { id: "calendar", kind: "system", description: "Starts it.", starts: true, src: "x" },
      { id: "archivist", kind: "person", description: "Takes over.", src: "x" },
    );
    const added = () => rules().filter((id) => !before.includes(id));
    expect(added()).toEqual(["role-unused:roles.archivist"]);
    m.processes[0].ends[0].description += " The archivist takes over.";
    expect(added()).toEqual([]);
  });

  it("name an outcome that always holds, and a change to a fake no answer shows", () => {
    const m = talkModel();
    m.processes[0].steps[1].outcome = "The talk is known to be long or not.";
    m.roles.push({
      id: "tracker",
      kind: "system",
      description: "The tracker.",
      src: "the tracker",
      fake: {
        tool: "gh",
        responses: [
          { match: "^close", sets: "closed" },
          { match: "^comment (\\d+)", keep: "comment{{1}}" },
          { match: "^view", stdout: "{{kept.comment12}}" },
        ],
      },
    });
    const found = completeness(m);
    expect(found.map((i) => i.rule)).toContain("outcome-always");
    const unread = found.find((i) => i.rule === "fake-unread");
    expect(unread?.text).toMatch(/takes closed and/);
  });

  it("ask nothing about a departure: no answer makes the model say what it cannot", () => {
    const m = talkModel();
    m.departures = [{ what: "Their own chair reviews it.", why: "a form is for a role", src: "x" }];
    expect(findingsOf(m, CLEAN).filter((f) => f.to === "owner")).toEqual([]);
  });

  it("go to nobody when they only advise", () => {
    const fs = findingsOf(
      talkModel(),
      {
        ...CLEAN,
        compile: JSON.stringify({ data: ["PHASE   Talk/P: dissolved", "EVENT   Talk/E: renamed"] }),
        summary: [
          "MAPPING.md line 3: no path file paths/x.json",
          "  unreached Talk/Edit: rule 2 (late) never holds in 14 cases",
          "  NEEDED      Talk: var note (A → B): no path checks it where it is used",
          "  unproved  Talk: 2 of 9 pair(s) no path's trace takes",
          "AMBIGUOUS  a: its checks also pass on b",
          "PASS       a (b)",
        ].join("\n"),
      },
      [item("stale-evidence", "fix", "Talk.steps[Draft]")],
    );
    expect(fs.length).toBe(8);
    expect(new Set(fs.map((f) => f.to))).toEqual(new Set(["note"]));
  });

  it("go to the compiler when the engine and the checks disagree or nothing runs", () => {
    const fs = findingsOf(
      talkModel(),
      { ...CLEAN, summary: "REPLAY  Talk: the walker takes a, the engine b\nBUILD FAILED (x)" },
      [],
    );
    expect(to(fs, "compiler").length).toBe(2);
    // no summary at all is not a clean run
    expect(to(findingsOf(talkModel(), { ...CLEAN, summary: "" }, []), "compiler").length).toBe(1);
  });

  it("the writer contests are kept out of the next round, and named: a failing path stays open", () => {
    const m = talkModel();
    const fail: Logs = { ...CLEAN, summary: "FAIL       late (expected late, got failed)" };
    m.departures = [{ what: "late", why: "the check misreads it", finding: "path:late" }];
    const fs = findingsOf(m, fail, []);
    expect(writerText(fs)).toBe("");
    // a right model with a path that fails is the compiler's fault: the run must not end as proven
    expect(fs[0]).toMatchObject({ to: "compiler", contested: "the check misreads it" });
    const other = findingsOf(m, { ...fail, summary: "RULE  NO CASE     Talk/Edit: x" }, []);
    m.departures = [{ what: "x", why: "the check misreads it", finding: other[0].id }];
    const kept = findingsOf(m, { ...fail, summary: "RULE  NO CASE     Talk/Edit: x" }, []);
    expect(kept[0]).toMatchObject({ to: "note", contested: "the check misreads it" });
  });
});

describe("the questions of a round", () => {
  const generated = Array.from({ length: 14 }, (_, i) =>
    findingsOf(talkModel(), CLEAN, [item("r", "ask", `f${i}`, 14 - i)]),
  ).flat();

  it("are ten at most, the writer's own and the most far-reaching generated ones in turn", () => {
    const m = talkModel();
    m.questions = [
      { id: "q1", question: "Who?", options: ["a", "b"], default: "a", src: "someone" },
      { id: "q2", question: "When?", src: "later" },
    ];
    m.answers = [];
    const { questions, left } = questionsOf(m, generated);
    expect(questions.map((q) => q.id)).toEqual([
      ...["q1", "r:f0", "q2", "r:f1", "r:f2", "r:f3", "r:f4", "r:f5", "r:f6", "r:f7"],
    ]);
    expect(questions[0]).toEqual(m.questions[0]);
    expect(left.length).toBe(6);
  });

  it("are not asked twice", () => {
    const m = talkModel();
    m.questions = [{ id: "q1", question: "Who?", src: "the text says f3 here" }];
    m.answers = [{ id: "r:f0", answer: "yes" }];
    const ids = questionsOf(m, generated).questions.map((q) => q.id);
    expect(ids).not.toContain("r:f0"); // answered
    expect(ids).not.toContain("r:f3"); // the writer asks about the same words
  });
});
