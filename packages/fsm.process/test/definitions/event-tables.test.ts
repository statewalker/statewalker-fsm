// Declarative events tables (definitions/event-tables.ts, core/table-trigger.ts): the chart's
// shape, the CEL environment and its checks, the watches derived from the expressions, and one
// evaluation's outcome (the first rule that holds, a bounded send-back, the exhaustion event).
import { describe, expect, it } from "vitest";
import { outputSchema } from "../../src/agents/prompt.ts";
import { tableData, tableTrigger } from "../../src/core/table-trigger.ts";
import {
  type CompiledTable,
  compileTable,
  evaluateTable,
  hasMarkdownHeading,
  normalizeChart,
  normalizeText,
  type ProcessState,
  type TableData,
  validateLibrary,
} from "../../src/definitions/index.ts";

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/** A chart of one agent leaf `Draft` with a table, its parent's transitions given. */
function draftChart(draft: Record<string, unknown>, transitions?: string[][]) {
  return {
    key: "Doc",
    description: "Write a document.",
    constants: { minNotes: 1, allowed: { draft: ["review"] } },
    transitions: transitions ?? [
      ["", "*", "Draft"],
      ["Draft", "approved", ""],
      ["Draft", "rejected", ""],
      ["Draft", "revise", "Draft"],
      ["Draft", "stuck", ""],
    ],
    states: [
      {
        key: "Draft",
        description: "Draft it.",
        outcome: "doc.md is written.",
        outputs: {
          files: [{ path: "doc.md" }],
          variables: [
            { name: "event" },
            { name: "notes", schema: { type: "array", items: { type: "string" } } },
            { name: "tries", schema: { type: "integer" } },
          ],
        },
        events: [
          {
            event: "approved",
            when: 'outputs.event == "approved" && size(outputs.notes) >= constants.minNotes && hasHeading(files["doc.md"], "Summary")',
            message: "approved needs a note and a ## Summary",
            set: { count: "outputs.tries + 1", first: "outputs.notes[0]" },
          },
          {
            event: "rejected",
            when: 'outputs.event == "rejected"',
            message: "rejected needs a reason",
          },
        ],
        rounds: { max: 3, onExhausted: "stuck" },
        ...draft,
      },
    ],
  };
}

function compiled(chart: unknown, key = "Draft", agent = true): CompiledTable {
  const normalized = normalizeChart(chart);
  expect(normalized.problems).toEqual([]);
  const root = normalized.chart as ProcessState;
  const state = (root.states ?? []).find((s) => s.key === key) as ProcessState;
  const { table, problems } = compileTable({
    state,
    agent,
    ...(root.constants ? { constants: root.constants } : {}),
    parameters: {
      type: "object",
      properties: { threshold: { type: "integer" }, mode: { type: "string" } },
    },
  });
  expect(problems).toEqual([]);
  return table as CompiledTable;
}

const data = (over: Partial<TableData> = {}): TableData => ({
  vars: {},
  files: {},
  forms: {},
  children: [],
  state: { visit: 1, enteredAt: 1000, key: "Draft" },
  ...over,
});

describe("the chart's events table", () => {
  it("declares its events, its rounds' events and its timers', and types the output event as their enum", () => {
    const { chart, problems } = normalizeChart(draftChart({ after: { "1h": "late" } }));
    expect(problems).toEqual([]);
    const draft = chart?.states?.[0] as ProcessState;
    expect(draft.table?.map((r) => r.event)).toEqual(["approved", "rejected"]);
    expect(Object.keys(draft.events ?? {})).toEqual([
      "approved",
      "rejected",
      "revise",
      "stuck",
      "late",
    ]);
    expect(draft.events?.approved.condition).toMatch(/^outputs.event == "approved"/);
    const event = draft.outputs?.variables?.find((v) => v.name === "event");
    expect(event?.schema).toEqual({ type: "string", enum: ["approved", "rejected"] });
    // The agent's output schema carries it.
    expect(outputSchema(draft.outputs).properties?.event).toEqual({
      type: "string",
      enum: ["approved", "rejected"],
    });
    // Normalizing the normalized chart again changes nothing.
    expect(normalizeChart(chart).chart).toEqual(chart);
  });

  it("reports malformed rules and rounds", () => {
    const { problems } = normalizeChart(
      draftChart({
        events: [{ event: "approved" }, { event: "x", when: "true", sett: {} }, "y"],
        rounds: { max: 0, onExhausted: "stuck" },
      }),
    );
    expect(problems.map((p) => p.message)).toEqual([
      'events[0] ("approved") has no "when" expression (write "true" for always)',
      'events[1] has an unknown field "sett"',
      "events[2] must be an object { event, when, message?, reason?, set? }",
      "'rounds.max' must be a whole number of at least 1",
    ]);
  });
});

describe("compileTable", () => {
  it("derives its watches: the outputs, the forms, the variables read, the files, jobs, the counter", () => {
    const table = compiled(draftChart({}));
    expect(table.watch).toEqual([
      "var:event",
      "var:notes",
      "var:tries",
      "var:Draft_rounds",
      "file:/doc.md",
    ]);
    const routes = compiled(
      draftChart({
        events: [
          {
            event: "approved",
            when: 'vars.amount > params.threshold && children.all(c, c.status == "done")',
          },
        ],
        rounds: undefined,
      }),
    );
    expect(routes.watch).toEqual([
      "var:event",
      "var:notes",
      "var:tries",
      "var:amount",
      "var:threshold",
      "var:mode",
      "job:*",
    ]);
    const dynamic = compiled(
      draftChart({
        events: [{ event: "approved", when: 'vars["a" + "b"] == 1' }],
        rounds: undefined,
      }),
    );
    expect(dynamic.watch).toEqual(["var:*"]);
  });

  it("type-checks every expression against the state's declarations", () => {
    const chart = normalizeChart(
      draftChart({
        events: [
          { event: "approved", when: "outputs.notez == []" },
          { event: "approved", when: "outputs.event" },
          { event: "rejected", when: "size(outputs.notes) > 0", set: { tries: '"many"' } },
          { event: "rejected", when: 'files["other.md"] != ""' },
          { event: "rejected", when: "outputs.event == " },
        ],
      }),
    ).chart as ProcessState;
    const { problems } = compileTable({ state: chart.states?.[0] as ProcessState, agent: true });
    expect(problems.map((p) => p.where)).toEqual([
      "events[0].when",
      "events[1].when",
      "events[2].set.tries",
      "events[3]",
      "events[4].when",
    ]);
    expect(problems[0].message).toMatch(/No such key: notez/);
    expect(problems[1].message).toBe("is of type string, not bool");
    expect(problems[2].message).toBe("is of type string, not int");
    expect(problems[3].message).toMatch(
      /files\["other.md"\] is not a declared input or output file/,
    );
  });
});

describe("evaluateTable", () => {
  const table = compiled(draftChart({}));
  const doc = "# Doc\n\n## Summary\n\nIt works.\n";

  it("fires the first rule that holds, its assignments converted back (int as number)", () => {
    const outcome = evaluateTable(
      table,
      data({
        vars: { event: "approved", notes: ["a note"], tries: 2 },
        files: { "doc.md": doc },
      }),
    );
    expect(outcome).toEqual({
      proposal: { event: "approved", assign: { count: 3, first: "a note" } },
    });
  });

  it("sends the agent back with the message of the event it claimed, then fires onExhausted", () => {
    const claimed = { vars: { event: "approved", notes: [], tries: 1 }, files: { "doc.md": doc } };
    const first = evaluateTable(table, data(claimed));
    expect(first.proposal).toMatchObject({
      event: "revise",
      facts: { reason: "approved needs a note and a ## Summary", round: 2, rounds: 3 },
      assign: { Draft_rounds: 1 },
    });
    const second = evaluateTable(
      table,
      data({ ...claimed, vars: { ...claimed.vars, Draft_rounds: 1 } }),
    );
    expect(second.proposal).toMatchObject({ event: "revise", assign: { Draft_rounds: 2 } });
    const spent = evaluateTable(
      table,
      data({ ...claimed, vars: { ...claimed.vars, Draft_rounds: 2 } }),
    );
    expect(spent.proposal).toMatchObject({ event: "stuck", assign: { Draft_rounds: 0 } });
    // An event no rule names: the first rule's message.
    const unknown = evaluateTable(table, data({ vars: { event: "maybe" } }));
    expect(unknown.proposal?.facts?.reason).toMatch(/^approved needs a note/);
  });

  it("counts a run-time error as not holding, and gives its text in the reason", () => {
    // notes missing: outputs.notes is an error, not a crash.
    const outcome = evaluateTable(
      table,
      data({ vars: { event: "approved" }, files: { "doc.md": doc } }),
    );
    const reason = outcome.proposal?.facts?.reason as string;
    expect(reason.split("\n")[0]).toBe("approved needs a note and a ## Summary");
    expect(reason).toMatch(/approved: No such key: notes/);
  });

  it("resets the counter when an event fires after a send-back", () => {
    const outcome = evaluateTable(
      table,
      data({
        vars: { event: "rejected", Draft_rounds: 2 },
      }),
    );
    expect(outcome.proposal).toEqual({ event: "rejected", assign: { Draft_rounds: 0 } });
  });

  it("fails an agent state without rounds, and lets any other state wait", () => {
    const noRounds = compiled(draftChart({ rounds: undefined }));
    expect(evaluateTable(noRounds, data({ vars: { event: "rejected" } })).proposal).toBeDefined();
    expect(evaluateTable(noRounds, data({ vars: {} })).failure).toMatch(/^approved needs a note/);
    const plain = compiled(draftChart({ rounds: undefined }), "Draft", false);
    expect(evaluateTable(plain, data({ vars: {} }))).toEqual({});
  });

  it("reads forms, parameters as integers, children, the visit and the constants", () => {
    const chart = draftChart({
      outputs: undefined,
      rounds: undefined,
      asks: {
        ok: {
          kind: "approval",
          message: "OK?",
          schema: {
            type: "object",
            properties: { decision: { type: "string" }, comment: { type: "string" } },
          },
        },
      },
      events: [
        {
          event: "approved",
          when: 'forms.ok.status == "answered" && forms.ok.value.decision == "approve"',
          set: { by: "state.visit + 1" },
        },
        {
          event: "rejected",
          when: 'forms.ok.status == "declined" || vars.amount > params.threshold || children.exists(c, c.end == "failed") || "draft" in constants.allowed',
          reason: 'forms.ok.reason != "" ? forms.ok.reason : "other"',
        },
      ],
    });
    const table = compiled(chart, "Draft", false);
    // A form leaf whose rules test an answer asks it again: its counter is watched too.
    expect(table.watch).toEqual([
      "var:amount",
      "var:threshold",
      "var:mode",
      "var:Draft_rounds",
      "form:ok",
      "job:*",
    ]);
    expect(
      evaluateTable(
        table,
        data({ forms: { ok: { status: "answered", value: { decision: "approve" }, reason: "" } } }),
      ).proposal,
    ).toEqual({ event: "approved", assign: { by: 2 } });
    expect(
      evaluateTable(
        table,
        data({ forms: { ok: { status: "declined", value: {}, reason: "busy" } } }),
      ).proposal,
    ).toEqual({ event: "rejected", facts: { reason: "busy" } });
    // An unanswered form reads as status "none".
    expect(
      evaluateTable(table, data({ vars: { amount: 5, threshold: 3 } })).proposal?.facts,
    ).toEqual({ reason: "other" });
  });
});

describe("the table trigger", () => {
  it("builds its data from a trigger's input: variables, files, forms, this visit's jobs", async () => {
    const table = compiled(
      draftChart({
        rounds: undefined,
        events: [
          { event: "approved", when: 'children.all(c, c.status == "done") && size(children) == 1' },
        ],
      }),
      "Draft",
      false,
    );
    const input = {
      now: 0,
      state: { visit: 2, enteredAt: 5, key: "Draft" },
      values: {
        "var:event": "approved",
        "file:/doc.md": "# Doc",
        "job:a": { status: "done", outcome: { instance: "root.1", event: "ok" } },
        "job:b": { status: "pending" },
        "job:agent": { status: "done" },
      },
      lists: { "job:*": [{ name: "a" }, { name: "b" }, { name: "agent" }] },
    };
    const origins: Record<string, { kind: string; by: { state: string; visit: number } }> = {
      a: { kind: "spawn", by: { state: "Draft", visit: 2 } },
      b: { kind: "spawn", by: { state: "Draft", visit: 1 } },
      agent: { kind: "agent", by: { state: "Draft", visit: 2 } },
    };
    const d = tableData(table, input, (k) => origins[k]);
    expect(d.children).toEqual([
      { key: "a", status: "done", end: "ok", outcome: { instance: "root.1", event: "ok" } },
    ]);
    expect(d.files).toEqual({ "doc.md": "# Doc" });
    const trigger = tableTrigger(table, (k) => origins[k]);
    expect(trigger.watch).toEqual(table.watch);
    expect((await trigger.evaluate(input)).proposal).toEqual({ event: "approved" });
  });

  it("rejects an evaluation of an agent state where nothing holds and no rounds are given", async () => {
    const table = compiled(draftChart({ rounds: undefined }));
    const trigger = tableTrigger(table);
    await expect(
      trigger.evaluate({ now: 0, state: { visit: 1 }, values: {}, lists: {} }),
    ).rejects.toThrow(/no event of the table holds: approved needs a note/);
  });
});

describe("the functions", () => {
  it("normalize, containsLoose, parse, lines, hasHeading, trim", () => {
    expect(normalizeText("  Hello,   World!\n")).toBe("hello world");
    expect(hasMarkdownHeading("# T\n\n## Probable  cause ##\n", "probable cause")).toBe(true);
    expect(hasMarkdownHeading("# T\n\nProbable cause\n", "## Probable cause")).toBe(false);
    const table = compiled(
      draftChart({
        rounds: undefined,
        events: [
          {
            event: "approved",
            when: 'containsLoose(files["doc.md"], "WORKS!") && size(parse(outputs.event)) == 2 && lines(files["doc.md"]).size() == 3 && trim("  a ") == "a" && normalize("A-b") == "a b"',
          },
        ],
      }),
    );
    expect(
      evaluateTable(
        table,
        data({ vars: { event: "[1, 2]" }, files: { "doc.md": "# Doc\nit  works\n" } }),
      ).proposal,
    ).toEqual({ event: "approved" });
  });
});

describe("validating a library with tables (P1, E1)", () => {
  const library = (
    draft: Record<string, unknown> = {},
    extra: Record<string, string> = {},
  ): Record<string, string> => ({
    "Doc/process.json": json({ name: "Doc", version: 1, description: "Write a document." }),
    "Doc/process.fsm.json": json(draftChart(draft)),
    "Doc/prompts/Draft.md": "Draft it.\n",
    ...extra,
  });
  const errors = (files: Record<string, string>) =>
    validateLibrary(files)
      .issues.filter((i) => i.severity === "error")
      .map((i) => `${i.rule} ${i.path.join("/")}: ${i.message.split("\n")[0]}`);

  it("accepts a leaf with a table and no trigger", () => {
    expect(errors(library())).toEqual([]);
  });

  it("refuses a table beside a trigger export, events with no transition, rounds without their transitions", () => {
    const trigger = {
      "Doc/triggers/doc.ts": `import { observe } from "@statewalker/fsm.process/triggers";\nexport const Draft = observe({ watch: ["var:event"] }, () => "approved");\n`,
    };
    expect(errors(library({}, trigger))).toEqual([
      'E1 Doc/Draft: leaf "Draft" has an events table and a trigger in triggers/: keep one of them',
    ]);
    const files = library();
    files["Doc/process.fsm.json"] = json(
      draftChart({}, [
        ["", "*", "Draft"],
        ["Draft", "approved", ""],
      ]),
    );
    expect(errors(files)).toEqual([
      'E1 Doc/Draft/events[1]: the event "rejected" has no transition from Draft',
      'E1 Doc/Draft/rounds: rounds send the agent back with "revise": add the transition ["Draft", "revise", "Draft"]',
      'E1 Doc/Draft/rounds: the event "stuck" (onExhausted) has no transition from Draft',
    ]);
  });

  it("refuses rounds on a state that is not an agent state, and reports an expression with its path", () => {
    const files = library({
      events: [
        { event: "approved", when: "outputs.nope" },
        { event: "rejected", when: "true" },
      ],
    });
    delete files["Doc/prompts/Draft.md"];
    expect(errors(files)).toEqual([
      "E1 Doc/Draft/events[0].when: No such key: nope",
      'E1 Doc/Draft/rounds: "Draft" is not an agent state (no prompt) nor a form leaf whose rules test an answer (forms.<id>.value): rounds send an agent back or ask a form again',
    ]);
  });

  it("still refuses a leaf with neither a trigger nor a table (P1)", () => {
    const files = library();
    files["Doc/process.fsm.json"] = json({
      ...draftChart({}),
      states: [{ key: "Draft", description: "Draft it.", events: { approved: "Done." } }],
      transitions: [
        ["", "*", "Draft"],
        ["Draft", "approved", ""],
      ],
    });
    delete files["Doc/prompts/Draft.md"];
    expect(errors(files)).toContain(
      'P1 Doc/Draft: leaf "Draft" has no trigger in triggers/ and no events table',
    );
  });
});
