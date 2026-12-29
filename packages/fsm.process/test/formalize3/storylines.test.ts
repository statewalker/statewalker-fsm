import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadModel } from "../../docs/from-description-to-run/formalize3/compiler/compile.ts";
import {
  weave,
  wovenFindings,
} from "../../docs/from-description-to-run/formalize3/compiler/weave.ts";
// @ts-expect-error: a plain script of the writer's kit
import { heldProblems } from "../../docs/from-description-to-run/formalize3/writer/held.mjs";
// @ts-expect-error: a plain script of the writer's kit
import { plotProblems } from "../../docs/from-description-to-run/formalize3/writer/plots.mjs";
import { validateLibrary } from "../../src/definitions/index.ts";
import { leaf, talkModel } from "./helpers.ts";

const tripFile = fileURLToPath(
  new URL(
    "../../docs/from-description-to-run/formalize3/examples/trip/model.json",
    import.meta.url,
  ),
);
const dir = mkdtempSync(join(tmpdir(), "storylines-"));
afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

// biome-ignore lint/suspicious/noExplicitAny: a model as written, changed in places
type Any = any;
const trip = (): Any => JSON.parse(readFileSync(tripFile, "utf8"));
/** The example with a change, loaded as the compiler loads it. */
const load = (change: (m: Any) => void) => {
  const m = trip();
  change(m);
  const file = join(dir, "model.json");
  writeFileSync(file, JSON.stringify(m));
  return loadModel(file);
};
const said = (change: (m: Any) => void) => {
  const { model, problems } = load(change);
  expect(problems).toEqual([]);
  return wovenFindings(model as Any).join("\n");
};
const process = (m: Any, name: string) => m.processes.find((p: Any) => p.name === name);
const step = (m: Any, name: string, id: string) =>
  process(m, name).steps.find((s: Any) => s.id === id);

describe("storylines side by side", () => {
  const work = join(dir, "trip");
  const read = (path: string) => readFileSync(join(work, path), "utf8");
  const chart = (name: string) => JSON.parse(read(`processes/${name}/process.fsm.json`));
  // as a program of its own, with one run of the library: it bundles the engine for it
  beforeAll(() => {
    const compiler = join(tripFile, "../../../compiler/compile.ts");
    const env = { ...globalThis.process.env, F3_WALKS: "1" };
    execFileSync("node", [compiler, tripFile, work], { env, stdio: "ignore" });
  });

  it("leaves a model without facts as it is", () => {
    const talk = talkModel();
    expect(weave(talk).model).toBe(talk);
    expect(wovenFindings(talk)).toEqual([]);
  });

  it("compiles the example: one question for every chart, children that live as long as a phase", () => {
    const { model, problems } = loadModel(tripFile);
    expect(problems).toEqual([]);
    expect(wovenFindings(model as Any)).toEqual([]);
    const library = Object.fromEntries(
      model?.processes.flatMap((p) =>
        ["process.json", "process.fsm.json"].map((f) => [
          `${p.name}/${f}`,
          read(`processes/${p.name}/${f}`),
        ]),
      ) ?? [],
    );
    expect(validateLibrary(library).issues.filter((i) => i.severity === "error")).toEqual([]);
    // walked on the real engine
    expect(readdirSync(join(work, "paths"))).toContain("confirmed.json");
    // the same question, asked by two charts of the same file
    const when = (p: string, s: string) => leaf(chart(p), s).events[0].when;
    expect(when("Family", "Consent")).toContain("facts/verdict.json");
    expect(when("Family", "Consent").replaceAll("Family", "Coach")).toBe(when("Coach", "Offer"));
    // several kinds of children, started by the phase
    expect(leaf(chart("Trip"), "Preparing").spawns).toEqual(["Family", "Coach"]);
    // a door is a form nobody has to answer; a person of a role is named
    expect(JSON.stringify(chart("DoorCallOff"))).toContain('"declinable":false');
    expect(JSON.stringify(leaf(chart("Family"), "Consent"))).toContain("For ");
    expect(read("MAPPING.md")).toMatch(/## Shared facts[\s\S]*`verdict` \(value, the first/);
  });

  it("refuses what cannot be meant", () => {
    const { problems } = load((m) => {
      delete step(m, "Trip", "Settle").lost;
      delete step(m, "Family", "Consent").who;
      step(m, "Family", "Answered").share[0].value.colour = '"red"';
      step(m, "Family", "Answered").share[0].of = undefined;
      m.conditions[1].fact = "coaches";
    });
    const all = problems.join("\n");
    expect(all).toContain("Trip/Settle: writes a fact whose first writer wins");
    expect(all).toMatch(/Family\/Consent.*: parent is several people: say which one is asked/);
    expect(all).toContain("writes consents.colour, which the fact does not have");
    expect(all).toContain("writes consents, kept for each child: say which");
    expect(all).toContain("asks about coaches, which is no fact");
  });

  it("hands a child of a list what is its parent's, and refuses it mixed with the entry", () => {
    const listed = (parameters: Any, when?: string) => (m: Any) => {
      m.facts.push({
        name: "tasks",
        description: "What is to be done.",
        form: "list",
        fields: [{ name: "place", type: "string", description: "Where." }],
        writtenBy: ["Trip"],
        concerns: ["Coach"],
        src: "x",
      });
      const phase = process(m, "Trip").phases.find((x: Any) => x.alongside);
      const coach = phase.alongside.find((x: Any) => x.process === "Coach");
      Object.assign(coach, { each: "tasks", parameters, ...(when ? { when } : {}) });
    };
    const { model } = load(listed({ place: "item.place", day: "params.day" }));
    const begin = step(model, "Trip", "BeginPreparing").branches[0].set.startPreparing;
    expect(begin).toContain('"nth": item, "day": params.day');
    const awake = step(model, "Coach", "Asleep").heard[1].binds;
    expect(Object.keys(awake)).toEqual(["place"]);
    const mixed = load(listed({ place: "item.place + params.place", day: "params.day" }));
    expect(mixed.problems.join("\n")).toContain("Coach's place reads the entry of tasks together");
    const asked = load(
      listed({ place: "item.place", day: "params.day" }, "item.place == params.place"),
    );
    expect(asked.problems.join("\n")).toContain("Coach's when reads the entry of tasks together");
  });

  it("counts a limit from the first asking, however often it asks again", () => {
    const { model } = load((m) => {
      const offers = step(m, "Coach", "Offer").answers.find((a: Any) => !a.declined);
      offers.when = "answer.price > 1";
    });
    const offer = step(model, "Coach", "Offer");
    expect(offer.deadline.at).toBe("offerUntil");
    expect(offer.deadline.after).toBeUndefined();
    const before = step(model, "Coach", "BeforeOffer");
    expect(before.next).toEqual({ beforeOffer: "Offer" });
    expect(before.branches[0].set.offerUntil).toBe("int(state.enteredAt) + 259200000");
    expect(process(model, "Coach").start).toBe("BeforeOffer");
    // where every answer is taken nothing is asked again, and the timer of the state will do
    expect(step(model, "Family", "Consent").deadline.after).toBe("5d");
  });

  it("finds a question asked round and round, and a plain no that is no answer", () => {
    expect(said(() => {})).not.toContain("LIMIT");
    const offer = (m: Any) => step(m, "Coach", "Offer");
    const round = (m: Any) => {
      offer(m).next.hasNone = "Offer";
    };
    expect(said(round)).toContain("Coach/Offer: hasNone leads straight back");
    const consent = (when: Any, require?: string[]) => (m: Any) => {
      const s = step(m, "Family", "Consent");
      s.form.fields.push({
        name: "why",
        type: "string",
        description: "Why not.",
        example: "Ill",
        required: false,
      });
      const no = s.answers.find((a: Any) => a.event === "refused" && !a.declined);
      no.when = when;
      if (require) no.require = require;
    };
    const plain = "Family/Consent: a plain no (comes: false";
    expect(said(consent('!answer.comes && has(answer.why) && answer.why != ""'))).toContain(plain);
    expect(said(consent({ comes: false }, ["why"]))).not.toContain(plain);
    expect(said(consent("!(answer.comes && params.day != params.place)"))).not.toContain(plain);
  });

  it("lets the one who leads write back, and says what has a form of its own", () => {
    const told = leaf(chart("DeskTeacherForm"), "Told");
    const ask = JSON.stringify(told.asks);
    expect(told.asks.told.schema.properties.to.enum).toEqual(["coach company", "parent"]);
    expect(ask).toContain("a form of its own, while it is open");
    expect(JSON.stringify(leaf(chart("DeskTeacherForm"), "Note"))).toContain("teacher writes: ");
  });

  it("finds a fact nobody writes and one nobody reads", () => {
    const extra = (writtenBy: string[]) => (m: Any) =>
      m.facts.push({ ...m.facts[3], name: "lost", tells: undefined, writtenBy });
    expect(said(extra(["NotAfterAll"]))).toMatch(/FACT +lost: nobody writes it/);
    expect(
      said((m) => {
        extra(["NotAfterAll"])(m);
        m.doors[2].shares.push({ ...m.doors[2].shares[0], fact: "lost" });
      }),
    ).toMatch(/FACT +lost: nobody reads it/);
  });

  it("finds a state that would not hear what concerns it", () => {
    expect(said((m) => delete process(m, "Coach").reacts)).toMatch(
      /HEAR +Coach\/verdict: .*no state of Coach reacts/,
    );
    expect(
      said((m) => {
        const p = process(m, "Family");
        step(m, "Family", "Consent").reacts = p.reacts;
        delete p.reacts;
      }),
    ).toMatch(/HEAR +Family\/verdict: Remind waits and would not hear verdict/);
  });

  it("finds who is not told, who may never answer and who has no part", () => {
    expect(said((m) => delete process(m, "Trip").ends[1].untold)).toMatch(
      /TOLD +Trip\/calledOff: .*who tells parent/,
    );
    expect(
      said((m) => {
        const s = step(m, "Coach", "Offer");
        delete s.next[s.deadline.event];
        delete s.deadline;
      }),
    ).toMatch(/LIMIT +Coach\/Offer: coach company may never answer/);
    const duties = said((m) => {
      m.duties = m.duties.filter((d: Any) => d.role !== "parent");
      delete m.duties[1].step;
    });
    expect(duties).toMatch(/DUTY +parent: the model lists no duty/);
    expect(duties).toMatch(/DUTY +2: "Confirms the trip." of teacher has no step/);
  });
});

describe("plots side by side", () => {
  const move = (event: string, from: string, to: string, by: string) => ({ event, from, to, by });
  const plots = (over: string): Any => ({
    roles: ["teacher", "parent"].map((id) => ({ id, kind: "person", goal: "g", behaviour: "b" })),
    plots: [
      {
        id: "trip",
        life: "Trip",
        about: "a",
        starts: "preparing",
        moves: [move("confirmed", "preparing", "on", "teacher")],
        rests: ["on"],
      },
      {
        id: "consent",
        life: "Family",
        about: "a",
        starts: "asked",
        moves: [move("given", "asked", "known", "parent"), move("over", "asked", "done", "parent")],
        rests: ["known", "done"],
      },
    ],
    scenes: [
      {
        id: "Consent",
        fact: "consents",
        on: ["parent"],
        outcomes: [{ event: "known", says: "x", moves: ["consent.given"] }],
      },
      {
        id: "Verdict",
        fact: "verdict",
        on: ["teacher", "parent"],
        outcomes: [
          // biome-ignore lint/suspicious/noThenProperty: a scene's way on
          { event: "on", says: "x", moves: ["trip.confirmed", over], then: "confirmed" },
        ],
      },
    ],
    ends: [{ event: "confirmed" }],
  });

  it("are played in every order: a plot that has no move for what it hears is found", () => {
    expect(plotProblems(plots("consent.over"))).toEqual([
      expect.stringMatching(/Verdict: on can happen while consent is known/),
    ]);
    expect(plotProblems(plots("consent.over?"))).toEqual([]);
  });

  it("are held to the model by their lives and facts", () => {
    const m = trip();
    m.facts = m.facts.slice(0, 1).concat(m.facts[2]);
    expect(heldProblems({ ...plots("consent.over?"), ends: [{ event: "confirmed" }] }, m)).toEqual(
      [],
    );
    delete process(m, "Family").reacts;
    expect(heldProblems(plots("consent.over?"), m)).toEqual([
      expect.stringMatching(/Verdict moves Family, which neither writes verdict nor asks/),
    ]);
  });
});
