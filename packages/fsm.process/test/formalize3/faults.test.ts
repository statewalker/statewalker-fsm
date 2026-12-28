// Faults the evaluations of compiled libraries found: what a chart did that its model did not say.
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import {
  answerValue,
  defaultRow,
} from "../../docs/from-description-to-run/formalize3/compiler/artifacts.ts";
import { fill } from "../../docs/from-description-to-run/formalize3/compiler/children.ts";
import { loadModel } from "../../docs/from-description-to-run/formalize3/compiler/compile.ts";
import { completeness } from "../../docs/from-description-to-run/formalize3/compiler/completeness.ts";
import type { Model, Step } from "../../docs/from-description-to-run/formalize3/compiler/model.ts";
import { compiled, dropCache, leaf, talkModel } from "./helpers.ts";

afterAll(dropCache);

type Rule = { event: string; when: string; set?: Record<string, string>; reason?: string };

const stepIn = (m: Model, id: string): Step => {
  const s = m.processes.flatMap((p) => p.steps).find((x) => x.id === id);
  if (!s) throw new Error(`no step ${id}`);
  return s;
};
/** The compiled library of the talk example after a change to its model, checked by the engine's validator. */
const talkWith = async (change: (m: Model) => void) => {
  const m = talkModel();
  change(m);
  const out = await compiled(m);
  expect(out.problems).toEqual([]);
  expect(out.validation.issues).toEqual([]);
  const at = (key: string, process = "Talk") =>
    leaf(out.read(`processes/${process}/process.fsm.json`), key);
  return { out, m, at, rules: (key: string, process?: string): Rule[] => at(key, process).events };
};
const text = (name: string) => ({
  name,
  kind: "var" as const,
  schema: { type: "string" },
  description: `The ${name}.`,
});

describe("the last round of a bounded loop", () => {
  it("keeps what its answer set, and lets the bound's own set win", async () => {
    const { rules } = await talkWith((m) => {
      m.processes[0].cells?.push(text("lastNotes"), text("verdict"));
      const fixes = stepIn(m, "Review").outcomes?.[1];
      if (!fixes) throw new Error("no fixesNeeded");
      fixes.set = { lastNotes: "outputs.reviewNotes", verdict: '"fix"' };
      const loop = m.processes[0].loops?.[0];
      if (loop) loop.exhausted.set = { verdict: '"as is"' };
    });
    const spent = rules("Review").find((r) => r.event === "acceptedAsIs");
    expect(spent?.set).toEqual({ lastNotes: "outputs.reviewNotes", verdict: '"as is"' });
  });
});

describe("a deadline", () => {
  it("sets cells as the other ways out of its form do", async () => {
    const { rules, at, out } = await talkWith((m) => {
      const s = stepIn(m, "Chair");
      s.deadline = {
        after: "2d",
        event: "late",
        description: "The chair did not answer in two days.",
        set: { chairVerdict: '"unanswered"' },
      };
      s.next.late = "declined";
    });
    // the engine takes a timer's event as it is, through no rule: a step of its own sets the cells
    expect(at("Chair").after).toEqual({ "2d": "deadlinePassed" });
    const expired = rules("Chair").find((r) => r.when === 'forms.chair.status == "expired"');
    expect(expired?.set).toBeUndefined();
    expect(rules("ChairLate").map((r) => [r.event, r.when, r.set])).toEqual([
      // sent under the end's name, as every event straight to an end is
      ["declined", "true", { chairVerdict: '"unanswered"' }],
    ]);
    expect(Object.values(out.paths).map((p) => p.vars?.chairVerdict)).toContain("unanswered");
  });

  it("is found to leave unset a cell every answer sets", () => {
    const m = talkModel();
    const s = stepIn(m, "Chair");
    s.deadline = { after: "2d", event: "late", description: "The chair did not answer in time." };
    s.next.late = "declined";
    const found = () => completeness(m).filter((x) => x.rule === "deadline-unset");
    expect(found().map((x) => x.id)).toEqual(["deadline-unset:Talk/Chair.deadline.set"]);
    s.deadline.set = { chairVerdict: '"unanswered"' };
    expect(found()).toEqual([]);
  });
});

describe("the reason a form is opened with", () => {
  it("is left out only where the message shows every cell it names", async () => {
    const message = async (shown: string) => {
      const { at } = await talkWith((m) => {
        m.processes[0].cells?.push(text("missing"));
        const chair = stepIn(m, "Chair");
        const asked = chair.answers?.find((a) => a.event === "asked");
        if (!asked) throw new Error("no asked");
        asked.set = { ...asked.set, missing: '"a date"' };
        asked.reason = 'answer.question + ": " + vars.title';
        const edit = stepIn(m, "Edit");
        if (edit.form) edit.form.message = shown;
      });
      return at("Edit").asks.edit.message as string;
    };
    // biome-ignore-start lint/suspicious/noTemplateCurlyInString: a model's templates
    expect(await message("The chair asks: ${vars.question}")).toContain("state.reason");
    expect(await message("About ${vars.title}: ${vars.question}")).not.toContain("state.reason");
    // biome-ignore-end lint/suspicious/noTemplateCurlyInString: a model's templates
  });
});

describe("a date a person types", () => {
  it("is asked again when it is no date", async () => {
    const { rules, out } = await talkWith((m) => {
      m.processes[0].cells?.push(text("day"));
      const s = stepIn(m, "Propose");
      s.form?.fields?.push({
        name: "day",
        type: "string",
        format: "date",
        description: "The day.",
      });
      const a = s.answers?.[0];
      if (a) a.set = { ...a.set, day: "answer.day" };
    });
    const sent = rules("Propose").find((r) => r.event === "proposed");
    expect(sent?.when).toContain("forms.propose.value.day.matches(");
    for (const p of Object.values(out.paths))
      for (const a of p.answers)
        if (a.request === "propose" && a.value) expect(a.value.day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    // a day the calendar has: every one of these years', no more and no fewer
    const is = new RegExp(/day\.matches\("([^"]+)"\)/.exec(sent?.when ?? "")![1]);
    for (const year of ["1900", "2000", "2027", "2028", "2100"])
      for (let m = 0; m <= 13; m++)
        for (let d = 0; d <= 32; d++) {
          const day = `${year}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
          const at = new Date(`${day}T00:00:00Z`);
          const real = !Number.isNaN(+at) && at.toISOString().startsWith(day);
          if (is.test(day) !== real) expect.fail(`${day}: ${is.test(day)}`);
        }
  });

  it("is known by its example, where the model does not say it is one", async () => {
    const { rules } = await talkWith((m) => {
      m.processes[0].cells?.push(text("day"));
      const s = stepIn(m, "Propose");
      const field = { name: "day", type: "string", description: "The day.", example: "2030-03-04" };
      s.form?.fields?.push(field as never);
      const a = s.answers?.[0];
      if (a) a.set = { ...a.set, day: "answer.day" };
    });
    const sent = rules("Propose").find((r) => r.event === "proposed");
    expect(sent?.when).toContain("forms.propose.value.day.matches(");
  });
});

describe("a child that fails", () => {
  it("lets the others finish where the join has a way for the missing", async () => {
    const { rules, at } = await talkWith((m) => {
      const bio = m.processes[1];
      bio.cells?.push({ name: "bio.md", kind: "file", description: "The bio, polished." });
      bio.steps[0].next.answered = "Polish";
      bio.steps.push({
        id: "Polish",
        kind: "agent",
        role: "writer",
        description: "Polish the bio.",
        outcome: "bio.md holds the bio.",
        src: "a short bio",
        reads: ["bio"],
        writes: ["bio.md"],
        brief: "Polish the bio.",
        outcomes: [
          { event: "polished", description: "The bio is polished.", requires: ["bio.md"] },
        ],
        next: { polished: "Publish" },
      });
    });
    // the child ends by itself instead of failing, so the parent's join waits for its siblings
    const chart = at("Bio", "Bio");
    expect(chart.transitions).toContainEqual(["Polish", "failed", "EndCouldNotWork"]);
    expect(chart.transitions).toContainEqual(["EndCouldNotWork", "couldNotWork", ""]);
    expect(rules("Bios").find((r) => r.event === "bioMissing")?.when).toContain('"done"');
  });
});

describe("a step sent back with a reason", () => {
  it("must change the file it is asked to change", async () => {
    const { rules, out } = await talkWith(() => {});
    const drafted = rules("Draft").find((r) => r.event === "drafted");
    expect(drafted?.when).toContain('files["blurb.md"] != vars.sentDraft');
    expect(drafted?.set).toMatchObject({ sentDraft: expect.stringContaining("blurb.md") });
    // the paths that go round still pass: a stand-in's later round differs
    expect(Object.keys(out.paths)).toContain("fix-rounds-bound");
    expect(completeness(talkModel()).map((x) => x.rule)).not.toContain("stale-evidence");
  });

  it("is the only one asked: a step the run passes again on its way may write the same", async () => {
    const { rules } = await talkWith((m) => {
      for (const o of stepIn(m, "Review").outcomes ?? []) delete o.reason;
    });
    const drafted = rules("Draft").find((r) => r.event === "drafted");
    expect(drafted?.when).not.toContain("state.reason");
  });
});

describe("why a run was cancelled", () => {
  it("goes with the cancel", async () => {
    const { rules } = await talkWith((m) => {
      m.processes[0].cancel = {
        role: "speaker",
        event: "withdrawn",
        description: "The speaker gave up the proposal.",
        src: "withdrawn when the speaker gives up",
      };
    });
    const r = rules("Bios").find((x) => x.event === "withdrawn");
    expect(r?.reason).toContain("forms.withdrawBios.value.reason");
  });

  it("is given on the visit the path cancels, not on the first that offers it", async () => {
    // the onboarding evaluation's model: its request is completed twice, and its e-mail written three times
    const file = "docs/from-description-to-run/evals/runs/r3/s8-onboarding/model.json";
    const { model } = loadModel(fileURLToPath(new URL(`../../${file}`, import.meta.url)));
    const out = await compiled(model!);
    const cancels = Object.values(out.paths).flatMap((p) =>
      p.answers
        .map((a: { request: string }) => a.request)
        .filter((r: string) => /withdraw/.test(r)),
    );
    expect(cancels).toContain("withdrawFillRequest");
    expect(cancels).toContain("root/WriteEmail/3/withdrawWriteEmail");
    expect(cancels).toContain("root/ReturnRequest/2/withdrawReturnRequest");
  });
});

describe("an answer sent to an end of another name", () => {
  const rejected = (m: Model) => {
    const s = stepIn(m, "Committee");
    const a = s.answers?.[1];
    if (!a) throw new Error("no reject");
    a.event = "turnedDown";
    a.description = "The committee turned the talk down.";
    s.next.turnedDown = "declined";
  };

  it("keeps its own words and name in the map and the paths", async () => {
    const { out } = await talkWith(rejected);
    expect(out.files["MAPPING.md"]).toContain(
      "| `Committee` `declined`: The committee turned the talk down. (`turnedDown`) | the end `declined` |",
    );
    expect(out.files["MAPPING.md"]).toContain("| `Committee` `declined`: The committee did not");
    const all = Object.keys(out.paths);
    expect(all.some((n) => n.includes("committee-turned-down"))).toBe(true);
  });

  it("gives each branch a path, though they end alike", async () => {
    const { out } = await talkWith((m) => {
      const s = stepIn(m, "Length");
      s.branches?.unshift({
        event: "tooLong",
        description: "The decision read more than two hours.",
        when: "vars.minutes > 120",
        example: { minutes: 150 },
      });
      s.branches?.splice(1, 0, {
        event: "tooShort",
        description: "The decision read less than ten minutes.",
        when: "vars.minutes < 10",
        example: { minutes: 8 },
      });
      s.next.tooLong = "declined";
      s.next.tooShort = "declined";
    });
    const minutes = Object.values(out.paths)
      .filter((p) => p.route?.includes("Length:declined"))
      .map((p) => p.vars.minutes);
    expect([...new Set(minutes)].sort()).toEqual([150, 8]);
  });

  it("leaves a cell of the same name alone in what an agent is told", async () => {
    const { out } = await talkWith((m) => {
      const s = stepIn(m, "Review");
      const o = s.outcomes?.[0];
      if (!o) throw new Error("no accepted");
      m.processes[0].cells?.push(text("allGood"));
      s.writes?.push("allGood");
      o.event = "allGood";
      o.requires = ["allGood"];
      s.brief += " Say in allGood what is good.";
      s.next.allGood = "declined";
    });
    expect(out.files["processes/Talk/prompts/Review.md"]).toContain("Say in allGood what is good.");
  });

  it("keeps two of an agent's facts apart", async () => {
    const { rules } = await talkWith((m) => {
      const s = stepIn(m, "Review");
      s.outcomes?.push(
        { event: "offTopic", description: "The blurb is about another talk." },
        { event: "unreadable", description: "The blurb cannot be read." },
      );
      s.next.offTopic = "declined";
      s.next.unreadable = "declined";
    });
    const events = rules("Review").map((r) => r.event);
    expect(events).toContain("offTopic");
    expect(events).toContain("unreadable");
  });
});

describe("what the model leaves out", () => {
  const rulesOf = (change: (m: Model) => void) => {
    const m = talkModel();
    change(m);
    return completeness(m);
  };
  const one = (change: (m: Model) => void, rule: string) =>
    rulesOf(change).filter((x) => x.rule === rule);

  it("is asked where results that differ share an end that tells nothing", () => {
    const found = one((m) => {
      const s = stepIn(m, "Length");
      for (const [i, event] of ["tooLong", "clashes", "duplicate"].entries()) {
        s.branches?.unshift({ event, description: `Case ${i}.`, when: `vars.minutes == ${i}` });
        s.next[event] = "declined";
      }
    }, "end-merges");
    expect(found.map((x) => [x.kind, x.field])).toEqual([["ask", "Talk.ends.declined"]]);
    expect(found[0].text).toContain("tooLong");
    expect(one(() => {}, "end-merges")).toEqual([]);
  });

  it("is a verdict nobody gave, on a decline", () => {
    const decline = (value: string) =>
      one((m) => {
        const a = stepIn(m, "Committee").answers?.[2];
        if (a) a.set = { committeeVerdict: value };
      }, "decline-verdict");
    expect(decline('"approve"')).toHaveLength(1);
    expect(decline('"unanswered"')).toEqual([]);
  });

  it("is a stage for the many steps outside every phase", () => {
    const steps = (n: number) =>
      one((m) => {
        const [talk] = m.processes;
        for (let i = 0; i < n; i++)
          talk.steps.push({ ...structuredClone(stepIn(m, "Edit")), id: `Edit${i}` });
      }, "no-phase");
    expect(steps(12)).toHaveLength(1);
    expect(steps(12)[0].text).toContain("Edit3");
    expect(steps(2)).toEqual([]);
  });

  it("is a value a decision turns on, which the agent before it may leave out", () => {
    const found = (check?: string) =>
      one((m) => {
        const [talk] = m.processes;
        talk.cells?.push({ ...text("risks"), schema: { type: "array" } });
        const s = stepIn(m, "Review");
        s.writes?.push("risks");
        if (s.outcomes?.[0]) s.outcomes[0].check = check;
        s.next.accepted = "Risky";
        talk.steps.push({
          id: "Risky",
          kind: "decision",
          description: "Read the risks.",
          outcome: "Whether it has risks is known.",
          src: "x",
          reads: ["risks?"],
          branches: [
            {
              event: "risky",
              description: "Risky.",
              when: "has(vars.risks) && size(vars.risks) > 0",
            },
            { event: "safe", description: "Safe.", when: "true" },
          ],
          next: { risky: "declined", safe: "Bios" },
        });
      }, "decides-on-absent");
    expect(found().map((x) => x.field)).toEqual(["Talk/Review.outcomes.accepted.check"]);
    expect(found("has(outputs.risks)")).toEqual([]);
  });

  it("is the tool of an agent told to write files", () => {
    const found = (tools?: string[]) =>
      one((m) => {
        const s = stepIn(m, "Review");
        s.brief = "Write one file per note under the folder notes.";
        s.tools = tools as Step["tools"];
      }, "agent-tools");
    expect(found()).toHaveLength(1);
    expect(found(["Write"])).toEqual([]);
  });
});

describe("the generated paths", () => {
  const seen = (out: { paths: Record<string, { vars?: Record<string, unknown> }> }, cell: string) =>
    new Set(Object.values(out.paths).map((p) => p.vars?.[cell]));

  it("leave an optional field out, so what holds then is tested", async () => {
    const { out } = await talkWith((m) => {
      m.processes[0].cells?.push({ ...text("seats"), schema: { type: "integer" } });
      const s = stepIn(m, "Propose");
      s.form?.fields?.push({
        name: "seats",
        type: "integer",
        required: false,
        description: "The seats wanted.",
        example: 40,
      } as never);
      Object.assign(s.answers?.[0].set ?? {}, {
        seats: "has(answer.seats) ? answer.seats : 100",
      });
    });
    expect(seen(out, "seats")).toContain(40);
    expect(seen(out, "seats")).toContain(100);
  });

  it("take every way of a condition in a condition", async () => {
    const { out } = await talkWith((m) => {
      m.processes[0].cells?.push(text("slot"));
      Object.assign(stepIn(m, "Propose").answers?.[0].set ?? {}, {
        slot: 'answer.minutes > 60 ? "double" : answer.minutes > 30 ? "single" : "lightning"',
      });
    });
    for (const x of ["double", "single", "lightning"]) expect(seen(out, "slot")).toContain(x);
  });

  it("reach a branch only a second round leads to", async () => {
    const { out } = await talkWith((m) => {
      const [talk] = m.processes;
      talk.cells?.push({ ...text("tries"), schema: { type: "integer" } });
      Object.assign(stepIn(m, "Propose").answers?.[0].set ?? {}, { tries: "1" });
      const edit = stepIn(m, "Edit");
      Object.assign(edit.answers?.[0].set ?? {}, { tries: "int(vars.tries) + 1" });
      edit.reads?.push("tries");
      stepIn(m, "Chair").next.accepted = "Settled";
      talk.steps.push({
        id: "Settled",
        kind: "decision",
        description: "See whether the talk was edited.",
        outcome: "Whether it was edited is known.",
        src: "x",
        reads: ["tries"],
        branches: [
          {
            event: "reworked",
            description: "The decision read more than one try.",
            when: "vars.tries > 1",
            example: { tries: 2 },
          },
          { event: "asProposed", description: "The decision read one try.", when: "true" },
        ],
        next: { reworked: "Assemble", asProposed: "Length" },
      });
    });
    const routes = Object.values(out.paths).filter((p) => p.route?.includes("Settled:reworked"));
    expect(routes.length).toBeGreaterThan(0);
    expect(routes[0].route).toContain("Edit:edited");
  });

  it("give a later round's answer its own words", () => {
    const s = stepIn(talkModel(), "Chair");
    const f = s.form?.fields?.[1];
    if (f) Object.assign(f, { example: "Who is the talk for, please?" });
    const [first, second] = [1, 2].map((n) => answerValue(s, "asked", n)?.question);
    expect(first).toBe("Who is the talk for, please?");
    expect(second).not.toBe(first);
  });

  it("answer a form asked again after its deadline by the visit it is opened on", async () => {
    const { out } = await talkWith((m) => {
      const s = stepIn(m, "Chair");
      s.deadline = {
        after: "2d",
        event: "late",
        description: "The chair did not answer in two days.",
        set: { chairVerdict: '"unanswered"' },
      };
      s.next.late = "Edit";
    });
    const late = Object.values(out.paths).filter((p) => p.route?.includes("Chair:deadlinePassed"));
    const asked = late.flatMap((p) => p.answers.map((a: { request: string }) => a.request));
    expect(asked).toContain("root/Chair/2/chair");
    // where the deadline did not pass before, the form's own name says enough
    const other = Object.values(out.paths).filter(
      (p) => !p.route?.includes("Chair:deadlinePassed"),
    );
    expect(JSON.stringify(other.map((p) => p.answers))).not.toContain("root/Chair");
  });

  it("let a child's deadline pass, though a refusal ends it the same way", async () => {
    const { out } = await talkWith((m) => {
      const s = stepIn(m, "Ask");
      s.deadline = { after: "2d", event: "refused", description: "The speaker did not answer." };
    });
    const { short } = out.read("logs/compile.json");
    const child = Object.entries(out.paths).filter(([, p]) =>
      p.route?.some((x: string) => /^root\.\d+\/Ask:refused$/.test(x)),
    );
    expect(child.some(([n]) => short.expiry.includes(n))).toBe(true);
    expect(child.some(([n]) => !short.expiry.includes(n))).toBe(true);
  });

  it("say what a child was given, but no folder of this machine", () => {
    const given = (folder: boolean) => {
      const m = talkModel();
      const [talk, bio] = m.processes;
      const p = { schema: { type: "string" }, description: "The site." };
      talk.parameters?.push({ ...p, name: "site" });
      bio.parameters?.push({ ...p, name: "place" });
      const spawn = stepIn(m, "Bios").spawn;
      if (spawn) spawn.parameters = { ...spawn.parameters, place: "params.site" };
      if (folder)
        m.roles.push({
          id: "web",
          kind: "system",
          description: "x",
          src: "x",
          fake: { param: "site" },
        });
      const s: Step = {
        ...stepIn(m, "Draft"),
        reads: ["place"],
        writes: ["bio.md"],
        outcomes: [{ event: "written", description: "x", requires: ["bio.md"] }],
      };
      bio.cells?.push({
        name: "bio.md",
        kind: "file",
        description: "x",
        example: "# Bio\n\nHi.\n",
      });
      return JSON.stringify(defaultRow(m, bio, s).files);
    };
    expect(given(false)).toContain("{{inputs.place}}");
    expect(given(true)).not.toContain("{{inputs.place}}");
  });

  it("show a list a child was given as the stand-in player writes it", () => {
    const vars = { files: ["a.md", "b.md"], name: "Ann" };
    expect(
      fill("Round {{visit}} of {{inputs.name}}, {{inputs.files}}, {{inputs.none}}.", 2, vars),
    ).toBe('Round 2 of Ann, ["a.md","b.md"], .');
  });
});

describe("a form opened again by the answer to its question", () => {
  it("shows the question, where its own message does not", async () => {
    const { at } = await talkWith(() => {});
    const own = at("Chair").asks.chair.message;
    expect(own).toContain("Asked here before");
    const { at: said } = await talkWith((m) => {
      const f = stepIn(m, "Chair").form;
      if (f) f.message += '${has(vars.question) ? vars.question : ""}';
      stepIn(m, "Chair").reads?.push("question?");
    });
    expect(said("Chair").asks.chair.message).not.toContain("Asked here before");
  });
});

describe("a value read back", () => {
  it("is compared with what was decided wherever it is returned", () => {
    const m = talkModel();
    const review = stepIn(m, "Review");
    m.processes[0].cells?.push(text("seen"), text("wanted"));
    const copy = (id: string, check?: string) =>
      m.processes[0].steps.push({
        ...structuredClone(review),
        id,
        writes: ["seen"],
        outcomes: [{ event: "done", description: "It is done.", requires: ["seen"], check }],
        next: { done: "Bios" },
      } as Step);
    copy("PostA", "outputs.seen == vars.wanted");
    copy("PostB", "outputs.seen == vars.wanted");
    copy("Close");
    const found = completeness(m).filter((x) => x.rule === "readback-unchecked");
    expect(found.map((x) => x.id)).toEqual(["readback-unchecked:Talk/Close.outcomes.done.check"]);
  });
});

describe("a form that shows a document", () => {
  it("is checked for that round's text", async () => {
    const { out } = await talkWith((m) => {
      const p = m.processes[0];
      stepIn(m, "Draft").next.drafted = "Read";
      p.phases?.[0].steps.push("Read");
      p.steps.push({
        id: "Read",
        kind: "form",
        role: stepIn(m, "Chair").role,
        description: "Read the blurb.",
        outcome: "The chair read it.",
        src: "the blurb",
        reads: ["blurb.md"],
        form: { kind: "approval", message: 'The blurb:\n\n${files["blurb.md"]}' },
        answers: [
          { event: "read", description: "The chair read it.", when: { decision: "approve" } },
          {
            event: "again",
            description: "The chair wants another.",
            when: { decision: "reject" },
            require: ["comment"],
            message: "Say why.",
            reason: "answer.comment",
          },
          { event: "declined", declined: true, description: "The chair turned it down." },
        ],
        next: { read: "Review", again: "Draft", declined: "declined" },
      } as Step);
    });
    const path = Object.values(out.paths).find((x) => x.route?.includes("Read:again"));
    expect(path?.forms["read#2"].join()).toMatch(/Round 2/);
  });
});

describe("the compiler's own time", () => {
  it("gives up a route no path reaches, where independent choices would make millions of states", async () => {
    const { out } = await talkWith((m) => {
      const p = m.processes[0];
      const chair = stepIn(m, "Chair");
      // twelve forms in a row, each setting a cell of its own, then a branch no value reaches: only the last choice counts there
      const ids = Array.from({ length: 12 }, (_, i) => `Pick${i}`);
      for (const [i, id] of ids.entries()) {
        p.cells?.push({
          name: `pick${i}`,
          kind: "var",
          description: `The choice ${i}.`,
          schema: { type: "string", enum: ["left", "right"] },
          example: "left",
        });
        p.phases?.[0].steps.push(id);
        p.steps.push({
          id,
          kind: "form",
          role: chair.role,
          description: `Pick ${i}.`,
          outcome: "The chair picked.",
          src: "the blurb",
          reads: ["title"],
          form: { kind: "approval", message: "Pick for ${vars.title}." },
          answers: [
            {
              event: "left",
              description: "Left.",
              when: { decision: "approve" },
              set: { [`pick${i}`]: '"left"' },
            },
            {
              event: "right",
              description: "Right.",
              when: { decision: "reject" },
              set: { [`pick${i}`]: '"right"' },
            },
            { event: "declined", declined: true, description: "Turned down." },
          ],
          next: { left: ids[i + 1] ?? "Sort", right: ids[i + 1] ?? "Sort", declined: "declined" },
        } as Step);
      }
      p.phases?.[0].steps.push("Sort");
      p.steps.push({
        id: "Sort",
        kind: "decision",
        description: "Where to.",
        outcome: "Sorted.",
        src: "the blurb",
        reads: ["pick11"],
        branches: [
          {
            event: "never",
            when: 'vars.pick11 == "up"',
            description: "Never.",
            example: { pick11: "up" },
          },
          { event: "onward", when: "true", description: "Onward." },
        ],
        next: { never: "Review", onward: "Review" },
      } as Step);
      stepIn(m, "Draft").next.drafted = ids[0];
    });
    expect(Object.keys(out.paths).length).toBeGreaterThan(0);
    // the suite's time budget for one test does the rest
  });
});

describe("the rule cases of the model's own examples", () => {
  it("hold for every process's agents and for what children left in the shared data, as cases that may miss", async () => {
    const file = "docs/from-description-to-run/evals/runs/r3/s8-onboarding/model.json";
    const { model } = loadModel(fileURLToPath(new URL(`../../${file}`, import.meta.url)));
    const cases = (await compiled(model!)).read("processes/cases.json");
    expect(
      cases["Onboarding/ConfirmedSoFar"].find(
        (c: { shared?: object }) => c.shared && "confirmations/it.txt" in c.shared,
      ),
    ).toMatchObject({ maybe: true, expect: "someConfirmed" });
  });
});

describe("a form given the same answers again", () => {
  it("is a finding where its rule wants something changed, so the round never ends", async () => {
    const file = "docs/from-description-to-run/evals/runs/r3/s1-purchase-request/model.json";
    const { model } = loadModel(fileURLToPath(new URL(`../../${file}`, import.meta.url)));
    const said = async () =>
      (await compiled(model!))
        .read("logs/compile.json")
        .data.filter((d: string) => d.includes("given the same answers"));
    expect(await said()).toEqual([]);
    const edit = model!.processes[0].steps.find((s) => s.id === "EditRequest")!;
    edit.answers![0].when = "trim(answer.item) != vars.item || trim(answer.why) != vars.why";
    expect(await said()).toEqual([
      expect.stringMatching(
        /^COVER {3}\w+\/EditRequest: .* it asks again instead of sending edited/,
      ),
    ]);
  });
});
