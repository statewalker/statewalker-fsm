// Data scopes (docs/data-scopes.md): each state's reads and writes, each cell's scope, each
// process's interface, the D and X rules, and the sequence diagram of the definitions.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  analyzeLibrary,
  cellTable,
  dataFlows,
  sequenceDiagram,
  validateLibrary,
} from "../../src/definitions/index.ts";

const json = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;
const EXAMPLES = new URL("../../examples/processes/", import.meta.url).pathname;

/** The example library's files (process folders only). */
function examples(names: string[]): Record<string, string> {
  const files: Record<string, string> = {};
  const walk = (dir: string, rel: string) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full, `${rel}${name}/`);
      else files[`${rel}${name}`] = readFileSync(full, "utf8");
    }
  };
  for (const n of names) walk(join(EXAMPLES, n), `${n}/`);
  return files;
}

/** One process, states given, transitions through them in order. */
function process(
  states: Record<string, unknown>[],
  extra: Record<string, unknown> = {},
  manifest: Record<string, unknown> = {},
  name = "P",
): Record<string, string> {
  const keys = states.map((s) => s.key as string);
  const transitions = [["", "*", keys[0]], ...keys.map((k, i) => [k, "done", keys[i + 1] ?? ""])];
  return {
    [`${name}/process.json`]: json({ name, version: 1, description: "A test.", ...manifest }),
    [`${name}/process.fsm.json`]: json({
      key: name,
      transitions,
      states: states.map((s) => ({ events: [{ event: "done", when: "true" }], ...s })),
      ...extra,
    }),
  };
}

const issues = (files: Record<string, string>, rule: RegExp = /^[DX]\d/) =>
  validateLibrary(files)
    .issues.filter((i) => rule.test(i.rule))
    .map((i) => `${i.severity} ${i.rule} ${i.path.join("/")}: ${i.message}`);

describe("the analysis of a process", () => {
  it("infers Newsletter's reads and writes, its cells' scopes and its interface", () => {
    const { processes } = validateLibrary(examples(["Newsletter", "NewsSection"]));
    const scopes = analyzeLibrary(processes);
    const news = scopes.get("Newsletter");
    if (!news) throw new Error("no Newsletter");
    const plan = news.states.find((s) => s.key === "Plan");
    // Its re-ask counter is the engine's cell.
    expect(plan?.writes).toEqual(["var:Plan_rounds", "var:note", "var:redo", "var:sections"]);
    expect(news.cells.find((c) => c.id === "var:Plan_rounds")?.engine).toBe(true);
    expect(plan?.roles).toEqual(["person"]);
    const compose = news.states.find((s) => s.key === "Compose");
    // Its rule tests the file it writes: a read-write cell.
    expect(compose?.reads).toEqual(["file:/newsletter.md", "var:sections"]);
    expect(compose?.writes).toEqual(["file:/newsletter.md"]);
    expect(compose?.sharedReads).toEqual(["sections/*.md"]);
    const sections = news.states.find((s) => s.key === "Sections");
    expect(sections?.spawn).toMatchObject({ processes: ["NewsSection"], forEach: "vars.sections" });
    expect(sections?.spawn?.parameters.find((p) => p.name === "id")?.perItem).toBe(true);
    expect(sections?.joins).toBe(true);
    const cell = news.cells.find((c) => c.id === "var:sections");
    expect(cell?.scope).toEqual(["Newsletter"]);
    expect(cell?.writers).toEqual(["Plan"]);
    expect(cell?.readers).toEqual(["Compose", "Review", "Sections"]);
    expect(news.interface.imports.parameters).toEqual([{ name: "title", required: true }]);
    expect(news.interface.imports.shared).toEqual(["sections/*.md"]);
    const section = scopes.get("NewsSection");
    expect(section?.interface.exports.shared).toEqual([{ path: "sections/*.md", keys: ["id"] }]);
    expect(section?.interface.exports.ends.sort()).toEqual(["dropped", "published"]);
    expect(dataFlows(news)).toContainEqual({ cell: "var:sections", from: "Plan", to: "Compose" });
    expect(cellTable(news)).toContain("var sections");
  });

  it("is clean for the examples: Newsletter declares its shared cells at its root", () => {
    expect(issues(examples(["Newsletter", "NewsSection"]))).toEqual([]);
  });
});

describe("scope rules", () => {
  const writer = { key: "A", events: [{ event: "done", when: "true", set: { x: "1" } }] };
  const reader = { key: "B", events: [{ event: "done", when: "vars.x == 1" }] };

  it("D1: a cell two states use is declared at their common ancestor", () => {
    expect(issues(process([writer, reader]))).toEqual([
      'warning D1 P: "P" scopes cells its states share without declaring them: variable x (A, B); declare them in its cells (or inputs/outputs)',
    ]);
    expect(issues(process([writer, reader], { cells: { variables: [{ name: "x" }] } }))).toEqual(
      [],
    );
  });

  it("D1: a declaration below the common ancestor does not count", () => {
    const files = {
      "P/process.json": json({ name: "P", version: 1, description: "A test." }),
      "P/process.fsm.json": json({
        key: "P",
        transitions: [
          ["", "*", "G"],
          ["G", "done", "B"],
          ["B", "done", ""],
        ],
        states: [
          {
            key: "G",
            cells: { variables: [{ name: "x" }] },
            transitions: [
              ["", "*", "A"],
              ["A", "done", ""],
            ],
            states: [writer],
            events: { done: "Done." },
          },
          reader,
        ],
      }),
    };
    expect(issues(files)).toEqual([
      'warning D1 P: "P" scopes cells its states share without declaring them: variable x (A, B) (declared only at G); declare them in its cells (or inputs/outputs)',
      'warning D5 P/G: "G" groups states that share no cell (1 cross it): ungroup them, or group the states that share data',
    ]);
  });

  it("D5: a cell one leaf of a group writes and another reads is shared, whoever else reads it", () => {
    const group = (states: Record<string, unknown>[]) => ({
      "P/process.json": json({ name: "P", version: 1, description: "A test." }),
      "P/process.fsm.json": json({
        key: "P",
        cells: { variables: [{ name: "x" }] },
        transitions: [
          ["", "*", "G"],
          ["G", "done", "B"],
          ["B", "done", ""],
        ],
        states: [
          {
            key: "G",
            transitions: [
              ["", "*", "A"],
              ["A", "done", "C"],
              ["C", "done", ""],
            ],
            states,
            events: { done: "Done." },
          },
          reader,
        ],
      }),
    });
    expect(issues(group([writer, { ...reader, key: "C" }]))).toEqual([]);
    expect(issues(group([writer, { ...writer, key: "C" }]))).toContain(
      'warning D5 P/G: "G" groups states that share no cell (1 cross it): ungroup them, or group the states that share data',
    );
  });

  it("D5: a group whose own states go round is a stage, whatever crosses it", () => {
    const group = (back: string[][]) => ({
      "P/process.json": json({ name: "P", version: 1, description: "A test." }),
      "P/process.fsm.json": json({
        key: "P",
        cells: { variables: [{ name: "x" }] },
        transitions: [
          ["", "*", "G"],
          ["G", "done", "B"],
          ["B", "done", ""],
        ],
        states: [
          {
            key: "G",
            transitions: [["", "*", "A"], ["A", "done", "C"], ["C", "done", ""], ...back],
            states: [writer, { ...writer, key: "C", events: { done: "Done.", again: "Again." } }],
            events: { done: "Done." },
          },
          reader,
        ],
      }),
    });
    const d5 = (back: string[][]) => issues(group(back)).filter((x) => x.includes(" D5 "));
    expect(d5([])).toHaveLength(1);
    expect(d5([["C", "again", "A"]])).toEqual([]);
    // a state sent back to itself is no stage
    expect(d5([["C", "again", "C"]])).toHaveLength(1);
  });

  it("D5: a phase composite that declares the outputs its leaves write hides them; one declaring nothing does not", () => {
    const phase = (declared: Record<string, unknown>) => ({
      "P/process.json": json({ name: "P", version: 1, description: "A test." }),
      "P/process.fsm.json": json({
        key: "P",
        cells: { variables: [{ name: "x" }] },
        transitions: [
          ["", "*", "G"],
          ["G", "done", "B"],
          ["B", "done", ""],
        ],
        states: [
          {
            key: "G",
            ...declared,
            transitions: [
              ["", "*", "A"],
              ["A", "done", ""],
            ],
            states: [writer],
            events: { done: "Done." },
          },
          reader,
        ],
      }),
    });
    expect(issues(phase({}))).toEqual([
      'warning D5 P/G: "G" groups states that share no cell (1 cross it): ungroup them, or group the states that share data',
    ]);
    expect(issues(phase({ outputs: { variables: [{ name: "x" }] } }))).toEqual([]);
    // an output it declares that no leaf of it writes hides nothing
    expect(issues(phase({ outputs: { variables: [{ name: "y" }] } }))).toEqual([
      'warning D5 P/G: "G" groups states that share no cell (1 cross it): ungroup them, or group the states that share data',
    ]);
    const { processes } = validateLibrary(phase({ outputs: { variables: [{ name: "x" }] } }));
    const g = analyzeLibrary(processes)
      .get("P")
      ?.contracts.find((c) => c.path.join("/") === "P/G");
    expect(g?.outputs).toEqual(["var:x"]);
  });

  it("D2: a cell declared where only one child uses it", () => {
    expect(
      issues(process([writer, { key: "C" }], { cells: { variables: [{ name: "x" }] } })),
    ).toEqual([
      'warning D2 P: "P" declares variable x in its cells, but only "A" uses it: declare it lower',
    ]);
  });

  it("D2: an optional file read of a leaf counts as a use, like an optional variable read", () => {
    const from = {
      key: "A",
      outputs: { files: [{ path: "notes.md" }] },
      events: { done: "Done." },
    };
    const maybe = { key: "B", inputs: { files: [{ path: "notes.md", required: false }] } };
    const cells = { cells: { files: [{ path: "notes.md" }] } };
    expect(issues(process([from, maybe], cells)).filter((x) => / D2 /.test(x))).toEqual([]);
  });

  it("D3: a read with no writer, unless it is a parameter or an import", () => {
    const none = { parameters: { type: "object", properties: {} } };
    expect(issues(process([reader], {}, none))).toEqual([
      "error D3 P: reads cells no state writes: variable x (B); write them in a state, make them parameters, or import them (process.json imports)",
    ]);
    // Without a parameter schema any start value may come in, and a person may upload a file.
    expect(issues(process([reader]))[0]).toMatch(/^warning D3 P: .*variable x \(B\)/);
    const params = { parameters: { type: "object", properties: { x: { type: "integer" } } } };
    expect(issues(process([reader], {}, params))).toEqual([]);
    const fileReader = { key: "B", inputs: { files: [{ path: "brief.md" }] } };
    expect(
      issues(process([fileReader], {}, { imports: { files: [{ path: "brief.md" }] } })),
    ).toEqual([]);
  });

  it("exempts the engine's cells: a rounds counter and the agent's event claim", () => {
    const agent = {
      key: "A",
      agent: {},
      outputs: { variables: [{ name: "event" }] },
      rounds: { max: 2, onExhausted: "stuck" },
      events: [{ event: "done", when: 'outputs.event == "done"' }],
    };
    const files = process([agent]);
    const chart = JSON.parse(files["P/process.fsm.json"]);
    chart.transitions.push(["A", "revise", "A"], ["A", "stuck", ""]);
    files["P/process.fsm.json"] = json(chart);
    files["P/prompts/A.md"] = "Do it.\n";
    const scopes = analyzeLibrary(validateLibrary(files).processes).get("P");
    expect(
      scopes?.cells
        .filter((c) => c.engine)
        .map((c) => c.id)
        .sort(),
    ).toEqual(["var:A_rounds", "var:event"]);
    expect(issues(files)).toEqual([]);
  });

  it("D4: one creator per cell", () => {
    const a = {
      key: "A",
      outputs: { variables: [{ name: "x", creates: true }] },
      events: [{ event: "done", when: "true", set: { x: "1" } }],
    };
    const b = { ...a, key: "B" };
    expect(issues(process([a, b], { cells: { variables: [{ name: "x" }] } }))).toEqual([
      "warning D4 P: variable x is created by A and B: one state creates a cell",
    ]);
  });

  it("refuses `cells` on a leaf (F2)", () => {
    expect(issues(process([{ key: "A", cells: { variables: [{ name: "x" }] } }]), /F2/)).toEqual([
      "error F2 P/A: 'cells' belong to a composite state or the root: what its substates share",
    ]);
  });
});

describe("process interfaces", () => {
  /** A parent fanning out children of `Child`, which write shared `path`. */
  function fanOut(path: string, parameters: Record<string, string>, exports?: unknown) {
    return {
      ...process(
        [
          {
            key: "Fan",
            spawns: ["Child"],
            spawn: { forEach: '["a", "b"]', key: '"k-" + item', process: "Child", parameters },
            events: [{ event: "done", when: 'children.all(c, c.status == "done")' }],
          },
        ],
        {},
        {},
        "Parent",
      ),
      ...process(
        [{ key: "W", write: [{ path, content: '"x"', shared: true }] }],
        {},
        {
          parameters: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
          ...(exports ? { exports } : {}),
        },
        "Child",
      ),
    };
  }

  it("X1: a fan-out's children write one shared path unless it is keyed per item", () => {
    expect(issues(fanOut('"out.md"', { id: "item" }))).toEqual([
      'error X1 Parent/Fan: spawns one "Child" per item of ["a", "b"], and each writes shared "out.md": the children overwrite each other; key the path by a parameter bound to the item, or declare it merge-safe in Child\'s exports',
    ]);
    expect(issues(fanOut('"out/" + params.id + ".md"', { id: "item" }))).toEqual([]);
    expect(issues(fanOut('"out/" + params.id + ".md"', { id: '"same"' }))[0]).toContain(
      "keyed by id, which no parameter binds per item",
    );
    expect(
      issues(fanOut('"out.md"', { id: "item" }, { shared: [{ path: "out.md", merge: true }] })),
    ).toEqual([]);
  });

  it("X1: two processes of one parent write one shared path", () => {
    const files = {
      ...process(
        [
          { key: "S1", spawns: ["A"], events: { done: "Done." } },
          { key: "S2", spawns: ["B"], events: { done: "Done." } },
        ].map((s) => ({ ...s, events: [{ event: "done", when: "true" }] })),
        {},
        {},
        "Parent",
      ),
      ...process(
        [{ key: "W", write: [{ path: '"r.md"', content: '"a"', shared: true }] }],
        {},
        {},
        "A",
      ),
      ...process(
        [{ key: "W", write: [{ path: '"r.md"', content: '"b"', shared: true }] }],
        {},
        {},
        "B",
      ),
    };
    expect(issues(files)).toEqual([
      'error X1 Parent: "A" and "B" both write shared "r.md" in one run: give each its own path, or declare both merge-safe in their exports',
    ]);
  });

  it("X2: a shared read that no process writes; X3: undeclared exports", () => {
    expect(
      issues(process([{ key: "R", events: [{ event: "done", when: '"x.md" in shared' }] }])),
    ).toEqual(['error X2 P: reads shared "x.md", which no process of the library writes']);
    const declared = issues(
      fanOut('"out/" + params.id + ".md"', { id: "item" }, { shared: [{ path: "other.md" }] }),
      /X3/,
    );
    expect(declared).toEqual([
      'warning X3 Child: writes shared "out/*.md", not in its exports (process.json)',
      'warning X3 Child: exports shared "other.md", which no state writes',
    ]);
  });

  it("refuses a malformed interface in process.json (F1)", () => {
    expect(
      issues(
        process([{ key: "A" }], {}, { imports: { vars: [] }, exports: { shared: [{ path: 1 }] } }),
        /F1/,
      ),
    ).toEqual([
      expect.stringContaining('unknown field "imports.vars"'),
      expect.stringContaining("exports.shared[0] must be an object with a string path"),
    ]);
  });
});

describe("the sequence diagram", () => {
  it("shows Newsletter's spawn of one NewsSection per section, its join and the shared data", () => {
    const { processes } = validateLibrary(examples(["Newsletter", "NewsSection"]));
    const charts = new Map([...processes].map(([n, p]) => [n, p.chart]));
    const text = sequenceDiagram(analyzeLibrary(processes), charts, "Newsletter");
    expect(text.split("\n")[0]).toBe("sequenceDiagram");
    expect(text).toContain("participant Newsletter as Newsletter");
    expect(text).toContain("participant NewsSection as NewsSection");
    expect(text).toContain("loop each item of vars.sections");
    expect(text).toContain(
      "Newsletter->>+NewsSection: Sections spawns NewsSection (title, id, heading, note)",
    );
    expect(text).toContain("NewsSection->>Shared: Publish writes sections/*.md");
    expect(text).toContain("NewsSection-->>-Newsletter: dropped | published (Sections joins)");
    expect(text).toContain("Shared-->>Newsletter: Compose reads sections/*.md");
    expect(text).toContain("Note over Newsletter: again: Review —redo→ Sections");
    // The spawn comes after the plan, and the composition after the join.
    expect(text.indexOf("Plan: asks outline")).toBeLessThan(text.indexOf("spawns NewsSection"));
    expect(text.indexOf("(Sections joins)")).toBeLessThan(text.indexOf("Compose reads"));
  });

  it("draws one participant per role: the form's addressee, else the state's roles, else the chart's one role", () => {
    const form = (id: string, extra: Record<string, unknown> = {}) => ({
      [id]: {
        kind: "questions",
        message: "Decide.",
        schema: { type: "object", properties: { ok: { type: "boolean" } } },
        ...extra,
      },
    });
    const files = process(
      [
        {
          key: "FillIn",
          asks: form("fillIn"),
          events: [{ event: "done", when: 'forms.fillIn.status == "answered"' }],
        },
        {
          key: "ManagerReview",
          roles: ["manager"],
          asks: form("managerReview"),
          events: [{ event: "done", when: 'forms.managerReview.status == "answered"' }],
        },
        {
          key: "FinanceReview",
          asks: form("financeReview", { addressee: { roles: ["finance team"] } }),
          events: [{ event: "done", when: 'forms.financeReview.status == "answered"' }],
        },
      ],
      { roles: ["requester"] },
    );
    const { processes } = validateLibrary(files);
    const charts = new Map([...processes].map(([n, p]) => [n, p.chart]));
    const text = sequenceDiagram(analyzeLibrary(processes), charts, "P");
    expect(text).toContain("actor role_requester as requester");
    expect(text).toContain("actor role_manager as manager");
    expect(text).toContain("actor role_finance_team as finance team");
    expect(text).not.toContain("actor Person");
    expect(text).toContain("P->>role_requester: FillIn: asks fillIn");
    expect(text).toContain("P->>role_manager: ManagerReview: asks managerReview");
    expect(text).toContain("role_finance_team-->>P: answers financeReview");
  });

  it("keeps one Person when no role is declared", () => {
    const files = process([
      {
        key: "Ask",
        asks: {
          a: {
            kind: "questions",
            message: "?",
            schema: { type: "object", properties: { x: { type: "string" } } },
          },
        },
        events: [{ event: "done", when: 'forms.a.status == "answered"' }],
      },
    ]);
    const { processes } = validateLibrary(files);
    const text = sequenceDiagram(
      analyzeLibrary(processes),
      new Map([...processes].map(([n, p]) => [n, p.chart])),
      "P",
    );
    expect(text).toContain("actor Person");
    expect(text).toContain("P->>Person: Ask: asks a");
  });
});
