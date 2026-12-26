// A form leaf asks again (definitions/event-tables.ts `reask`, core/instance.ts): when a form whose
// answer its rules test is answered or declined and no rule holds, the leaf is entered again by
// `reask` (a transition the chart gets), the form opens anew naming why, the askings are counted
// in `<State>_rounds` and `rounds` bound them; `state.reason` gives the reason to `${}`.
// biome-ignore-all lint/suspicious/noTemplateCurlyInString: the tests write CEL interpolations, not JavaScript templates
import { describe, expect, it } from "vitest";
import type { AccessPolicy } from "../../src/core/index.ts";
import {
  type CompiledTable,
  compileTable,
  evaluateEntry,
  evaluateTable,
  normalizeChart,
  type ProcessState,
  type TableData,
  validateLibrary,
} from "../../src/definitions/index.ts";
import { engineFor, until, user } from "../helpers.ts";

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

const NAME_RULE = {
  event: "named",
  when: 'forms.ask.status == "answered" && trim(forms.ask.value.name) != ""',
  message: "Give a name that is not blank.",
  set: { name: "trim(forms.ask.value.name)" },
};

/** A chart whose one leaf `Name` asks for a name; `named` and `gaveUp` leave it. */
function chartOf(name: Record<string, unknown> = {}, transitions?: string[][]) {
  return {
    key: "P",
    description: "Name it.",
    outcome: "Named.",
    transitions: transitions ?? [
      ["", "*", "Name"],
      ["Name", "named", ""],
      ["Name", "gaveUp", ""],
    ],
    states: [
      {
        key: "Name",
        description: "A person names it.",
        outcome: "name is set.",
        outputs: { variables: [{ name: "name", schema: { type: "string" } }] },
        asks: {
          ask: {
            kind: "questions",
            message: "Name it.",
            schema: {
              type: "object",
              properties: { name: { type: "string" } },
              required: ["name"],
            },
          },
        },
        events: [NAME_RULE],
        ...name,
      },
    ],
  };
}

function leafOf(chart: unknown): ProcessState {
  const normalized = normalizeChart(chart);
  expect(normalized.problems).toEqual([]);
  return (normalized.chart?.states ?? [])[0] as ProcessState;
}

function compiled(chart: unknown, agent = false): CompiledTable {
  const { table, problems } = compileTable({ state: leafOf(chart), agent });
  expect(problems).toEqual([]);
  return table as CompiledTable;
}

const data = (over: Partial<TableData> = {}): TableData => ({
  vars: {},
  files: {},
  forms: {},
  children: [],
  state: { visit: 1, enteredAt: 1000, key: "Name" },
  ...over,
});

const answered = (value: Record<string, unknown>) => ({ status: "answered", value, reason: "" });

describe("a form leaf that asks again, in the chart", () => {
  it("gets its reask event and the transition from the leaf to itself, once", () => {
    const { chart, problems } = normalizeChart(chartOf());
    expect(problems).toEqual([]);
    expect(chart?.transitions).toEqual([
      ["", "*", "Name"],
      ["Name", "named", ""],
      ["Name", "gaveUp", ""],
      ["Name", "reask", "Name"],
    ]);
    expect(Object.keys(chart?.states?.[0].events ?? {})).toEqual(["named", "reask"]);
    // Normalizing again changes nothing.
    expect(normalizeChart(chart).chart).toEqual(chart);
  });

  it("keeps the author's transition for the event, and rounds' own event", () => {
    const routed = normalizeChart(
      chartOf({}, [
        ["", "*", "Name"],
        ["Name", "named", ""],
        ["Name", "reask", ""],
      ]),
    ).chart;
    expect(routed?.transitions?.filter(([, e]) => e === "reask")).toEqual([["Name", "reask", ""]]);
    const rounds = normalizeChart(
      chartOf({ rounds: { max: 2, onExhausted: "gaveUp", event: "again" } }),
    ).chart;
    expect(rounds?.transitions?.at(-1)).toEqual(["Name", "again", "Name"]);
    expect(Object.keys(rounds?.states?.[0].events ?? {})).toEqual(["named", "again", "gaveUp"]);
  });

  it("is only a leaf whose rules test an answer, and not one with an agent block", () => {
    const status = normalizeChart(
      chartOf({ events: [{ event: "named", when: 'forms.ask.status == "answered"' }] }),
    ).chart;
    expect(status?.transitions?.some(([, e]) => e === "reask")).toBe(false);
    const agent = normalizeChart(chartOf({ agent: { tools: ["Read"] } })).chart;
    expect(agent?.transitions?.some(([, e]) => e === "reask")).toBe(false);
    // `forms["ask"].value` reads the answer too.
    const indexed = normalizeChart(
      chartOf({
        events: [{ event: "named", when: 'forms["ask"].value.name != ""' }],
      }),
    ).chart;
    expect(indexed?.transitions?.at(-1)).toEqual(["Name", "reask", "Name"]);
  });
});

describe("evaluating a form leaf where no rule holds", () => {
  it("asks again with the message of the first rule testing the form, counting the askings", () => {
    const table = compiled(chartOf());
    expect(table.watch).toEqual(["var:name", "var:Name_rounds", "form:ask"]);
    const blank = { forms: { ask: answered({ name: "   " }) } };
    expect(evaluateTable(table, data(blank)).proposal).toEqual({
      event: "reask",
      facts: { reason: "Give a name that is not blank.", form: "ask", round: 2 },
      assign: { Name_rounds: 1 },
    });
    // Without rounds it asks without limit.
    expect(
      evaluateTable(table, data({ ...blank, vars: { Name_rounds: 7 } })).proposal,
    ).toMatchObject({ event: "reask", facts: { round: 9 }, assign: { Name_rounds: 8 } });
    // A good answer goes on, the counter reset.
    expect(
      evaluateTable(
        table,
        data({ forms: { ask: answered({ name: " Ada " }) }, vars: { Name_rounds: 2 } }),
      ).proposal,
    ).toEqual({ event: "named", assign: { name: "Ada", Name_rounds: 0 } });
  });

  it("waits while a form is open, and asks a decline nothing handles again", () => {
    const table = compiled(chartOf());
    expect(evaluateTable(table, data()).proposal).toBeUndefined();
    expect(
      evaluateTable(table, data({ forms: { ask: { status: "open", value: {}, reason: "" } } })),
    ).toEqual({});
    expect(
      evaluateTable(
        table,
        data({ forms: { ask: { status: "declined", value: {}, reason: "busy" } } }),
      ).proposal?.event,
    ).toBe("reask");
    // An expired form is not asked again: no rule holds, the leaf waits.
    expect(
      evaluateTable(table, data({ forms: { ask: { status: "expired", value: {}, reason: "" } } })),
    ).toEqual({});
  });

  it("waits for every form of the leaf to close", () => {
    const two = chartOf({
      asks: {
        ...chartOf().states[0].asks,
        other: { kind: "approval", message: "And this?" },
      },
    });
    const table = compiled(two);
    const forms = (other: string) => ({
      ask: answered({ name: "" }),
      other: { status: other, value: {}, reason: "" },
    });
    expect(evaluateTable(table, data({ forms: forms("open") })).proposal).toBeUndefined();
    expect(evaluateTable(table, data({ forms: forms("answered") })).proposal?.event).toBe("reask");
  });

  it("says which condition failed when the rules testing the form have no message", () => {
    const when = "forms.ask.value.name.size() > 2";
    const table = compiled(chartOf({ events: [{ event: "named", when }] }));
    expect(
      evaluateTable(table, data({ forms: { ask: answered({ name: "x" }) } })).proposal?.facts
        ?.reason,
    ).toBe(`The answer did not satisfy: ${when}`);
  });

  it("fires onExhausted once rounds.max askings satisfied no rule", () => {
    const table = compiled(chartOf({ rounds: { max: 3, onExhausted: "gaveUp" } }));
    expect(table.reask?.event).toBe("reask");
    const blank = { forms: { ask: answered({ name: "" }) } };
    expect(
      evaluateTable(table, data({ ...blank, vars: { Name_rounds: 1 } })).proposal,
    ).toMatchObject({ event: "reask", facts: { round: 3, rounds: 3 }, assign: { Name_rounds: 2 } });
    expect(evaluateTable(table, data({ ...blank, vars: { Name_rounds: 2 } })).proposal).toEqual({
      event: "gaveUp",
      facts: { reason: "Give a name that is not blank.", form: "ask", rounds: 3 },
      assign: { Name_rounds: 0 },
    });
  });

  it("leaves an agent state's send-back as it was", () => {
    const table = compiled(chartOf(), true);
    expect(table.reask).toBeUndefined();
  });
});

describe("state.reason", () => {
  it("is a string an expression and a form's message read", () => {
    const table = compiled(
      chartOf({
        asks: {
          ask: {
            kind: "questions",
            message: 'Name it.${state.reason != "" ? " (" + state.reason + ")" : ""}',
            schema: { type: "object", properties: { name: { type: "string" } } },
          },
        },
      }),
    );
    const message = (reason?: string) =>
      evaluateEntry(
        table,
        data({ state: { visit: 2, enteredAt: 0, key: "Name", ...(reason ? { reason } : {}) } }),
      ).forms[0]?.message;
    expect(message()).toBe("Name it.");
    expect(message("Give a name.")).toBe("Name it. (Give a name.)");
  });
});

describe("validating a form leaf that asks again (E1)", () => {
  const errors = (chart: unknown) =>
    validateLibrary({
      "P/process.json": json({ name: "P", version: 1, description: "Name it." }),
      "P/process.fsm.json": json(chart),
    })
      .issues.filter((i) => i.severity === "error")
      .map((i) => `${i.rule} ${i.path.join("/")}: ${i.message}`);

  it("accepts it without the reask transition, and with rounds", () => {
    expect(errors(chartOf())).toEqual([]);
    expect(errors(chartOf({ rounds: { max: 2, onExhausted: "gaveUp" } }))).toEqual([]);
  });

  it("refuses rounds on a leaf whose rules test no answer", () => {
    expect(
      errors(
        chartOf({
          events: [{ event: "named", when: 'forms.ask.status == "answered"' }],
          rounds: { max: 2, onExhausted: "gaveUp" },
        }),
      ),
    ).toEqual([
      'E1 P/Name/rounds: "Name" is not an agent state (no prompt) nor a form leaf whose rules test an answer (forms.<id>.value): rounds send an agent back or ask a form again',
      'E1 P/Name/rounds: rounds send the agent back with "revise": add the transition ["Name", "revise", "Name"]',
    ]);
  });
});

describe("a run where a blank answer is asked again", () => {
  const everyone: AccessPolicy = { can: () => true, hasRole: () => false };
  const at = { instance: "root", state: "Name", key: "ask" };

  it("opens the form again naming why, then a good answer goes on", async () => {
    const files = {
      "P/process.json": json({ name: "P", version: 1, description: "Name it." }),
      "P/process.fsm.json": json(chartOf()),
    };
    const { engine, hash, steps } = await engineFor(files, { policy: everyone });
    const run = await engine.start({ process: hash, actor: user, runId: "r1" });
    const data = engine.data("r1");
    if (!data) throw new Error("no run data");
    const open = () =>
      data.list().find((i) => i.record.type === "request" && i.record.request.status === "open");
    await until(() => !!open());
    expect(open()?.record).toMatchObject({ visit: 1, request: { message: "Name it." } });
    await data.answer(at, { action: "accept", value: { name: "  " } }, user);
    await until(() => open()?.record.visit === 2);
    expect(open()?.record).toMatchObject({
      visit: 2,
      request: { message: "Name it.\n\nGive a name that is not blank.", status: "open" },
    });
    expect(steps.map((s) => [s.event, s.facts?.reason])).toEqual([
      ["reask", "Give a name that is not blank."],
    ]);
    await data.answer(at, { action: "accept", value: { name: "Ada" } }, user);
    expect(await run.finished).toEqual({ status: "completed", event: "named" });
    expect(run.snapshot()[0].variables).toMatchObject({ name: "Ada", Name_rounds: 0 });
  });
});
