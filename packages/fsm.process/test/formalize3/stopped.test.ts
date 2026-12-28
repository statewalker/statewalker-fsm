// What a process knows when an agent ended with no accepted answer: its own words for it, and no refused value.
import { afterAll, describe, expect, it } from "vitest";
import { completeness } from "../../docs/from-description-to-run/formalize3/compiler/completeness.ts";
import {
  type Model,
  modelProblems,
  type Step,
  spreadStops,
  stopProblems,
} from "../../docs/from-description-to-run/formalize3/compiler/model.ts";
import { compiled, dropCache, leaf, talkModel } from "./helpers.ts";

afterAll(dropCache);

const stepIn = (m: Model, id: string): Step => {
  const s = m.processes.flatMap((p) => p.steps).find((x) => x.id === id);
  if (!s) throw new Error(`no step ${id}`);
  return s;
};
const text = (name: string) => ({
  name,
  kind: "var" as const,
  schema: { type: "string" },
  description: `The ${name}.`,
});
/** The talk example without its own way to tell of a stop. */
const silentTalk = (): Model => {
  const m = talkModel();
  const p = m.processes[0];
  delete p.stops;
  p.steps = p.steps.filter((s) => s.id !== "Tell");
  for (const s of p.steps) {
    for (const ev of ["failed", "checkFailed"]) if (s.next[ev] === "Tell") delete s.next[ev];
    if (s.kind === "agent") delete s.failures;
  }
  p.cells = p.cells?.filter((c) => !c.name.startsWith("stopped"));
  p.ends = p.ends.filter((e) => e.event !== "workStopped");
  return m;
};
/** The engine's reason, without the words a rule has for the agent: the compiler's, and Draft's own message. */
const why =
  '(state.reason.startsWith("First see that ") || state.reason.startsWith("Return event ") || state.reason.startsWith("blurb.md needs a last line `Level: <level>` with the level y") ? "its answers did not pass the check" : state.reason)';
/** The talk example whose blurb writer may stop: a file then says so, and the talk is declined. */
const stopping = (change: (m: Model) => void = () => {}) => {
  const m = silentTalk();
  const p = m.processes[0];
  p.cells?.push(text("stopped"), {
    name: "stopped.md",
    kind: "file",
    description: "Why the talk stopped.",
  });
  const draft = stepIn(m, "Draft");
  draft.next.checkFailed = "Tell";
  draft.failures = { checkFailed: { set: { stopped: '"Draft: " + state.reason' } } };
  p.steps.push({
    id: "Tell",
    kind: "write",
    description: "Tell the chair what stopped the talk.",
    outcome: "stopped.md says which step stopped.",
    src: "a talk nobody can write a blurb for is declined",
    reads: ["stopped"],
    writes: ["stopped.md"],
    files: [{ path: "stopped.md", content: `${"${vars.stopped}"}\n` }],
    event: "declined",
    eventDescription: "The handler wrote stopped.md.",
    next: { declined: "declined" },
  } as Step);
  change(m);
  return m;
};
const build = async (m: Model) => {
  expect(modelProblems(m)).toEqual([]);
  const out = await compiled(m);
  expect(out.problems).toEqual([]);
  expect(out.validation.issues).toEqual([]);
  return { out, at: (key: string) => leaf(out.read("processes/Talk/process.fsm.json"), key) };
};
const rules = (m: Model) => completeness(m).map((x) => x.id);

describe("an agent step that stops", () => {
  it("says in the model's words which step it was", async () => {
    const { at, out } = await build(stopping());
    expect(at("DraftCheckFailed").events).toEqual([
      expect.objectContaining({
        event: "draftCheckFailed",
        when: "true",
        set: { stopped: `"Draft: " + ${why}` },
      }),
    ]);
    const path = Object.values(out.paths).find((p) => p.route?.includes("Draft:checkFailed"));
    expect(path?.files?.["stopped.md"].join("\n")).toContain(
      "Draft: its answers did not pass the check",
    );
  });

  it("tells a value handed on in words, not as the rule computes it", async () => {
    const { at } = await build(
      stopping((m) => {
        stepIn(m, "Draft").failures!.checkFailed.set = {
          stopped: '"-"',
          reviewNotes: 'has(vars.reviewNotes) ? vars.reviewNotes : ""',
          level: 'has(vars.title) ? vars.title : "none"',
          question: '"a" + "b"',
        };
      }),
    );
    expect(at("DraftCheckFailed").outcome).toMatch(
      /^stopped is "-"; reviewNotes keeps its value, where there is one; level holds the value of title, where there is one; question is set: /,
    );
  });

  it("does not ask the agent for what only its stop sets", async () => {
    const { at } = await build(
      stopping((m) => {
        stepIn(m, "Draft").writes?.push("stopped");
      }),
    );
    const asked = at("Draft").outputs.variables.map((v: { name: string }) => v.name);
    expect(asked).toContain("level");
    expect(asked).not.toContain("stopped");
    expect(at("DraftCheckFailed").events[0].set).toHaveProperty("stopped");
  });

  it("does not tell a person what the agent should have returned", async () => {
    const { out } = await build(
      stopping((m) => {
        delete stepIn(m, "Draft").outcomes?.[0].message;
      }),
    );
    const path = Object.values(out.paths).find((p) => p.route?.includes("Draft:checkFailed"));
    expect(path?.files?.["stopped.md"].join("\n")).toContain(
      "Draft: its answers did not pass the check",
    );
  });

  it("goes through one state where both ways to stop do the same, whose outcome is a fact", async () => {
    const { at, out } = await build(
      stopping((m) => {
        const s = stepIn(m, "Draft");
        s.next.failed = "Tell";
        s.failures = { ...s.failures, failed: { ...s.failures!.checkFailed } };
      }),
    );
    expect(at("DraftFailed")).toBeUndefined();
    expect(at("DraftCheckFailed")).toBeUndefined();
    expect(at("DraftStopped").outcome).toBe("stopped says why: Draft gave no result.");
    // each way to stop still has its path
    const routes = Object.values(out.paths).map((p) => p.route?.join(" ") ?? "");
    for (const ev of ["failed", "checkFailed"])
      expect(routes.some((r) => r.includes(`Draft:${ev} DraftStopped:draftStopped`))).toBe(true);
  });

  it("is played each of its tries where the way back to a person goes round twice", async () => {
    const { out } = await build(
      stopping((m) => {
        const s = stepIn(m, "Draft");
        s.next.checkFailed = "Propose";
        s.next.failed = "Tell";
      }),
    );
    const rows = JSON.parse(out.files["processes/Talk/scripted/standins.json"]).Draft as {
      when?: { path?: string };
      attempt: number;
    }[];
    const by = new Map<string, number[]>();
    for (const r of rows)
      if (r.when?.path) by.set(r.when.path, [...(by.get(r.when.path) ?? []), r.attempt]);
    expect(Math.max(...[...by.values()].map((x) => x.length))).toBeGreaterThanOrEqual(6);
    for (const [path, tries] of by)
      expect([path, tries]).toEqual([path, tries.map((_, i) => i + 1)]);
  });

  it("may end the run there, saying so", async () => {
    const { at } = await build(
      stopping((m) => {
        const s = stepIn(m, "Draft");
        s.next.failed = "declined";
        s.failures = {
          ...s.failures,
          failed: { set: { stopped: '"The writer could not work."' } },
        };
      }),
    );
    expect(at("DraftFailed").events[0]).toMatchObject({
      event: "declined",
      set: { stopped: '"The writer could not work."' },
    });
  });

  it("names a way that is there, and reads no answer it does not have", () => {
    const m = stopping((x) => {
      stepIn(x, "Draft").failures = {
        failed: { set: { stopped: '"x"' } },
        checkFailed: { set: { stopped: "outputs.level" } },
      };
    });
    expect(modelProblems(m)).toEqual([
      "Talk/Draft: failures.failed has no next: say where the run goes on failed",
      "Talk/Draft: failures.checkFailed reads outputs: no answer was accepted; read vars or state.reason",
    ]);
  });
});

describe("a document an agent writes", () => {
  it("has headings or a check, or anything would pass", () => {
    const found = (m: Model) => rules(m).filter((x) => x.startsWith("file-unchecked"));
    const bare = (m: Model) => {
      const [o] = stepIn(m, "Draft").outcomes!;
      o.check = 'outputs.level != ""';
      delete o.message;
    };
    expect(found(talkModel())).toEqual([]);
    const m = talkModel();
    bare(m);
    expect(found(m)).toHaveLength(1);
    m.processes[0].cells!.find((c) => c.name === "blurb.md")!.headings = ["Blurb"];
    expect(found(m)).toEqual([]);
  });

  it("is a result of the root where the model exports it", async () => {
    const m = talkModel();
    m.processes[0].exports!.push({ name: "blurb.md", src: "a blurb for the programme" });
    const { out } = await build(m);
    const chart = out.read("processes/Talk/process.fsm.json");
    expect(JSON.stringify(chart.outputs)).toContain("blurb.md");
  });
});

describe("a value a check refused", () => {
  const readsLevel = (m: Model) => {
    const tell = stepIn(m, "Tell");
    tell.reads = ["stopped", "level?"];
    tell.files = [
      {
        path: "stopped.md",
        content: `${"${vars.stopped}"}\nLevel: ${'${has(vars.level) ? vars.level : ""}'}\n`,
      },
    ];
  };
  const told = (m: Model) => rules(m).filter((x) => x.startsWith("tells-by-absence"));
  const quiet = (m: Model) => {
    readsLevel(m);
    delete stepIn(m, "Draft").failures;
    stepIn(m, "Propose").answers?.[0].set &&
      Object.assign(stepIn(m, "Propose").answers?.[0].set ?? {}, { stopped: '"-"' });
  };
  it("is gone where a later step reads the cell: nothing was accepted", async () => {
    const { at } = await build(
      stopping((m) => {
        quiet(m);
        // Draft is visited once only
        stepIn(m, "Review").next.fixesNeeded = "Bios";
        delete m.processes[0].loops;
        m.processes[0].cells = m.processes[0].cells?.filter((c) => c.name !== "fixRounds");
        stepIn(m, "Review").next = { accepted: "Bios", fixesNeeded: "Bios" };
      }),
    );
    expect(at("StoppedTell").events[0]).toMatchObject({
      set: { level: '""' },
      reason: "state.reason",
    });
  });
  it("is not what the run gives its caller", async () => {
    const { at } = await build(
      stopping((m) => {
        const p = m.processes[0];
        p.ends.find((e) => e.event === "declined")!.outputs = ["level"];
        p.cells!.find((c) => c.name === "level")!.result = true;
      }),
    );
    expect(at("DraftCheckFailed").events[0].set.level).toContain("vars.acceptedLevel");
  });
  it("gives way to the one accepted before", async () => {
    const { at, out } = await build(stopping(quiet));
    expect(at("StoppedTell").events[0].set).toEqual({
      level: 'has(vars.acceptedLevel) ? vars.acceptedLevel : ""',
    });
    expect(at("Draft").events[0].set).toMatchObject({ acceptedLevel: "outputs.level" });
    // the compiler's own cells are no part of what a path says of the run
    expect(JSON.stringify(Object.values(out.paths).map((p) => p.vars))).not.toContain("accepted");
  });
  it("leaves a step's own words for its failure alone", async () => {
    const { at } = await build(stopping(readsLevel));
    expect(at("DraftCheckFailed").events[0].set).toMatchObject({
      stopped: `"Draft: " + ${why}`,
      level: 'has(vars.acceptedLevel) ? vars.acceptedLevel : ""',
    });
  });
  it("is no sign of how far the run came", () => {
    expect(told(stopping(readsLevel))).toEqual([]);
    const m = stopping((x) => {
      readsLevel(x);
      stepIn(x, "Tell").files = [
        { path: "stopped.md", content: '${has(vars.level) ? "Review" : "Draft"} stopped.' },
      ];
    });
    expect(told(m)).toEqual(["tells-by-absence:Talk/Draft.failures"]);
  });
});

describe("a step sent back", () => {
  it("must change what another step wrote since, not only its own last answer", async () => {
    const m = talkModel();
    stepIn(m, "Draft").next.drafted = "Sign";
    m.processes[0].phases?.[0].steps.push("Sign");
    m.processes[0].steps.push({
      id: "Sign",
      kind: "write",
      description: "Put the speaker's name under the blurb.",
      outcome: "blurb.md ends with the title.",
      src: "the blurb",
      reads: ["title", "blurb.md"],
      writes: ["blurb.md"],
      files: [{ path: "blurb.md", content: `${'${files["blurb.md"]}'}\n${"${vars.title}"}\n` }],
      event: "signed",
      eventDescription: "The handler wrote blurb.md.",
      next: { signed: "Review" },
    } as Step);
    const { at } = await build(m);
    const sent = '(("blurb.md" in files) ? files["blurb.md"] : "")';
    expect(at("Sign").events[0].set).toEqual({ sentDraft: sent });
    // keeping it makes no reader of the step
    expect(at("Draft").inputs.files).not.toContainEqual(
      expect.objectContaining({ required: true }),
    );
    expect(at("Draft").events[0].set).toEqual({ sentDraft: 'files["blurb.md"]' });
  });
});

describe("a step with two documents", () => {
  it("keeps each by itself: another step writes one of them", async () => {
    const m = talkModel();
    const p = m.processes[0];
    p.cells?.push({
      name: "slides.md",
      kind: "file",
      description: "The slides.",
      example: "# Slides\n\nOne slide per idea.\n",
    });
    const draft = stepIn(m, "Draft");
    draft.writes?.push("slides.md");
    draft.outcomes?.[0].requires?.push("slides.md");
    draft.next.drafted = "Trim";
    p.phases?.[0].steps.push("Trim");
    p.steps.push({
      id: "Trim",
      kind: "write",
      description: "Trim the slides.",
      outcome: "slides.md is short.",
      src: "the blurb",
      reads: ["title"],
      writes: ["slides.md"],
      files: [{ path: "slides.md", content: `# Slides\n\n${"${vars.title}"}\n` }],
      event: "trimmed",
      eventDescription: "The handler wrote slides.md.",
      next: { trimmed: "Review" },
    } as Step);
    const { at } = await build(m);
    expect(at("Draft").events[0].when).toContain(
      '!has(vars.sentDraft) || files["blurb.md"] != vars.sentDraft || !has(vars.sentDraft2) || files["slides.md"] != vars.sentDraft2',
    );
    expect(Object.keys(at("Trim").events[0].set)).toEqual(["sentDraft2"]);
  });
});

describe("a step sent back", () => {
  it("is told first that its file must be in its own folder", async () => {
    const { at } = await build(talkModel());
    const said = at("Draft").events[0].message;
    expect(said).toMatch(
      /^First see that blurb\.md.* is in your own working folder and not empty: a file written elsewhere/,
    );
  });
});

describe("a step that writes a second document only at times", () => {
  it("may change that one alone when it is sent back", async () => {
    const m = talkModel();
    m.processes[0].cells?.push({
      name: "handout.md",
      kind: "file",
      description: "The handout, where the talk has one.",
      example: "# Handout\n\nThe table, to take home.\n",
    });
    stepIn(m, "Draft").writes?.push("handout.md");
    const { at } = await build(m);
    const rule = at("Draft").events[0];
    // absent at both rounds, it is no change
    const handout = '(("handout.md" in files) ? files["handout.md"] : "")';
    expect(rule.when).toContain(
      `files["blurb.md"] != vars.sentDraft || !has(vars.sentDraft2) || ${handout} != vars.sentDraft2`,
    );
    expect(rule.set.sentDraft2).toBe(handout);
    expect(rule.message).toContain("must change blurb.md or handout.md");
  });
});

describe("an event of the engine", () => {
  it("is no name the writer can change", () => {
    const m = stopping((x) => {
      x.processes[0].ends.push({
        event: "failed",
        description: "The run failed.",
        success: false,
        src: "a talk nobody can write a blurb for is declined",
        outputs: [],
      });
      stepIn(x, "Draft").next.failed = "Tell";
    });
    expect(rules(m).filter((x) => x.startsWith("event-is-end-name"))).toEqual([]);
  });
});

describe("a value one outcome needs", () => {
  const prompt = async (change: (m: Model) => void) => {
    const m = talkModel();
    m.processes[0].cells?.push(text("rival"));
    const s = stepIn(m, "Review");
    s.writes?.push("rival");
    s.outcomes?.[1].requires?.push("rival");
    change(m);
    const out = await compiled(m);
    const file = Object.keys(out.files).find((f) => /Talk.*Review.*\.md$/.test(f));
    return out.files[file ?? ""].split("\n").find((l) => l.includes("`rival`")) ?? "";
  };
  it("is left out with the others, unless a step after them or the brief speaks of it", async () => {
    const only = "leave it out with any other event";
    expect(await prompt(() => {})).toContain(only);
    expect(
      await prompt((m) => {
        stepIn(m, "Assemble").reads?.push("rival?");
      }),
    ).not.toContain(only);
  });
});

describe("a list a person sent back", () => {
  it("must come back changed, and does on every path", async () => {
    const m = talkModel();
    const p = m.processes[0];
    p.cells?.push(
      {
        name: "slots",
        kind: "var",
        schema: {
          type: "array",
          items: {
            type: "object",
            properties: { id: { type: "string" }, what: { type: "string" } },
          },
        },
        description: "The parts of the talk.",
      },
      text("changes"),
    );
    p.steps.push(
      {
        id: "Plan",
        kind: "agent",
        role: stepIn(m, "Draft").role,
        description: "Plan the parts.",
        outcome: "The parts are listed.",
        src: "the talk",
        brief: "List the parts.",
        reads: ["title"],
        writes: ["slots"],
        outcomes: [
          {
            event: "planned",
            description: "The parts are listed.",
            requires: ["slots"],
            check:
              "outputs.slots.all(s, trim(s.of) == vars.title && outputs.slots.filter(t, normalize(t.what) == normalize(s.what)).size() == 1)",
            // (the longest text is the title, which the check compares: a round changes another)
            example: {
              slots: [{ id: "1", of: "Tables over triggers", what: "Say why tables win" }],
            },
          },
        ],
        next: { planned: "Agree" },
      } as Step,
      {
        id: "Agree",
        kind: "form",
        role: stepIn(m, "Chair").role,
        description: "Agree on the parts.",
        outcome: "The chair agreed.",
        src: "the talk",
        reads: ["slots"],
        form: {
          kind: "questions",
          message: '${join(vars.slots.map(x, x.what), "\\n")}',
          fields: [
            { name: "ok", type: "boolean", description: "Agree?" },
            { name: "changes", type: "string", required: false, description: "What to change." },
          ],
        },
        answers: [
          { event: "agreed", description: "Agreed.", when: { ok: true } },
          {
            event: "changed",
            description: "The chair asked for changes.",
            when: { ok: false },
            require: ["changes"],
            message: "Say what to change.",
            set: { changes: "answer.changes" },
            reason: "answer.changes",
          },
          { event: "declined", declined: true, description: "The chair turned it down." },
        ],
        next: { agreed: "Length", changed: "Plan", declined: "declined" },
      } as Step,
    );
    stepIn(m, "Chair").next.accepted = "Plan";
    const { at, out } = await build(m);
    expect(at("Plan").events[0].when).toContain("outputs.slots != vars.sentPlan");
    const twice = Object.values(out.paths).find((x) => x.route?.includes("Agree:changed"));
    expect(twice?.vars.slots[0].what).toMatch(/^Say why tables win \(round \d\)$/);
  });
});

describe("a process's `stops`", () => {
  const rule = { next: "Tell", set: { stopped: '"{{step}}: " + state.reason' } };
  const once = (change: (p: Model["processes"][0]) => void = () => {}) =>
    stopping((m) => {
      const s = stepIn(m, "Draft");
      delete s.next.checkFailed;
      delete s.failures;
      m.processes[0].stops = [rule];
      change(m.processes[0]);
    });

  it("is the same as saying it on each step", async () => {
    const said = { set: { stopped: '"Draft: " + state.reason' } };
    const each = stopping((m) => {
      for (const s of m.processes[0].steps)
        if (s.kind === "agent") {
          Object.assign(s.next, { failed: "Tell", checkFailed: "Tell" });
          const own = { set: { stopped: said.set.stopped.replace("Draft", s.id) } };
          s.failures = { failed: own, checkFailed: own };
        }
    });
    const m = spreadStops(once());
    expect(stopProblems(once())).toEqual([]);
    const [a, b] = [await compiled(m), await compiled(each)];
    expect(a.problems).toEqual([]);
    expect(a.files["processes/Talk/process.fsm.json"]).toBe(
      b.files["processes/Talk/process.fsm.json"],
    );
    expect(Object.keys(a.paths)).toEqual(Object.keys(b.paths));
  });

  it("answers the question of what a failure leaves behind", () => {
    const m = once();
    const asked = completeness(m).map((x) => x.rule);
    expect(asked).not.toContain("agent-failure");
    expect(asked).not.toContain("read-unwritten");
    delete m.processes[0].stops;
    expect(completeness(m).map((x) => x.rule)).toContain("agent-failure");
  });

  it("leaves a step its own way, and takes the rule that names the step before the one for all", () => {
    const m = spreadStops(
      once((p) => {
        p.stops = [rule, { steps: ["Draft"], next: "declined" }];
        p.steps.find((s) => s.id === "Draft")!.next.failed = "Tell";
      }),
    );
    expect(stepIn(m, "Draft").next).toMatchObject({ failed: "Tell", checkFailed: "declined" });
    expect(stepIn(m, "Draft").failures).toBeUndefined();
  });

  it("says once what is wrong with it", () => {
    const wrong = (stops: Model["processes"][0]["stops"]) =>
      stopProblems(once((p) => Object.assign(p, { stops })));
    expect(wrong([{ next: "Nowhere" }])).toEqual([
      "Talk.stops[0].next: Nowhere is no step, phase or end",
    ]);
    expect(wrong([{ next: "Tell", steps: ["Tell"] }])).toEqual([
      "Talk.stops[0].steps: Tell is no agent step of Talk",
    ]);
    expect(wrong([{ next: "Tell", set: { stopped: "outputs.x" } }])[0]).toContain("reads outputs");
    expect(wrong([rule, rule])[0]).toContain("never used");
  });
});

describe("what nobody would be told", () => {
  it("asks who hears of it when an agent of the first process stops, though nothing is lost yet", () => {
    expect(completeness(talkModel()).map((x) => x.rule)).not.toContain("agent-failure");
    const m = silentTalk();
    m.processes[0].start = "Draft";
    expect(completeness(m).find((x) => x.rule === "agent-failure")?.text).toMatch(
      /^when an agent step of Talk .* who is told what stopped it/,
    );
  });

  it("says where the words beside a decision or a choice are not kept", () => {
    const m = talkModel();
    expect(completeness(m).map((x) => x.rule)).not.toContain("words-unkept");
    delete stepIn(m, "Committee").answers![0].set!.committeeNote;
    const found = completeness(m).filter((x) => x.rule === "words-unkept");
    expect(found).toHaveLength(1);
    expect(found[0].text).toContain("nothing keeps it at Committee:approved");
  });
});

describe("a choice", () => {
  it("takes what the person writes beside it", async () => {
    const m = talkModel();
    const s = stepIn(m, "Committee");
    s.form = {
      ...s.form!,
      kind: "choice",
      options: [
        { value: "approve", label: "Approve" },
        { value: "reject", label: "Reject" },
      ],
    };
    for (const a of s.answers!) {
      if (a.when) a.when = { choice: (a.when as { decision: string }).decision };
      if (a.set) a.set.committeeVerdict = a.set.committeeVerdict.replace("decision", "choice");
    }
    const { at } = await build(m);
    const [ask] = Object.values(at("Committee").asks) as [{ schema: unknown }];
    expect(ask.schema).toMatchObject({
      properties: { choice: { enum: ["approve", "reject"] }, comment: { type: "string" } },
      required: ["choice"],
    });
    expect(at("Committee").events[0].set.committeeNote).toContain(".value.comment");
  });
});

describe("an agent that writes a file", () => {
  it("is told to write it in its own folder, not beside the material", async () => {
    const { out } = await build(talkModel());
    expect(out.files["processes/Talk/prompts/Draft.md"]).toContain(
      "Write the file `blurb.md` in your own working directory, by that name, never in a folder you were given",
    );
  });
});
