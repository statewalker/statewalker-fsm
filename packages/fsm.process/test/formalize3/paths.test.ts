// The generated paths: which routes are found when several decisions read one value, and that
// two ways to send one event each get a path.
import { afterAll, describe, expect, it } from "vitest";
import {
  type Model,
  modelProblems,
  type Step,
} from "../../docs/from-description-to-run/formalize3/compiler/model.ts";
import { asGivenRoute } from "../../docs/from-description-to-run/formalize3/compiler/routes.ts";
import { compiled, dropCache } from "./helpers.ts";

afterAll(dropCache);

const SRC = "the source";
const branch = (event: string, when: string, example: Record<string, unknown>) => ({
  event,
  description: `The decision read ${event}.`,
  when,
  example,
});
const end = (event: string) => ({ event, description: `It ends ${event}.`, src: SRC });

/** An asker names a kind and an amount; the given steps follow. */
function asked(steps: Step[], ends: string[], over: Partial<Step> = {}): Model {
  return {
    title: "Request",
    roles: [{ id: "asker", kind: "person", description: "Asks.", starts: true, src: SRC }],
    processes: [
      {
        name: "Request",
        description: "Settle a request.",
        outcome: "The request is settled.",
        cells: [
          {
            name: "kind",
            kind: "var",
            schema: { type: "string", enum: ["a", "b", "c", "d"] },
            description: "Its kind.",
          },
        ],
        steps: [
          {
            id: "Ask",
            kind: "form",
            role: "asker",
            description: "Name the kind.",
            outcome: "kind holds the kind.",
            src: SRC,
            writes: ["kind"],
            form: {
              kind: "questions",
              message: "Which kind?",
              fields: [
                {
                  name: "kind",
                  type: "string",
                  enum: ["a", "b", "c", "d"],
                  description: "The kind.",
                },
              ],
            },
            answers: [
              { event: "asked", description: "The asker named it.", set: { kind: "answer.kind" } },
              { event: "stopped", declined: true, description: "The asker stopped." },
            ],
            next: { asked: steps[0]?.id ?? "", stopped: "stopped" },
            ...over,
          },
          ...steps,
        ],
        ends: [...ends, "stopped"].map(end),
      },
    ],
  };
}
const decision = (id: string, branches: Step["branches"], next: Record<string, string>): Step => ({
  id,
  kind: "decision",
  description: "Read the kind.",
  outcome: "The kind is known.",
  src: SRC,
  reads: ["kind"],
  branches,
  next,
});

describe("two decisions on one value", () => {
  it("reach an end neither of their examples names together", async () => {
    // First's default branch gives the example c, but Second needs d on the same route
    const out = await compiled(
      asked(
        [
          decision(
            "First",
            [
              branch("isA", 'vars.kind == "a"', { kind: "a" }),
              branch("other", "true", { kind: "c" }),
            ],
            { isA: "ended", other: "Second" },
          ),
          decision(
            "Second",
            [
              branch("isC", 'vars.kind == "c"', { kind: "c" }),
              branch("isB", 'vars.kind == "b"', { kind: "b" }),
              branch("isD", "true", { kind: "d" }),
            ],
            { isC: "cEnd", isB: "bEnd", isD: "dEnd" },
          ),
        ],
        ["ended", "cEnd", "bEnd", "dEnd"],
      ),
    );
    expect(out.problems).toEqual([]);
    const ends = Object.values(out.paths).map((p) => p.expect);
    expect([...new Set(ends)].sort()).toEqual(["bEnd", "cEnd", "dEnd", "ended", "stopped"]);
    expect(out.notes.filter((n) => /dropped/.test(n))).toEqual([]);
  });

  it("agree through a value both allow, though their examples differ", async () => {
    // both branches hold for a: the examples a and b conflict, evaluating the branch does not
    const out = await compiled(
      asked(
        [
          decision(
            "First",
            [
              branch("isA", 'vars.kind == "a"', { kind: "a" }),
              branch("other", "true", { kind: "d" }),
            ],
            { isA: "Second", other: "ended" },
          ),
          decision(
            "Second",
            [
              branch("early", 'vars.kind in ["a", "b"]', { kind: "b" }),
              branch("late", "true", { kind: "d" }),
            ],
            { early: "earlyEnd", late: "ended" },
          ),
        ],
        ["ended", "earlyEnd"],
      ),
    );
    const early = Object.values(out.paths).find((p) => p.expect === "earlyEnd");
    expect(early?.answers[0].value).toEqual({ kind: "a" });
  });
});

describe("a branch reading a value no step before it gave", () => {
  it("does not hide the branches before it", async () => {
    // the last rule reads note, which no step writes: c and d are still told apart
    const m = asked(
      [
        decision(
          "First",
          [
            branch("isA", 'vars.kind == "a"', { kind: "a" }),
            branch("other", "true", { kind: "c" }),
          ],
          { isA: "ended", other: "Second" },
        ),
        {
          ...decision(
            "Second",
            [
              branch("isD", 'vars.kind == "d"', { kind: "d" }),
              branch("noted", 'has(vars.note) && vars.note == "x"', { kind: "c", note: "x" }),
              branch("isC", "true", { kind: "c", note: "y" }),
            ],
            { isD: "dEnd", noted: "ended", isC: "cEnd" },
          ),
          reads: ["kind", "note?"],
        },
      ],
      ["ended", "cEnd", "dEnd"],
    );
    m.processes[0].cells!.push({
      name: "note",
      kind: "var",
      schema: { type: "string" },
      description: "A note.",
    });
    const out = await compiled(m);
    expect(Object.values(out.paths).map((p) => p.expect)).toContain("dEnd");
  });
});

describe("two steps whose failures meet at one decision", () => {
  it("each get a path for the failure, though the data takes the decision's other way", async () => {
    // Why's first branch, and the shortest route's end, is the tracker's; a failed agent leaves no cause
    const agent = (id: string, next: string): Step => ({
      id,
      kind: "agent",
      role: "worker",
      description: `Do the work of ${id}.`,
      outcome: "The work is done.",
      src: SRC,
      brief: `Do the work of ${id}.`,
      writes: ["cause"],
      outcomes: [
        { event: "done", description: "The work is done." },
        { event: "down", description: "The tracker is down.", set: { cause: '"tracker"' } },
      ],
      next: { done: next, down: "Why", failed: "Why", checkFailed: "Why" },
    });
    const m = asked(
      [
        agent("One", "Two"),
        agent("Two", "ended"),
        {
          ...decision(
            "Why",
            [
              branch("trackerDown", 'has(vars.cause) && vars.cause == "tracker"', {
                cause: "tracker",
              }),
              branch("stepFailed", "true", { cause: "" }),
            ],
            { trackerDown: "downEnd", stepFailed: "failedEnd" },
          ),
          reads: ["cause?"],
        },
      ],
      ["ended", "downEnd", "failedEnd"],
    );
    m.roles.push({ id: "worker", kind: "agent", description: "Works.", src: SRC });
    m.processes[0].cells?.push({
      name: "cause",
      kind: "var",
      schema: { type: "string" },
      description: "What stopped the work.",
    });
    const out = await compiled(m);
    expect(out.problems).toEqual([]);
    const went = Object.values(out.paths).flatMap((p) => p.route ?? []);
    for (const hop of ["One:failed", "One:checkFailed", "Two:failed", "Two:checkFailed"])
      expect(went, hop).toContain(hop);
  });
});

describe("a decision on what the run counted", () => {
  it("gets a path for where the data leads, when the planned one goes elsewhere", async () => {
    // Count cannot be told how many there are: with kind b it is none, on every route through it
    const m = asked(
      [
        {
          id: "Count",
          kind: "write",
          description: "Count them.",
          outcome: "size holds how many there are.",
          src: SRC,
          reads: ["kind"],
          writes: ["size"],
          set: { size: 'vars.kind == "a" ? 1 : 0' },
          event: "counted",
          next: { counted: "Any" },
        },
        {
          ...decision(
            "Any",
            [branch("some", "vars.size > 0", { size: 1 }), branch("none", "true", { size: 0 })],
            { some: "ended", none: "noneEnd" },
          ),
          reads: ["size"],
        },
      ],
      ["ended", "noneEnd"],
    );
    m.processes[0].cells!.push({
      name: "size",
      kind: "var",
      schema: { type: "integer" },
      description: "How many.",
    });
    const field = m.processes[0].steps[0].form!.fields![0];
    field.example = "b";
    const out = await compiled(m);
    const expects = Object.values(out.paths).map((p) => p.expect);
    expect(expects).toContain("noneEnd");
  });
});

describe("a form that confirms a value from a list", () => {
  /** Ask names the kind; Confirm shows it filled in and takes it or another; Second reads it. */
  const confirmed = () => {
    const m = asked([], ["ended", "aEnd", "cEnd"], {
      next: { asked: "Confirm", stopped: "stopped" },
    });
    const [ask] = m.processes[0].steps;
    m.processes[0].steps.push(
      {
        ...ask,
        id: "Confirm",
        description: "Confirm the kind.",
        reads: ["kind"],
        form: { ...ask.form!, defaults: { kind: "vars.kind" } },
        answers: [
          {
            event: "tookA",
            description: "It is a.",
            when: { kind: "a" },
            set: { kind: "answer.kind" },
          },
          {
            event: "tookOther",
            description: "It is another.",
            when: { kind: ["b", "c", "d"] },
            set: { kind: "answer.kind" },
          },
          { event: "stopped", declined: true, description: "The asker stopped." },
        ],
        next: { tookA: "Note", tookOther: "Second", stopped: "stopped" },
      },
      decision("Note", [branch("noted", "true", { kind: "a" })], { noted: "Second" }),
      decision(
        "Second",
        [branch("isA", 'vars.kind == "a"', { kind: "a" }), branch("isC", "true", { kind: "c" })],
        { isA: "aEnd", isC: "cEnd" },
      ),
    );
    return m;
  };

  it("is answered from the list, never with an edited value, along the answers that give it", async () => {
    const m = confirmed();
    m.processes[0].ends = m.processes[0].ends.filter((e) => e.event !== "ended");
    const out = await compiled(m);
    expect(out.problems).toEqual([]);
    expect(out.notes.filter((n) => /dropped/.test(n))).toEqual([]);
    const to = (e: string) => Object.values(out.paths).filter((p) => p.expect === e);
    expect(to("aEnd")[0]?.route).toContain("Note:noted");
    expect(to("cEnd")[0]?.route).toContain("Confirm:tookOther");
  });
});

describe("a value the asker may leave out", () => {
  const optional = (enumOf?: string[]) => ({
    type: "string",
    required: false,
    description: "The kind, if known.",
    ...(enumOf ? { enum: enumOf } : {}),
    example: "a",
  });

  it("reaches the branch for a blank, the field left out of the answer", async () => {
    const m = asked(
      [
        decision(
          "Known",
          [
            branch("known", 'vars.kind != ""', { kind: "a" }),
            branch("blank", "true", { kind: "" }),
          ],
          { known: "ended", blank: "blankEnd" },
        ),
      ],
      ["ended", "blankEnd"],
    );
    m.processes[0].cells![0].schema = { type: "string" };
    m.processes[0].steps[0].form!.fields = [{ name: "kind", ...optional(["a", "b"]) }] as never;
    const out = await compiled(m);
    expect(out.problems).toEqual([]);
    const blank = Object.values(out.paths).find((p) => p.expect === "blankEnd");
    expect(blank?.answers[0].value).toEqual({});
    expect(blank?.vars.kind).toBe("");
  });

  it("is chosen again after a decision whose own cells the route does not know", async () => {
    // First sets a cell from one its example leaves out: which rule holds is still known
    const first = decision(
      "First",
      [
        branch("isD", 'vars.kind == "d"', { kind: "d" }),
        { ...branch("other", "true", { kind: "a" }), set: { size: "int(vars.count) + 1" } },
      ],
      { isD: "ended", other: "Second" },
    );
    const m = asked(
      [
        { ...first, reads: ["kind", "count"], writes: ["size"] },
        decision(
          "Second",
          [branch("isA", 'vars.kind == "a"', { kind: "a" }), branch("isB", "true", { kind: "b" })],
          { isA: "ended", isB: "bEnd" },
        ),
      ],
      ["ended", "bEnd"],
    );
    for (const name of ["count", "size"])
      m.processes[0].cells!.push({
        name,
        kind: "var",
        schema: { type: "integer" },
        description: `The ${name}.`,
      });
    const ask = m.processes[0].steps[0];
    ask.writes = ["kind", "count"];
    ask.answers![0].set = { kind: "answer.kind", count: "3" };
    const out = await compiled(m);
    expect(out.problems).toEqual([]);
    expect(Object.values(out.paths).map((p) => p.expect)).toContain("bEnd");
  });
});

describe("an event no path sends", () => {
  it("is reported with what stopped the paths made for it", async () => {
    // Second's isB needs a kind First has already told apart
    const out = await compiled(
      asked(
        [
          decision(
            "First",
            [
              branch("isA", 'vars.kind == "a"', { kind: "a" }),
              branch("other", "true", { kind: "c" }),
            ],
            { isA: "ended", other: "Second" },
          ),
          decision(
            "Second",
            [
              branch("isB", 'vars.kind == "a"', { kind: "a" }),
              branch("isC", "true", { kind: "c" }),
            ],
            { isB: "ended", isC: "cEnd" },
          ),
        ],
        ["ended", "cEnd"],
      ),
    );
    const cover = out.read("logs/compile.json").data.find((d: string) => /^COVER .*Second/.test(d));
    expect(cover).toMatch(/no generated path sends ended/);
    expect(cover).toMatch(/no way there whose decisions agree/);
  });
});

describe("one event sent two ways", () => {
  it("gets a path for each: the answer, the decline and the deadline", async () => {
    const m = asked([], ["done", "refused"], { next: { asked: "Approve", stopped: "stopped" } });
    m.processes[0].steps.push({
      id: "Approve",
      kind: "form",
      role: "asker",
      description: "Approve it.",
      outcome: "It is approved or not.",
      src: SRC,
      form: { kind: "approval", message: "Approve?" },
      answers: [
        { event: "done", description: "Approved.", when: { decision: "approve" } },
        { event: "refused", description: "Refused.", when: { decision: "reject" } },
        { event: "refused", declined: true, description: "Declined." },
      ],
      deadline: { after: "2d", event: "late", description: "Two days passed." },
      next: { done: "done", refused: "refused", late: "refused" },
    });
    const out = await compiled(m);
    expect(out.problems).toEqual([]);
    const last = Object.values(out.paths)
      .filter((p) => p.expect === "refused")
      .map((p) =>
        p.answers
          .slice(1)
          .map((a: Record<string, unknown>) => ("value" in a ? "answer" : "decline")),
      );
    expect(last.sort()).toEqual([[], ["answer"], ["decline"]]);
  });
});

describe("two decisions on one value, each splitting it its own way", () => {
  it("get a path for the value between, which takes the default of both", async () => {
    const out = await compiled(
      asked(
        [
          decision(
            "Who",
            [
              branch("lead", 'vars.kind == "a"', { kind: "a" }),
              branch("anyone", "true", { kind: "d" }),
            ],
            { lead: "After", anyone: "After" },
          ),
          decision(
            "After",
            [
              branch("skipped", 'vars.kind == "d"', { kind: "d" }),
              branch("noted", "true", { kind: "a" }),
            ],
            { skipped: "skippedEnd", noted: "notedEnd" },
          ),
        ],
        ["skippedEnd", "notedEnd"],
      ),
    );
    const routes = Object.values(out.paths).map((p) => (p.route ?? []).join(" "));
    expect(routes.some((r) => /Who:anyone After:notedEnd/.test(r))).toBe(true);
  });
});

describe("two people asked in turn, each by a time", () => {
  it("get a path where neither answers", async () => {
    const page = (id: string, late: string, to: string): Step =>
      ({
        ...asked([], [], {}).processes[0].steps[0],
        id,
        answers: [
          {
            event: `${id.toLowerCase()}Asked`,
            description: "Named.",
            set: { kind: "answer.kind" },
          },
          { event: "stopped", declined: true, description: "Stopped." },
        ],
        deadline: { after: "15m", event: late, description: "Nobody answered.", src: SRC },
        next: { [`${id.toLowerCase()}Asked`]: "ended", stopped: "stopped", [late]: to },
      }) as Step;
    const m = asked([page("Backup", "backupLate", "missed")], ["ended", "missed"]);
    m.processes[0].steps[0] = page("Ask", "askLate", "Backup");
    const out = await compiled(m);
    expect(out.problems).toEqual([]);
    const routes = Object.values(out.paths).map((p) => (p.route ?? []).join(" "));
    expect(routes.some((r) => /Ask:askLate Backup:missed/.test(r))).toBe(true);
  });
});

describe("a form several roles may answer", () => {
  it("is addressed to each of them", async () => {
    const m = asked([], ["ended"], {
      also: ["deputy"],
      next: { asked: "ended", stopped: "stopped" },
    });
    m.roles.push({ id: "deputy", kind: "person", description: "Stands in.", src: SRC });
    const out = await compiled(m);
    expect(out.problems).toEqual([]);
    const chart = out.read("processes/Request/process.fsm.json");
    expect(chart.states[0].asks.ask.addressee.roles).toEqual(["asker", "deputy"]);
    expect(chart.roles).toContain("deputy");
  });
});

describe("a needed answer left blank", () => {
  it("is asked for again on a path of its own", async () => {
    const m = asked([], ["ended"], {
      next: { asked: "ended", stopped: "stopped" },
      writes: ["kind"],
      form: {
        kind: "questions",
        message: "Which kind?",
        fields: [{ name: "kind", type: "string", description: "The kind." }],
      },
      answers: [
        {
          event: "asked",
          description: "The asker named it.",
          require: ["kind"],
          message: "Name the kind.",
          set: { kind: "answer.kind" },
        },
        { event: "stopped", declined: true, description: "The asker stopped." },
      ],
    });
    m.processes[0].cells = [
      { name: "kind", kind: "var", schema: { type: "string" }, description: "Its kind." },
    ];
    const out = await compiled(m);
    expect(out.problems).toEqual([]);
    const [again] = Object.entries(out.paths).filter(([n]) => n.endsWith("-asked-again"));
    expect(again[1].route).toEqual(["Ask:reask", "Ask:ended"]);
    expect(again[1].answers.map((a: { value: { kind: string } }) => a.value.kind.trim())).toEqual([
      "",
      expect.stringMatching(/./),
    ]);
  });
});

describe("a form a step leads to with a reason", () => {
  const model = (message: string) => {
    const m = asked(
      [
        decision(
          "Check",
          [
            {
              ...branch("unknown", 'vars.kind == "d"', { kind: "d" }),
              reason: '"No kind " + vars.kind',
            },
            branch("fine", "true", { kind: "a" }),
          ],
          { unknown: "Ask", fine: "ended" },
        ),
      ],
      ["ended"],
    );
    const form = m.processes[0].steps[0].form;
    if (form) form.message = message;
    return m;
  };
  const shown = async (message: string) => {
    const out = await compiled(model(message));
    expect(out.problems).toEqual([]);
    return out.read("processes/Request/process.fsm.json").states[0].asks.ask.message;
  };

  it("shows it", async () => {
    expect(await shown("Which kind?")).toContain("state.reason");
  });

  it("does not show it twice", async () => {
    // biome-ignore lint/suspicious/noTemplateCurlyInString: a model's template
    const own = "Which kind? ${state.reason}";
    expect((await shown(own)).match(/state\.reason/g)).toHaveLength(1);
  });
});

describe("a review two answers send round", () => {
  const model = () => {
    const m = asked(
      [
        {
          id: "Review",
          kind: "form",
          role: "asker",
          description: "Review the request.",
          outcome: "The review's decision is known.",
          src: SRC,
          reads: ["kind"],
          form: { kind: "approval", message: "Is it right?" },
          answers: [
            { event: "accepted", description: "It is right.", when: { decision: "approve" } },
            { event: "changes", description: "It is not.", when: { decision: "reject" } },
            { event: "changes", declined: true, description: "It is not worth an answer." },
          ],
          next: { accepted: "ended", changes: "Ask", tooMany: "gaveUp" },
        } as Step,
      ],
      ["ended", "gaveUp"],
    );
    m.processes[0].steps[0].next.asked = "Review";
    m.processes[0].loops = [
      {
        id: "rounds",
        step: "Review",
        event: "changes",
        bound: 1,
        exhausted: { event: "tooMany", description: "Asked for changes once already." },
        src: SRC,
      },
    ];
    return m;
  };

  it("counts both, and stops at the bound by either", async () => {
    const out = await compiled(model());
    expect(out.problems).toEqual([]);
    const table = out.read("processes/Request/process.fsm.json").states[1].events;
    const sent = table.filter((r: { event: string }) => r.event !== "ended");
    // the bound's own end takes the end's name
    expect(sent.map((r: { event: string }) => r.event)).toEqual([
      "gaveUp",
      "changes",
      "gaveUp",
      "changes",
    ]);
    for (const r of sent) expect(r.when).toContain("rounds");
  });

  it("goes the way its trial names", async () => {
    const m = model();
    m.processes[0].trial = { Review: "changes" };
    const out = await compiled(m);
    expect(out.problems).toEqual([]);
    expect(out.paths["as-given"].answers.map((a: { value: object }) => a.value)).toEqual([
      expect.objectContaining({ kind: expect.any(String) }),
      expect.objectContaining({ decision: "reject" }),
      expect.objectContaining({ kind: expect.any(String) }),
      { decision: "approve" },
    ]);
  });

  it("ends where the first answers alone would go round for ever", () => {
    const p = {
      name: "Grilling",
      steps: [
        {
          id: "Grill",
          kind: "agent",
          outcomes: [{ event: "asks" }, { event: "shaped" }],
          next: { asks: "Answer", shaped: "done" },
        },
        {
          id: "Answer",
          kind: "form",
          form: { kind: "questions", message: "?", fields: [] },
          answers: [{ event: "answered" }, { event: "stopped", declined: true }],
          next: { answered: "Grill", stopped: "off" },
        },
      ],
      ends: [{ event: "done" }, { event: "off" }],
    } as never;
    const way = asGivenRoute(p, {})?.hops.map((h) => `${h.e.step}:${h.e.event}`);
    expect(way).toEqual(["Grill:asks", "Answer:answered", "Grill:shaped"]);
  });

  it("refuses a trial event the step does not send", () => {
    const m = model();
    m.processes[0].trial = { Review: "lost" };
    expect(modelProblems(m).join()).toMatch(/trial sends lost/);
  });
});
