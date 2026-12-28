// What a table leaf without a handler does on entry, declared in the chart (definitions/
// event-tables.ts): its forms' texts from the run's data (`${<cel>}`) and their `defaults`, a
// declarative `spawn` (one child per item, `skipIf`), declarative `write`s (instance files and
// shared data), the functions that compose text (`join`, `slug`, `sortBy`), the `shared` view read
// lazily, and what validation (E1, B2) says of them.
// biome-ignore-all lint/suspicious/noTemplateCurlyInString: the tests write CEL interpolations, not JavaScript templates
import { describe, expect, it } from "vitest";
import { tableTrigger } from "../../src/core/table-trigger.ts";
import {
  type CompiledTable,
  compileTable,
  evaluateEntry,
  evaluateTable,
  evaluateWithShared,
  normalizeChart,
  type ProcessState,
  parseTemplate,
  type TableData,
  validateLibrary,
} from "../../src/definitions/index.ts";

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

const data = (over: Partial<TableData> = {}): TableData => ({
  vars: {},
  files: {},
  forms: {},
  children: [],
  state: { visit: 1, enteredAt: 1000, key: "S" },
  ...over,
});

/** A chart whose one leaf `S` is `state`, its events `done` (and `failed`) leaving it. */
function chartOf(state: Record<string, unknown>, extra: Record<string, unknown> = {}) {
  return {
    key: "Doc",
    description: "A document.",
    constants: { topics: "A, B" },
    transitions: [
      ["", "*", "S"],
      ["S", "done", ""],
      ["S", "lost", ""],
    ],
    states: [
      {
        key: "S",
        description: "The state.",
        events: [{ event: "done", when: "true" }],
        ...state,
      },
    ],
    ...extra,
  };
}

function compile(state: Record<string, unknown>, agent = false) {
  const normalized = normalizeChart(chartOf(state));
  expect(normalized.problems).toEqual([]);
  const root = normalized.chart as ProcessState;
  const leaf = (root.states ?? [])[0] as ProcessState;
  return compileTable({
    state: leaf,
    agent,
    ...(root.constants ? { constants: root.constants } : {}),
    parameters: {
      type: "object",
      properties: { title: { type: "string" }, limit: { type: "integer" } },
    },
  });
}

function compiled(state: Record<string, unknown>): CompiledTable {
  const { table, problems } = compile(state);
  expect(problems).toEqual([]);
  return table as CompiledTable;
}

const where = (state: Record<string, unknown>, agent = false) =>
  compile(state, agent).problems.map((p) => `${p.where}: ${p.message.split("\n")[0]}`);

describe("templates", () => {
  it("splits a text into literal parts and ${<cel>} expressions", () => {
    expect(parseTemplate("Plan ${params.title}: ${size(vars.xs)} items")).toEqual([
      "Plan ",
      { expression: "params.title" },
      ": ",
      { expression: "size(vars.xs)" },
      " items",
    ]);
    // A `}` inside a string or a map literal does not end the expression; `$${` is a literal.
    expect(parseTemplate('${"}" + {"a": "b"}["a"]} and $${x}')).toEqual([
      { expression: '"}" + {"a": "b"}["a"]' },
      " and ${x}",
    ]);
    expect(parseTemplate("no end ${vars.x")).toBe("the interpolation at 7 has no closing }");
    expect(parseTemplate("plain")).toEqual(["plain"]);
  });
});

describe("the functions that compose text", () => {
  const table = (when: string) =>
    compiled({ events: [{ event: "done", when }], outputs: { variables: [{ name: "x" }] } });
  const holds = (when: string, vars: Record<string, unknown> = {}) =>
    evaluateTable(table(when), data({ vars })).proposal?.event === "done";

  it("join writes the items as text, numbers and booleans written out", () => {
    expect(holds('join(["a", "b"], ", ") == "a, b"')).toBe(true);
    expect(holds('join([1, true, "x"], "-") == "1-true-x"')).toBe(true);
    expect(holds('join([], ", ") == ""')).toBe(true);
  });

  it("slug makes a name usable in a key or a path", () => {
    expect(holds('slug("  Release Notes, 2.0! ") == "release-notes-2-0"')).toBe(true);
  });

  it("sortBy sorts by a field path, stably, numbers by value, absent values last", () => {
    const vars = {
      xs: [
        { n: 10, s: "b", deep: { k: 2 } },
        { n: 9, s: "a", deep: { k: 1 } },
        { s: "c" },
        { n: 9, s: "z" },
      ],
    };
    expect(holds('join(vars.xs.sortBy("n").map(x, x.s), "") == "azbc"', vars)).toBe(true);
    expect(holds('join(vars.xs.sortBy("s").map(x, x.s), "") == "abcz"', vars)).toBe(true);
    expect(holds('vars.xs.sortBy("deep.k")[0].s == "a"', vars)).toBe(true);
    expect(holds('join(["b", "a"].sortBy(""), "") == "ab"')).toBe(true);
  });
});

describe("form texts and defaults", () => {
  const asks = {
    plan: {
      kind: "questions",
      message: 'Plan "${params.title}" (${size(vars.items)} items, visit ${state.visit})',
      schema: {
        type: "object",
        properties: {
          topics: {
            type: "string",
            description: 'For ${params.title}: ${join(vars.items, ", ")}',
          },
          count: { type: "integer" },
          plain: { type: "string", description: "No interpolation" },
        },
      },
      defaults: { topics: "constants.topics", count: "size(vars.items)" },
    },
  };

  it("evaluates the message, the field descriptions and the defaults when the form opens", () => {
    const table = compiled({ asks, inputs: { variables: [{ name: "items" }] } });
    const plan = evaluateEntry(
      table,
      data({
        vars: { title: "Winter", items: ["x", "y"] },
        state: { visit: 2, enteredAt: 0, key: "S" },
      }),
    );
    expect(plan.problems).toEqual([]);
    expect(plan.forms).toEqual([
      {
        id: "plan",
        message: 'Plan "Winter" (2 items, visit 2)',
        fields: { topics: "For Winter: x, y" },
        defaults: { topics: "A, B", count: 2 },
      },
    ]);
  });

  it("type-checks each interpolation as text and each default as its field's type", () => {
    expect(
      where({
        asks: {
          plan: {
            ...asks.plan,
            message: "Items: ${vars.items.map(i, i)} and ${nope}",
            defaults: { count: '"two"', missing: "1" },
          },
        },
      }),
    ).toEqual([
      "asks.plan.message: is of type list, which is not written as text (a string, a number, a bool)",
      "asks.plan.message: Unknown variable: nope",
      "asks.plan.defaults.count: is of type string, not int",
      'asks.plan.defaults.missing: "missing" is not a field of the form plan',
    ]);
  });

  it("fails the entry when an interpolation fails at run time", () => {
    const table = compiled({ asks });
    const plan = evaluateEntry(table, data({ vars: { title: "W" } }));
    expect(plan.problems[0]).toMatch(/^asks\.plan\.message: No such key: items/);
  });
});

describe("the declarative spawn", () => {
  const spawning = (over: Record<string, unknown> = {}) => ({
    spawns: ["Section"],
    spawn: {
      forEach: "vars.sections",
      key: '"s-" + item.id + "-v" + string(state.visit)',
      process: "Section",
      parameters: { heading: "item.heading", index: "index", title: "params.title" },
      skipIf: '("sections/" + item.id + ".md") in shared && !(item.id in vars.redo)',
      into: "keys",
      ...over,
    },
    events: [
      { event: "done", when: 'children.all(c, c.status == "done")' },
      { event: "lost", when: 'children.exists(c, c.end == "failed")' },
    ],
  });
  const sections = [
    { id: "a", heading: "A" },
    { id: "b", heading: "B" },
    { id: "c", heading: "C" },
  ];

  it("spawns one child per item, but those skipIf holds for, reading shared data lazily", async () => {
    const table = compiled(spawning());
    const reads: string[] = [];
    const shared: Record<string, string> = { "sections/a.md": "A", "sections/b.md": "B" };
    const plan = await evaluateWithShared(
      data({
        vars: { sections, redo: ["b"], title: "T" },
        state: { visit: 2, enteredAt: 0, key: "S" },
      }),
      (path) => {
        reads.push(path);
        return shared[path];
      },
      (d) => evaluateEntry(table, d),
    );
    expect(plan.problems).toEqual([]);
    expect(plan.into).toBe("keys");
    expect(plan.spawns).toEqual([
      { key: "s-b-v2", process: "Section", parameters: { heading: "B", index: 1, title: "T" } },
      { key: "s-c-v2", process: "Section", parameters: { heading: "C", index: 2, title: "T" } },
    ]);
    // Each path once: an absent one reads as absent (`in` is false).
    expect(reads.sort()).toEqual(["sections/a.md", "sections/b.md", "sections/c.md"]);
  });

  it("refuses two items with one key, and a forEach that is not a list", () => {
    const table = compiled(spawning({ key: '"same"', skipIf: undefined }));
    const plan = evaluateEntry(table, data({ vars: { sections, title: "T" } }));
    expect(plan.problems).toEqual([
      'spawn (item 1).key: "same" is the key of an earlier item',
      'spawn (item 2).key: "same" is the key of an earlier item',
    ]);
    expect(
      evaluateEntry(
        compiled(spawning({ forEach: "vars.sections", skipIf: undefined })),
        data({ vars: { sections: "x", title: "T" } }),
      ).problems,
    ).toEqual(["spawn.forEach: gave x, not a list"]);
  });

  it("checks its expressions and that the process is one the state declares", () => {
    expect(
      where({
        ...spawning({ key: "item.id.size()", skipIf: '"yes"', process: "Other" }),
      }),
    ).toEqual([
      "spawn.key: is of type int, not string",
      "spawn.skipIf: is of type string, not bool",
      'spawn.process: "Other" is not a process S declares in its spawns (declared: Section)',
    ]);
    expect(where(spawning(), true)).toContain(
      'spawn: "S" is an agent state: its agent does its work, not a declared spawn',
    );
  });

  it("joins in the table: children is this visit's jobs, with their parameters", () => {
    const table = compiled(spawning());
    expect(table.watch).toContain("job:*");
    const children = [
      { key: "s-a-v1", status: "done", end: "published", parameters: { heading: "A" } },
      { key: "s-b-v1", status: "pending", end: "" },
    ];
    expect(evaluateTable(table, data({ children })).proposal).toBeUndefined();
    children[1].status = "done";
    expect(evaluateTable(table, data({ children })).proposal).toEqual({ event: "done" });
  });
});

describe("declarative writes", () => {
  const writing = (write: unknown[], outputs: unknown[] = [{ path: "doc.md" }]) => ({
    outputs: { files: outputs },
    write,
    events: [{ event: "done", when: 'files["doc.md"] != ""' }],
  });

  it("writes declared files and shared ones from expressions, when their condition holds", async () => {
    const table = compiled(
      writing([
        {
          path: '"doc.md"',
          content:
            '"# " + params.title + "\\n" + join(vars.ids.map(i, shared["sections/" + i + ".md"]), "\\n")',
        },
        {
          path: '"index/" + params.title + ".txt"',
          content: "string(size(vars.ids))",
          shared: true,
        },
        { path: '"skipped.md"', content: '"x"', when: "false", shared: true },
      ]),
    );
    const plan = await evaluateWithShared(
      data({ vars: { title: "T", ids: ["b", "a"] } }),
      (path) => ({ "sections/a.md": "A text", "sections/b.md": "B text" })[path],
      (d) => evaluateEntry(table, d),
    );
    expect(plan.problems).toEqual([]);
    expect(plan.writes).toEqual([
      { path: "doc.md", content: "# T\nB text\nA text", shared: false },
      { path: "index/T.txt", content: "2", shared: true },
    ]);
  });

  it("a missing shared file is a failed entry", async () => {
    const table = compiled(writing([{ path: '"doc.md"', content: 'shared["none.md"]' }]));
    const plan = await evaluateWithShared(
      data(),
      () => undefined,
      (d) => evaluateEntry(table, d),
    );
    expect(plan.problems[0]).toMatch(/^write\[0\]\.content: No such key: none\.md/);
  });

  it("checks that it writes declared outputs, every one of them, and not in an agent state", () => {
    expect(
      where(
        writing(
          [
            { path: '"other.md"', content: '"x"' },
            { path: 'vars.name + ".md"', content: '"x"' },
            { path: '"doc.md"', content: "1" },
          ],
          [{ path: "doc.md" }, { path: "notes.md" }],
        ),
      ),
    ).toEqual([
      'write[0].path: "other.md" is not a declared output file of S (declared: doc.md, notes.md)',
      "write[1].path: a computed path needs a declared output pattern (outputs.files with a wildcard); S declares doc.md, notes.md",
      "write[2].content: is of type int, not string",
      'write: the declared output file "notes.md" is not written: add a write with the path "notes.md"',
    ]);
    // A computed path is fine under a declared pattern.
    expect(
      where(
        writing(
          [
            { path: '"out/" + vars.name + ".md"', content: '"x"' },
            { path: '"doc.md"', content: '"x"' },
          ],
          [{ path: "doc.md" }, { path: "out/*.md" }],
        ),
      ),
    ).toEqual([]);
    expect(where(writing([{ path: '"doc.md"', content: '"x"' }]), true)).toContain(
      'write: "S" is an agent state: its agent writes its outputs',
    );
  });

  it("is refused in the chart without a table, or malformed", () => {
    const chart = chartOf({ events: { done: "Done." }, write: [{ path: '"a"' }] });
    expect(normalizeChart(chart).problems.map((p) => p.message)).toEqual([
      "'write' needs an events table ('events' as a list)",
    ]);
    expect(
      normalizeChart(chartOf({ write: [{ path: '"a"', content: '"b"', mode: 1 }] })).problems.map(
        (p) => p.message,
      ),
    ).toEqual(['write[0] has an unknown field "mode"']);
    expect(
      normalizeChart(chartOf({ spawn: { forEach: "[]", key: '"k"' } })).problems.map(
        (p) => p.message,
      ),
    ).toEqual(["'spawn.process' must be a non-empty string"]);
  });
});

describe("shared in a table's rules", () => {
  it("watches the literal shared paths, or the whole shared data for a computed one", async () => {
    const literal = compiled({
      events: [{ event: "done", when: '"ready" in shared && shared["ready"] == "yes"' }],
    });
    // `"ready" in shared` reads the map itself: the whole shared data is watched.
    expect(literal.watch).toContain("shared:/*");
    const exact = compiled({ events: [{ event: "done", when: 'shared["flags/ready"] == "yes"' }] });
    expect(exact.watch).toContain("shared:/flags/ready");
    const trigger = tableTrigger(exact, undefined, async (path) =>
      path === "flags/ready" ? "yes" : undefined,
    );
    const input = { now: 0, state: { visit: 1, enteredAt: 0, key: "S" }, values: {}, lists: {} };
    expect((await trigger.evaluate(input)).proposal).toEqual({ event: "done" });
    // From the trigger's input, when the key is watched and read there.
    const fromInput = tableTrigger(exact);
    expect(
      (await fromInput.evaluate({ ...input, values: { "shared:/flags/ready": "yes" } })).proposal,
    ).toEqual({ event: "done" });
  });
});

describe("validating declared entries (E1, B2)", () => {
  const library = (state: Record<string, unknown>, extra: Record<string, string> = {}) => ({
    "Doc/process.json": json({ name: "Doc", version: 1, description: "A document." }),
    "Doc/process.fsm.json": json(chartOf(state)),
    "Section/process.json": json({
      name: "Section",
      version: 1,
      description: "A section.",
      parameters: {
        type: "object",
        properties: { heading: { type: "string" }, index: { type: "integer" } },
        required: ["heading"],
        additionalProperties: false,
      },
    }),
    "Section/process.fsm.json": json({
      key: "Section",
      description: "A section.",
      transitions: [
        ["", "*", "W"],
        ["W", "done", ""],
      ],
      states: [{ key: "W", description: "W.", events: [{ event: "done", when: "true" }] }],
    }),
    ...extra,
  });
  // The data-scope rules (D, X: test/definitions/scopes.test.ts) are not what these test.
  const errors = (files: Record<string, string>) =>
    validateLibrary(files)
      .issues.filter((i) => i.severity === "error" && !/^[DX]\d/.test(i.rule))
      .map((i) => `${i.rule} ${i.path.join("/")}: ${i.message.split("\n")[0]}`);
  const spawnState = (parameters: Record<string, string>) => ({
    spawns: ["Section"],
    spawn: { forEach: '["a", "b"]', key: '"k-" + item', process: "Section", parameters },
  });

  it("accepts a spawn whose parameters fit the child's, and a table leaf that writes", () => {
    expect(errors(library(spawnState({ heading: "item", index: "index" })))).toEqual([]);
    expect(
      errors(
        library({
          outputs: { files: [{ path: "doc.md" }] },
          write: [{ path: '"doc.md"', content: '"x"' }],
        }),
      ),
    ).toEqual([]);
  });

  it("checks the parameters' names and types against the child's (B2)", () => {
    expect(errors(library(spawnState({ index: '"one"', extra: "1" })))).toEqual([
      'B2 Doc/S/spawn: spawns "Section": the parameter "index" is of type string, not int',
      'B2 Doc/S/spawn: spawns "Section": the parameter "extra" is not one the child declares',
      'B2 Doc/S/spawn: spawns "Section": the required parameter "heading" is not given',
    ]);
  });

  it("refuses a rule reading shared data by a computed path (E1), not a write or a literal", () => {
    const rule = (when: string, set?: Record<string, string>) =>
      library({ events: [{ event: "done", when, ...(set ? { set } : {}) }] });
    expect(errors(rule('shared["sections/" + vars.id + ".md"] != ""'))).toEqual([
      "E1 Doc/S/events[0].when: reads shared[...] by a computed path, which a rule cannot watch: read it in a write or a spawn (on entry), or name a literal path",
    ]);
    expect(errors(rule("true", { all: '("s/" + vars.id) in shared' }))).toEqual([
      "E1 Doc/S/events[0].set.all: reads shared[...] by a computed path, which a rule cannot watch: read it in a write or a spawn (on entry), or name a literal path",
    ]);
    expect(errors(rule('"flags/ready" in shared && shared["flags/ready"] == "yes"'))).toEqual([]);
    expect(
      errors(
        library({
          outputs: { files: [{ path: "doc.md" }] },
          write: [
            { path: '"doc.md"', content: 'join(["a"].map(i, shared["s/" + i + ".md"]), "")' },
          ],
        }),
      ),
    ).toEqual([]);
  });

  it("refuses a declared write or spawn beside a handler", () => {
    const files = library(
      { outputs: { files: [{ path: "doc.md" }] }, write: [{ path: '"doc.md"', content: '"x"' }] },
      { "Doc/handlers/main/s.ts": "export function S() {}\n" },
    );
    expect(errors(files)).toEqual([
      'E1 Doc/S/write: leaf "S" has a handler in handlers/ and a declared write: the engine does the write only for a leaf without a handler; keep one of them',
    ]);
  });
});
