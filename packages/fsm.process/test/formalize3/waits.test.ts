// A wait with no one to answer (kind `wait`) and a cancel allowed at any point (`cancel` on a
// process), which the compiler places on every leaf that waits.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { completeness } from "../../docs/from-description-to-run/formalize3/compiler/completeness.ts";
import {
  type Model,
  modelProblems,
} from "../../docs/from-description-to-run/formalize3/compiler/model.ts";
import {
  shortened,
  timerFaults,
  timersOf,
} from "../../docs/from-description-to-run/formalize3/compiler/short.ts";
import { type Compiled, compiled, dropCache, leaf } from "./helpers.ts";

afterAll(dropCache);

/** A leave request: asked, approved by the manager in two days, waited for, then each day logged. */
function leave(): Model {
  return {
    title: "Leave request",
    roles: [
      { id: "asker", kind: "person", description: "Asks for leave.", starts: true, src: "someone" },
      { id: "manager", kind: "person", description: "Approves leave.", src: "the manager" },
    ],
    processes: [
      {
        name: "Leave",
        description: "Settle a leave request.",
        outcome: "The leave is logged, refused or withdrawn.",
        cells: [
          {
            name: "days",
            kind: "var",
            schema: { type: "integer" },
            description: "The days asked for.",
            result: true,
          },
        ],
        steps: [
          {
            id: "Ask",
            kind: "form",
            role: "asker",
            description: "Say how many days.",
            outcome: "days holds the number asked for.",
            src: "someone asks for days off",
            writes: ["days"],
            form: {
              kind: "questions",
              message: "How many days?",
              fields: [{ name: "days", type: "integer", description: "The days." }],
            },
            answers: [
              {
                event: "asked",
                description: "The asker named the days.",
                set: { days: "answer.days" },
              },
              {
                event: "withdrawn",
                declined: true,
                description: "The asker withdrew the request.",
              },
            ],
            next: { asked: "Approve", withdrawn: "withdrawn" },
          },
          {
            id: "Approve",
            kind: "form",
            role: "manager",
            description: "Approve or refuse the days.",
            outcome: "The manager decided.",
            src: "the manager approves within two days, else it lapses",
            reads: ["days"],
            form: {
              kind: "questions",
              message: "Approve ${string(vars.days)} days?",
              fields: [
                {
                  name: "verdict",
                  type: "string",
                  enum: ["yes", "no"],
                  description: "The verdict.",
                },
                { name: "why", type: "string", required: false, description: "Why not." },
              ],
            },
            answers: [
              { event: "approved", description: "The manager approved.", when: { verdict: "yes" } },
              {
                event: "refused",
                description: "The manager refused.",
                when: { verdict: "no" },
                require: ["why"],
                message: "Say why not.",
              },
              { event: "refused", declined: true, description: "The manager declined." },
            ],
            deadline: { after: "2d", event: "lapsed", description: "Two days passed." },
            next: { approved: "Rest", refused: "refused", lapsed: "lapsed" },
          },
          {
            id: "Rest",
            kind: "wait",
            description: "Wait a day for the calendar.",
            outcome: "A day passed since the approval.",
            src: "after a day it is logged",
            wait: { after: "1d", event: "rested", description: "A day passed." },
            next: { rested: "Log" },
          },
          {
            id: "Log",
            kind: "write",
            description: "Log the leave.",
            outcome: "leave.md holds the days.",
            src: "it is logged",
            reads: ["days"],
            files: [{ path: "leave.md", content: "# Leave\n\nDays: ${string(vars.days)}\n" }],
            event: "logged",
            next: { logged: "logged" },
          },
        ],
        ends: [
          { event: "logged", description: "The leave is logged.", src: "it is logged" },
          {
            event: "refused",
            description: "The leave is refused.",
            success: false,
            src: "refused",
          },
          { event: "lapsed", description: "Nobody decided.", success: false, src: "two days" },
          {
            event: "withdrawn",
            description: "The asker withdrew.",
            success: false,
            src: "withdraw at any time",
          },
        ],
      },
    ],
  };
}

function withFile(m: Model): Model {
  m.processes[0].cells?.push({ name: "leave.md", kind: "file", description: "The log." });
  return m;
}

const CANCEL = {
  role: "asker",
  event: "withdrawn",
  description: "The asker withdrew the request.",
  src: "the asker may withdraw at any time",
};

describe("a wait step", () => {
  let out: Compiled;
  beforeAll(async () => {
    out = await compiled(withFile(leave()));
  });

  it("is a leaf with a timer and no form", () => {
    expect(out.problems).toEqual([]);
    expect(out.validation.issues).toEqual([]);
    const rest = leaf(out.read("processes/Leave/process.fsm.json"), "Rest");
    expect(rest.after).toEqual({ "1d": "rested" });
    expect(rest.asks).toBeUndefined();
  });

  it("leaves no question about its time at the step it leads to", () => {
    const m = withFile(leave());
    const [, approve, rest] = m.processes[0].steps;
    const untimed = (x: Model) => completeness(x).filter((i) => i.rule === "wait-untimed").length;
    delete approve.deadline;
    approve.src = "within two days the manager approves";
    expect(untimed(m)).toBe(1);
    rest.src = "within two days the manager approves";
    expect(untimed(m)).toBe(0);
  });

  it("is passed by the paths that cross it, which a test copy shortens", () => {
    const logged = Object.values(out.paths).find((p) => p.expect === "logged");
    expect(logged?.route).toContain("Rest:rested");
    const { short } = out.read("logs/compile.json");
    expect(short.waits).toBe(true);
    // a form's deadline is short only for the paths where it passes
    expect(short.expiry.map((n: string) => out.paths[n].route)).toEqual([
      ["Ask:asked", "Approve:lapsed"],
    ]);
  });

  it("asks when a step waits for a time the model does not know", () => {
    const m = withFile(leave());
    const rest = m.processes[0].steps[2];
    rest.wait = { at: "nowhere", event: "rested", description: "The day came." };
    expect(modelProblems(m)).toContain(
      "Leave/Rest: waits until nowhere, which is no cell or parameter",
    );
    rest.wait = { event: "rested", description: "The day came." };
    expect(modelProblems(m)).toContain("Leave/Rest: a wait needs after or at");
  });
});

describe("a test copy's timers", () => {
  const chart = {
    key: "P",
    states: [
      { key: "W", after: { "3d": "on" }, events: [{ event: "on", when: "false" }] },
      { key: "U", at: { due: "on" }, events: [{ event: "on", when: "false" }] },
      { key: "F", asks: { f: { kind: "approval" } }, after: { "2d": "late" }, events: [] },
      {
        key: "G",
        asks: { withdrawG: {} },
        after: { "2d": "on" },
        events: [{ event: "on", when: "false" }],
      },
    ],
  };
  it("shortens the pure waits, and the forms' deadlines only when asked", () => {
    const a = shortened(chart, false);
    expect(leaf(a, "W").after).toEqual({ "1500ms": "on" });
    expect(leaf(a, "U")).toMatchObject({ after: { "1500ms": "on" } });
    expect(leaf(a, "U").at).toBeUndefined();
    expect(leaf(a, "G").after).toEqual({ "1500ms": "on" });
    expect(leaf(a, "F").after).toEqual({ "2d": "late" });
    expect(leaf(shortened(chart, true), "F").after).toEqual({ "1500ms": "late" });
    expect(leaf(chart, "W").after).toEqual({ "3d": "on" });
  });
  it("tells a timer that is not the model's: no path would, on copies whose timers pass at once", async () => {
    const m = leave();
    const lib = (await compiled(m)).read("processes/Leave/process.fsm.json");
    expect(timerFaults(timersOf(m), { Leave: lib })).toEqual([]);
    leaf(lib, "Approve").after = { "3d": "x" };
    expect(timerFaults(timersOf(m), { Leave: lib })).toEqual([
      expect.stringMatching(/^TIMER Leave\/Approve waits after 3d, the model says after 2d$/),
    ]);
  });
});

/** The manager approves only where the days asked for allow it. */
const refusing = (message?: string) => {
  const m = leave();
  const yes = m.processes[0].steps[1].answers!.find((a) => a.event === "approved")!;
  yes.when = 'answer.verdict == "yes" && vars.days > 0';
  delete yes.require;
  if (message) yes.message = message;
  else delete yes.message;
  return m;
};

describe("an answer refused for what is known elsewhere", () => {
  const about = (m: Model) => completeness(m).filter((i) => i.rule === "answer-message");

  it("is a finding until the answer says what is wrong", () => {
    expect(about(refusing()).map((i) => i.text)).toEqual([
      expect.stringMatching(/by what days holds/),
    ]);
    expect(about(refusing("Ask for at least one day."))).toEqual([]);
  });

  it("does not tell the person to fill in what they filled in", async () => {
    const chart = (await compiled(refusing())).read("processes/Leave/process.fsm.json");
    const rule = leaf(chart, "Approve").events.find(
      (r: { event: string }) => r.event === "approved",
    );
    expect(rule.message).toMatch(/^This answer does not fit what is known so far: /);
  });
});

describe("a form that refuses what an earlier step left out", () => {
  /** Who asks may leave out why, and the approval then takes no yes: it sends the request back. */
  const lacking = () => {
    const m = refusing("Say why you ask.");
    const [ask, approve] = m.processes[0].steps;
    m.processes[0].cells?.push({
      name: "why",
      kind: "var",
      schema: { type: "string" },
      description: "Why the days are asked for.",
    });
    ask.writes = ["days", "why"];
    ask.form!.fields!.push({
      name: "why",
      type: "string",
      required: false,
      description: "Why.",
      example: "A wedding.",
    });
    ask.answers![0].set = { days: "answer.days", why: 'has(answer.why) ? answer.why : ""' };
    approve.reads = ["days", "why"];
    approve.answers!.find((a) => a.event === "approved")!.when =
      'answer.verdict == "yes" && vars.why != ""';
    delete approve.deadline;
    // turning it down sends it back
    const no = approve.answers!.find((a) => a.event === "refused" && !a.declined)!;
    no.event = "returned";
    approve.next = { ...approve.next, returned: "Ask" };
    return m;
  };

  it("has a path that leaves it out, is sent back, and goes on once it is there", async () => {
    const o = await compiled(lacking());
    expect(o.problems).toEqual([]);
    const path = o.paths["ask-asked-sets-2-sent-back"] ?? o.paths["ask-asked-sets-sent-back"];
    expect(path?.route.slice(0, 4)).toEqual([
      "Ask:asked",
      "Approve:returned",
      "Ask:asked",
      "Approve:approved",
    ]);
    const asked = path.answers.filter((a: { request: string }) => a.request === "ask");
    expect(asked.map((a: { value: { why?: string } }) => !!a.value.why)).toEqual([false, true]);
  });

  it("goes round by another form that writes the same", async () => {
    const m = lacking();
    const [ask, approve] = m.processes[0].steps;
    m.processes[0].steps.push({ ...structuredClone(ask), id: "Complete" });
    approve.next.returned = "Complete";
    const o = await compiled(m);
    expect(o.problems).toEqual([]);
    const [, path] = Object.entries(o.paths).find(([name]) => name.endsWith("-sent-back")) ?? [];
    expect(path?.route.slice(0, 4)).toEqual([
      "Ask:asked",
      "Approve:returned",
      "Complete:asked",
      "Approve:approved",
    ]);
    // and the run then ends well
    const end = m.processes[0].ends.find((e) => e.event === path?.expect);
    expect(end).toBeDefined();
    expect(end?.success).not.toBe(false);
  });
});

describe("a cancel at any point", () => {
  let out: Compiled;
  beforeAll(async () => {
    const m = withFile(leave());
    m.processes[0].cancel = CANCEL;
    out = await compiled(m);
  });
  const at = (key: string) => leaf(out.read("processes/Leave/process.fsm.json"), key);

  it("opens a withdraw form on every leaf that waits, except the canceller's own form", () => {
    expect(out.problems).toEqual([]);
    expect(out.validation.issues).toEqual([]);
    expect(Object.keys(at("Approve").asks)).toEqual(["approve", "withdrawApprove"]);
    expect(Object.keys(at("Rest").asks)).toEqual(["withdrawRest"]);
    expect(at("Rest").asks.withdrawRest.addressee).toEqual({ roles: ["asker"] });
    expect(Object.keys(at("Ask").asks)).toEqual(["ask"]);
    expect(at("Log").asks).toBeUndefined();
  });

  it("offers it as a form that takes no decline, so the offer stands while the step works", () => {
    expect(at("Approve").asks.withdrawApprove.declinable).toBe(false);
    expect(at("Rest").asks.withdrawRest.declinable).toBe(false);
    expect(at("Approve").asks.approve.declinable).toBeUndefined();
  });

  it("still asks an unfinished answer again while the withdraw form stays open", () => {
    // the engine's own re-ask waits for every form of the leaf, so the table sends it itself
    const last = at("Approve").events.at(-1);
    expect(last).toMatchObject({
      event: "reask",
      when: 'forms.approve.status == "answered"',
      reason: '"Say why not."',
    });
    expect(at("Rest").events.some((r: { event: string }) => r.event === "reask")).toBe(false);
  });

  it("generates a path withdrawing from each kind of leaf", () => {
    const withdrawn = Object.values(out.paths)
      .filter((p) => p.answers.some((a: { request: string }) => /^withdraw/.test(a.request)))
      .map((p) => p.route.at(-1));
    expect(withdrawn.sort()).toEqual(["Approve:withdrawn", "Rest:withdrawn"]);
  });

  it("cancels while children work, with a path that does it", async () => {
    const m = withFile(leave());
    const root = m.processes[0];
    root.cancel = CANCEL;
    root.cells?.push({
      name: "teams",
      kind: "var",
      schema: { type: "array", items: { type: "string" } },
      description: "The teams to tell.",
    });
    root.steps[0].answers![0].set = { days: "answer.days", teams: '["ops", "sales"]' };
    root.steps[0].writes = ["days", "teams"];
    root.steps[2] = {
      id: "Tell",
      kind: "spawn",
      description: "Have each team cover.",
      outcome: "Every team knows.",
      src: "each team is told",
      reads: ["teams"],
      spawn: {
        process: "Cover",
        forEach: "vars.teams",
        itemKey: "item",
        parameters: { team: "item" },
        join: { event: "told", description: "Every team knows.", ends: ["covered"] },
      },
      next: { told: "Log" },
    };
    root.steps[1].next.approved = "Tell";
    m.processes.push({
      name: "Cover",
      description: "Have a team cover the days.",
      outcome: "The team knows.",
      parameters: [{ name: "team", schema: { type: "string" }, description: "The team." }],
      steps: [
        {
          id: "Agree",
          kind: "form",
          role: "manager",
          description: "Say the team covers.",
          outcome: "The team knows.",
          src: "each team is told",
          reads: ["team"],
          form: { kind: "approval", message: "Does ${params.team} cover?" },
          answers: [
            { event: "covered", description: "The team was told." },
            { event: "covered", declined: true, description: "The team was told." },
          ],
          next: { covered: "covered" },
        },
      ],
      ends: [{ event: "covered", description: "The team knows.", src: "each team is told" }],
    });
    const o = await compiled(m);
    expect(o.problems).toEqual([]);
    expect(o.validation.issues).toEqual([]);
    const path = Object.values(o.paths).find((p) => p.route.at(-1) === "Tell:withdrawn");
    expect(path?.expect).toBe("withdrawn");

    // steps after the cancel with children of their own: numbered after those the cancel stopped
    root.cancel = { ...CANCEL, event: "cancelAsked", next: "Untell" };
    root.steps.push({
      ...structuredClone(root.steps[2]),
      id: "Untell",
      reads: ["teams?"],
      next: { told: "withdrawn" },
    });
    Object.assign(root.steps.at(-1)!.spawn!, {
      forEach: '"teams" in vars ? vars.teams : ["ops", "sales"]',
    });
    const after = await compiled(m);
    expect(after.problems).toEqual([]);
    const undone = Object.values(after.paths).find((p) => p.route.includes("Tell:cancelAsked"));
    const asked = undone?.answers.map((a: { request: string }) => a.request);
    expect(asked.slice(-2)).toEqual(["root.3/Agree/agree", "root.4/Agree/agree"]);
  });

  it("stops being offered from the step it names", async () => {
    const m = withFile(leave());
    m.processes[0].cancel = { ...CANCEL, before: "Rest" };
    const o = await compiled(m);
    const chart = o.read("processes/Leave/process.fsm.json");
    expect(Object.keys(leaf(chart, "Approve").asks)).toContain("withdrawApprove");
    expect(leaf(chart, "Rest").asks).toBeUndefined();
  });

  it("settles the completeness question about cancelling", () => {
    const m = withFile(leave());
    m.processes[0].ends[3].src = "the asker may withdraw at any time";
    const rules = (x: Model) => completeness(x).map((i) => i.rule);
    expect(rules(m)).toContain("cancel-anytime");
    m.processes[0].cancel = CANCEL;
    expect(rules(m)).not.toContain("cancel-anytime");
  });

  it("is refused with a role, an end or a step the model does not have", () => {
    const m = withFile(leave());
    m.processes[0].cancel = { ...CANCEL, role: "boss", event: "gone", before: "Nowhere" };
    expect(modelProblems(m)).toEqual([
      "Leave: cancel's role boss is not in roles",
      "Leave: cancel sends gone, which is no end of Leave: name the end it stops at, or give the step that follows it as `next`",
      "Leave: cancel is offered before Nowhere, which is no step or phase",
    ]);
  });

  /** The manager is told of a cancel once the leave was approved; the file is closed in any case. */
  const closing = (): Model => {
    const m = withFile(leave());
    const p = m.processes[0];
    p.cells?.push(
      {
        name: "approved",
        kind: "var",
        schema: { type: "boolean" },
        description: "Whether the manager approved it.",
      },
      { name: "closing.md", kind: "file", description: "Why the request was closed." },
    );
    const approve = p.steps.find((s) => s.id === "Approve")!;
    const yes = approve.answers!.find((a) => a.event === "approved")!;
    yes.set = { ...yes.set, approved: "true" };
    p.cancel = { ...CANCEL, event: "cancelAsked", next: "Known" };
    // the asker's own form takes it as its decline
    const ask = p.steps[0];
    ask.answers!.find((a) => a.declined)!.event = "cancelAsked";
    ask.next = { asked: "Approve", cancelAsked: "Known" };
    const src = "a withdrawn request is closed, and the manager told where it was approved";
    p.steps.push(
      {
        id: "Known",
        kind: "decision",
        description: "Whether the manager must be told.",
        outcome: "Known: the request was approved before it was withdrawn.",
        src,
        reads: ["approved?"],
        branches: [
          {
            event: "toTell",
            description: "It was approved.",
            when: "has(vars.approved) && vars.approved",
            example: { approved: true },
          },
          { event: "nobodyToTell", description: "It was not approved yet.", when: "true" },
        ],
        next: { toTell: "TellManager", nobodyToTell: "Close" },
      },
      {
        id: "TellManager",
        kind: "form",
        role: "manager",
        description: "Read that the leave is withdrawn.",
        outcome: "The manager knows.",
        src,
        reads: ["days"],
        form: { kind: "approval", message: "The leave of ${vars.days} days is withdrawn." },
        answers: [
          { event: "seen", description: "The manager read it." },
          { event: "seen", declined: true, description: "The manager put it away." },
        ],
        next: { seen: "Close" },
      },
      {
        id: "Close",
        kind: "write",
        description: "Close the request.",
        outcome: "closing.md says the request is withdrawn.",
        src,
        writes: ["closing.md"],
        files: [{ path: "closing.md", content: "# Closed\n\nThe asker withdrew the request.\n" }],
        event: "closed",
        eventDescription: "The request is closed.",
        next: { closed: "withdrawn" },
      },
    );
    return m;
  };

  it("is followed by the steps it names, which offer it no more", async () => {
    const m = closing();
    expect(modelProblems(m)).toEqual([]);
    const o = await compiled(m);
    expect(o.problems).toEqual([]);
    expect(o.validation.issues).toEqual([]);
    const chart = o.read("processes/Leave/process.fsm.json");
    expect(Object.keys(leaf(chart, "Approve").asks)).toContain("withdrawApprove");
    expect(Object.keys(leaf(chart, "Ask").asks)).toEqual(["ask"]);
    expect(Object.keys(leaf(chart, "TellManager").asks)).toEqual(["tellManager"]);
    const after = Object.values(o.paths)
      .filter((p) => p.route?.some((x: string) => x.endsWith(":cancelAsked")))
      .map((p) => [
        p.route.slice(p.route.findIndex((x: string) => x.endsWith(":cancelAsked"))),
        p.expect,
      ]);
    // one path for each kind of step it is asked from, and the asker's own decline
    expect(after).toHaveLength(3);
    // before the approval nobody is told, after it the manager is; both close the file
    expect(after).toContainEqual([
      ["Approve:cancelAsked", "Known:nobodyToTell", "Close:withdrawn"],
      "withdrawn",
    ]);
    expect(after).toContainEqual([
      ["Rest:cancelAsked", "Known:toTell", "TellManager:seen", "Close:withdrawn"],
      "withdrawn",
    ]);
  });

  it("is refused where what follows is no step, or its event is an end's name", () => {
    const m = closing();
    Object.assign(m.processes[0].cancel!, { event: "withdrawn", next: "Nowhere" });
    expect(modelProblems(m).filter((x) => /cancel/.test(x))).toEqual([
      "Leave: cancel goes on to Nowhere, which is no step or phase",
      "Leave: cancel sends withdrawn, the name of an end, but goes on to Nowhere: name what the person did (cancelAsked)",
    ]);
  });
});
