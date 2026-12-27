// The generated paths: which routes are found when several decisions read one value, and that
// two ways to send one event each get a path.
import { afterAll, describe, expect, it } from "vitest";
import type { Model, Step } from "../../docs/from-description-to-run/formalize3/compiler/model.ts";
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
