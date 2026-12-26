import { describe, expect, it } from "vitest";
import { normalizeEvent, validateLibrary } from "../../src/definitions/index.ts";
import { type Files, validLibrary, withFile, withJson } from "./fixtures.ts";

function errorRules(files: Files): string[] {
  return validateLibrary(files)
    .issues.filter((i) => i.severity === "error")
    .map((i) => i.rule);
}

const stateOf = (chart: any, key: string) => chart.states.find((s: any) => s.key === key);

describe("validateLibrary", () => {
  it("accepts a valid library", () => {
    const result = validateLibrary(validLibrary());
    expect(result.issues.filter((i) => i.severity === "error")).toEqual([]);
    expect(result.valid).toBe(true);
    expect([...result.processes.keys()].sort()).toEqual(["Check", "Review"]);
  });

  describe("manifest (F1)", () => {
    it("fails on a missing process.json", () => {
      expect(errorRules(withFile(validLibrary(), "Check/process.json", undefined))).toContain("F1");
    });
    it("fails on a name that is not the folder's", () => {
      const files = withJson(validLibrary(), "Check/process.json", (m) => {
        m.name = "Other";
      });
      expect(errorRules(files)).toContain("F1");
    });
    it("fails on a version that is not a positive integer", () => {
      const files = withJson(validLibrary(), "Check/process.json", (m) => {
        m.version = "1.0";
      });
      expect(errorRules(files)).toContain("F1");
    });
    it("fails on an unknown bundle format version", () => {
      const files = withJson(validLibrary(), "Check/process.json", (m) => {
        m.bundleFormat = 99;
      });
      expect(errorRules(files)).toContain("F1");
    });
  });

  describe("chart (F2)", () => {
    it("fails on a chart that does not parse", () => {
      expect(errorRules(withFile(validLibrary(), "Check/process.fsm.json", "{"))).toContain("F2");
    });
    it("fails on an event object without a description", () => {
      const files = withJson(validLibrary(), "Review/process.fsm.json", (c) => {
        stateOf(c, "Checking").events.checked = { label: "Checked" };
      });
      expect(errorRules(files)).toEqual(["F2"]);
    });
    it("fails, naming the state and the entry, on a malformed inputs or outputs entry (#434)", () => {
      const issues = (files: Files) =>
        validateLibrary(files).issues.map((i) => ({
          rule: i.rule,
          process: i.process,
          path: i.path.join("/"),
          message: i.message,
        }));
      // Draft is an agent state: P9 read the entries' names and crashed on null.
      const nullInput = withJson(validLibrary(), "Review/process.fsm.json", (c) => {
        stateOf(c, "Draft").inputs = { variables: [null, { name: "doc" }] };
      });
      expect(issues(nullInput)).toEqual([
        {
          rule: "F2",
          process: "Review",
          path: "Review/Draft",
          message: "inputs.variables[0] must be an object with a string name: null",
        },
      ]);
      const badOutputs = withJson(validLibrary(), "Review/process.fsm.json", (c) => {
        const draft = stateOf(c, "Draft");
        draft.outputs = { files: [{ path: "draft.md" }, "notes.md"], variables: [{ title: 1 }] };
      });
      expect(issues(badOutputs).map((i) => i.message)).toEqual([
        'outputs.files[1] must be an object with a string path: "notes.md"',
        'outputs.variables[0] must be an object with a string name: {"title":1}',
      ]);
      const notLists = withJson(validLibrary(), "Review/process.fsm.json", (c) => {
        stateOf(c, "Checking").inputs = { variables: "doc" };
        stateOf(c, "Checking").outputs = null;
      });
      expect(issues(notLists).map((i) => [i.rule, i.path, i.message])).toEqual([
        ["F2", "Review/Checking", "'inputs.variables' must be an array"],
        ["F2", "Review/Checking", "'outputs' must be an object with files and variables"],
      ]);
    });

    it("fails, naming the parent, on a state that is not an object (#434)", () => {
      const files = withJson(validLibrary(), "Review/process.fsm.json", (c) => {
        c.states.splice(1, 0, null);
      });
      expect(
        validateLibrary(files).issues.map((i) => [i.rule, i.path.join("/"), i.message]),
      ).toEqual([["F2", "Review", "states[1] must be a state object: null"]]);
    });

    it("fails, naming the state, on states or transitions that are not lists of their entries (#434)", () => {
      const f2 = (files: Files) =>
        validateLibrary(files)
          .issues.filter((i) => i.rule === "F2")
          .map((i) => [i.path.join("/"), i.message]);
      const states = withJson(validLibrary(), "Review/process.fsm.json", (c) => {
        stateOf(c, "Draft").states = {};
      });
      expect(f2(states)).toEqual([["Review/Draft", "'states' must be an array of state objects"]]);
      // With a `continue` list, the continuation check read every root transition.
      const transitions = withJson(validLibrary(), "Review/process.fsm.json", (c) => {
        c.continue = ["done"];
        c.transitions.splice(0, 0, null, ["Draft", "drafted"]);
      });
      expect(f2(transitions)).toEqual([
        ["Review", "transitions[0] must be [from, event, to], three strings: null"],
        ["Review", 'transitions[1] must be [from, event, to], three strings: ["Draft","drafted"]'],
      ]);
      const notList = withJson(validLibrary(), "Review/process.fsm.json", (c) => {
        c.continue = ["done"];
        c.transitions = { a: 1 };
      });
      expect(f2(notList)).toEqual([["Review", "'transitions' must be an array"]]);
    });

    it("fails on an event object with an unknown field", () => {
      const files = withJson(validLibrary(), "Review/process.fsm.json", (c) => {
        stateOf(c, "Checking").events.checked = { description: "Done.", lable: "typo" };
      });
      expect(errorRules(files)).toEqual(["F2"]);
    });
  });

  it("reports fsm-validator's errors (fsm/<rule>)", () => {
    const files = withJson(validLibrary(), "Check/process.fsm.json", (c) => {
      c.transitions.push(["Run", "done", "Nowhere"]);
    });
    expect(errorRules(files).some((r) => r.startsWith("fsm/"))).toBe(true);
  });

  it("routes the engine's events (failed, childFailed, timedOut, cancel) without declaring them", () => {
    let files = withJson(validLibrary(), "Review/process.fsm.json", (c) => {
      c.transitions.push(
        ["Draft", "failed", "Fix"],
        ["Draft", "timedOut", "Fix"],
        ["Checking", "childFailed", "Fix"],
        ["Checking", "cancel", ""],
        ["Fix", "fixed", "Draft"],
      );
      c.states.push({
        key: "Fix",
        description: "Fix what went wrong.",
        outcome: "The draft can be written again.",
        events: { fixed: "Fixed." },
      });
    });
    files = withFile(
      files,
      "Review/triggers/fix.ts",
      `export const Fix = { watch: [], observe: () => "fixed" };\n`,
    );
    const issues = validateLibrary(files).issues.filter((i) => i.rule.startsWith("fsm/"));
    expect(issues).toEqual([]);
  });

  it("P1: every leaf has a trigger", () => {
    const files = withFile(validLibrary(), "Check/triggers/run.ts", "export const x = 1;\n");
    expect(errorRules(files)).toContain("P1");
  });

  it("P2: a trigger proposes only declared events", () => {
    const files = withFile(
      validLibrary(),
      "Check/triggers/run.ts",
      `export const Run = { watch: [], observe: () => "finished" };\n`,
    );
    expect(errorRules(files)).toEqual(["P2"]);
  });

  it("P2: reads every literal form: return, ternary, event: and a folder watch's added/removed", () => {
    const forms = [
      `export const Run = { watch: [], observe: () => { return "finished"; } };\n`,
      `export const Run = { watch: ["var:x"], observe: (d: any) => (d.get("var:x") ? "finished" : undefined) };\n`,
      `export const Run = { watch: [], observe: () => ({ event: "finished", facts: {} }) };\n`,
      `import { watchFolder } from "@statewalker/fsm.process/triggers";\nexport const Run = watchFolder("/inbox", { added: "finished" });\n`,
      `import { watchFolder } from "@statewalker/fsm.process/triggers";\nexport const Run = watchFolder("/inbox", { added: "done", removed: "finished" });\n`,
    ];
    for (const text of forms) {
      expect(errorRules(withFile(validLibrary(), "Check/triggers/run.ts", text)), text).toEqual([
        "P2",
      ]);
    }
  });

  it("P2: reads only literals in event position, not a nested callback's (#306)", () => {
    const text = [
      'import { observe } from "@statewalker/fsm.process/triggers";',
      'export const Run = observe({ watch: ["var:items"] }, (d) => {',
      '  const items = (d.get("var:items") ?? []) as Array<{ currentState?: string }>;',
      '  const labels = items.map((item) => item.currentState ?? "unlabeled");',
      '  return labels.length ? "done" : undefined;',
      "});",
      "",
    ].join("\n");
    expect(errorRules(withFile(validLibrary(), "Check/triggers/run.ts", text))).toEqual([]);
  });

  it("P2: follows a local helper the trigger returns through (#306)", () => {
    const text = [
      'function decide(ok: unknown) { return ok ? "done" : "aprove"; }',
      'export const Run = { watch: ["var:x"], observe: (d: any) => decide(d.get("var:x")) };',
      "",
    ].join("\n");
    expect(errorRules(withFile(validLibrary(), "Check/triggers/run.ts", text))).toEqual(["P2"]);
  });

  it("P3: an export inside a string literal is not an export (#306)", () => {
    const text = [
      'const diff = "+export function limit() {}";',
      'export const Run = { watch: [], observe: () => "done" };',
      "",
    ].join("\n");
    expect(errorRules(withFile(validLibrary(), "Check/triggers/run.ts", text))).toEqual([]);
  });

  describe("P9: a stand-in reads only its state's declared inputs (#312)", () => {
    const p9 = (code: string) =>
      validateLibrary(withFile(validLibrary(), "Review/scripted/draft.ts", code))
        .issues.filter((i) => i.rule === "P9")
        .map((i) => ({ severity: i.severity, message: i.message }));

    it("warns about a name the state does not declare", () => {
      expect(
        p9(
          `export function Draft(call: any) {\n  return { outputs: { t: call.inputs.dok + call.inputs["doc"] } };\n}\n`,
        ),
      ).toEqual([
        {
          severity: "warning",
          message:
            'the stand-in of "Draft" reads the input "dok", which "Draft" does not declare (declared: doc)',
        },
      ]);
    });

    it("accepts declared names, and reads only the stand-in's own code", () => {
      const code = [
        'const note = "call.inputs.nope";',
        "export function Draft(call: any) {",
        "  const { inputs } = call;",
        "  return { outputs: { t: inputs.doc, u: call.inputs?.doc } };",
        "}",
        "",
      ].join("\n");
      expect(p9(code)).toEqual([]);
    });
  });

  describe("A1: an agent state can write its file outputs (#300, #333)", () => {
    const warnings = (files: Files) =>
      validateLibrary(files)
        .issues.filter((i) => i.rule === "A1")
        .map((i) => ({ severity: i.severity, path: i.path.join("/") }));
    const withAgent = (agent: unknown, on = "Draft") =>
      withJson(validLibrary(), "Review/process.fsm.json", (c) => {
        stateOf(c, on).agent = agent;
      });

    it("warns about an agent state with file outputs and no tool that writes files", () => {
      expect(warnings(withAgent({ tools: ["read_data"] }))).toEqual([
        { severity: "warning", path: "Review/Draft" },
      ]);
      expect(warnings(validLibrary())).toEqual([{ severity: "warning", path: "Review/Draft" }]);
    });

    it("warns when the tools write only through Bash or an edit, without Write (#333)", () => {
      for (const tool of ["Bash", "Edit", "MultiEdit"]) {
        expect(warnings(withAgent({ tools: ["read_data", "Read", tool] })), tool).toEqual([
          { severity: "warning", path: "Review/Draft" },
        ]);
      }
      const message = validateLibrary(withAgent({ tools: ["Read", "Bash"] })).issues.find(
        (i) => i.rule === "A1",
      )?.message;
      expect(message).toMatch(/lists Bash but not Write/);
    });

    it("accepts Write, also from an ancestor's agent block", () => {
      expect(warnings(withAgent({ tools: ["read_data", "Write"] }))).toEqual([]);
      expect(warnings(withAgent({ tools: ["Read", "Bash", "Write"] }))).toEqual([]);
      const inherited = withJson(validLibrary(), "Review/process.fsm.json", (c) => {
        c.agent = { tools: ["Write"] };
      });
      expect(warnings(inherited)).toEqual([]);
    });

    it("leaves states without a prompt or without file outputs alone", () => {
      const noFiles = withJson(validLibrary(), "Review/process.fsm.json", (c) => {
        stateOf(c, "Draft").outputs = { variables: [{ name: "title", description: "A title." }] };
      });
      expect(warnings(noFiles)).toEqual([]);
      expect(warnings(withFile(validLibrary(), "Review/prompts/Draft.md", undefined))).toEqual([]);
    });
  });

  describe("A2: an agent state does not declare as an output a variable its trigger assigns (#324)", () => {
    const warnings = (files: Files) =>
      validateLibrary(files)
        .issues.filter((i) => i.rule === "A2")
        .map((i) => ({ severity: i.severity, path: i.path.join("/"), message: i.message }));
    /** Draft, an agent state, declares `outputs` and its trigger is `trigger`. */
    const library = (outputs: string[], trigger: string[], prompt = true) => {
      let files = withJson(validLibrary(), "Review/process.fsm.json", (c) => {
        const draft = stateOf(c, "Draft");
        draft.agent = { tools: ["Write"] };
        draft.outputs.variables = outputs.map((name) => ({ name, description: `The ${name}.` }));
      });
      files = withFile(
        files,
        "Review/triggers/review.ts",
        [
          `import { observe } from "@statewalker/fsm.process/triggers";`,
          ``,
          ...trigger,
          ``,
          `export const Checking = observe({ watch: [] }, () => ({ event: "checked" }));`,
          ``,
        ].join("\n"),
      );
      return prompt ? files : withFile(files, "Review/prompts/Draft.md", undefined);
    };
    const counting = [
      `export const Draft = observe({ watch: ["var:fixes", "var:checkedRound", "file:/draft.md"] }, (d) => {`,
      `  const fixes = (d.get("var:fixes") ?? 0) as number;`,
      `  if (d.get("var:checkedRound") === fixes) return undefined;`,
      `  return { event: "drafted", assign: { fixes: fixes + 1, "keepNotes": true, checkedRound: fixes } };`,
      `});`,
    ];

    it("warns about an output the state's trigger also assigns", () => {
      expect(warnings(library(["fixes", "title"], counting))).toEqual([
        {
          severity: "warning",
          path: "Review/Draft",
          message: expect.stringMatching(/"fixes".*the agent can write it/),
        },
      ]);
      expect(warnings(library(["keepNotes", "checkedRound"], counting)).length).toBe(2);
    });

    it("reads assign written shorthand, and not what a spread adds", () => {
      const shorthand = [
        `export const Draft = observe({ watch: ["var:round"] }, (d) => {`,
        `  const round = ((d.get("var:round") ?? 0) as number) + 1;`,
        `  return { event: "drafted", assign: { round, ...{ other: 1 } } };`,
        `});`,
      ];
      expect(warnings(library(["round"], shorthand)).length).toBe(1);
      expect(warnings(library(["other"], shorthand))).toEqual([]);
    });

    it("leaves alone outputs the trigger does not assign, and states without a prompt", () => {
      expect(warnings(library(["title"], counting))).toEqual([]);
      expect(warnings(library(["fixes"], counting, false))).toEqual([]);
    });
  });

  describe("A4: a re-visited agent state that rewrites its file outputs lists Read (#420)", () => {
    const warnings = (files: Files) =>
      validateLibrary(files)
        .issues.filter((i) => i.rule === "A4")
        .map((i) => ({ severity: i.severity, path: i.path.join("/"), message: i.message }));
    /** Draft with `tools`; with `back`, Checking sends the draft back to Draft. */
    const library = (tools: unknown, back = true) =>
      withJson(validLibrary(), "Review/process.fsm.json", (c) => {
        stateOf(c, "Draft").agent = { tools };
        if (back) {
          c.transitions.push(["Checking", "rejected", "Draft"]);
          stateOf(c, "Checking").events.rejected = "The check sent the draft back.";
        }
      });

    it("warns about a state visited again with file outputs and no Read", () => {
      expect(warnings(library(["Write", "read_data"]))).toEqual([
        {
          severity: "warning",
          path: "Review/Draft",
          message: expect.stringMatching(
            /"Draft" can be visited again.*lists no Read.*Write refuses to overwrite a file/,
          ),
        },
      ]);
      expect(validateLibrary(library(["Write"])).valid).toBe(true);
    });

    it("accepts Read, also from an ancestor's agent block", () => {
      expect(warnings(library(["Read", "Write"]))).toEqual([]);
      const inherited = withJson(library(["Write"]), "Review/process.fsm.json", (c) => {
        c.agent = { tools: ["Read"] };
        delete stateOf(c, "Draft").agent;
      });
      expect(warnings(inherited)).toEqual([]);
    });

    it("leaves alone a state visited once, and states without a prompt or file outputs", () => {
      expect(warnings(library(["Write"], false))).toEqual([]);
      expect(warnings(withFile(library(["Write"]), "Review/prompts/Draft.md", undefined))).toEqual(
        [],
      );
      const noFiles = withJson(library(["Write"]), "Review/process.fsm.json", (c) => {
        stateOf(c, "Draft").outputs = { variables: [{ name: "title", description: "A title." }] };
      });
      expect(warnings(noFiles)).toEqual([]);
    });
  });

  describe("P10: a leaf declares only events its trigger can return (#427)", () => {
    const warnings = (files: Files) =>
      validateLibrary(files)
        .issues.filter((i) => i.rule === "P10")
        .map((i) => ({ severity: i.severity, path: i.path.join("/"), message: i.message }));
    /** Checking declares `events` beside `checked`; its trigger is `observe`'s function. */
    const library = (fn: string, events: Record<string, unknown> = { rejected: "Sent back." }) => {
      const files = withJson(validLibrary(), "Review/process.fsm.json", (c) => {
        Object.assign(stateOf(c, "Checking").events, events);
        for (const event of Object.keys(events)) c.transitions.push(["Checking", event, "Draft"]);
      });
      return withFile(
        files,
        "Review/triggers/review.ts",
        [
          `import { observe } from "@statewalker/fsm.process/triggers";`,
          `export const Draft = observe({ watch: ["file:/draft.md"] }, () => "drafted");`,
          `export const Checking = observe({ watch: ["var:ok"] }, ${fn});`,
          ``,
        ].join("\n"),
      );
    };

    it("warns about a declared event the trigger never returns", () => {
      expect(warnings(library(`() => ({ event: "checked" })`))).toEqual([
        {
          severity: "warning",
          path: "Review/Checking",
          message:
            'leaf "Checking" declares the event "rejected", but its trigger never returns it (it returns: checked)',
        },
      ]);
    });

    it("accepts a declared event the trigger returns", () => {
      expect(warnings(library(`(d) => (d.get("var:ok") ? "checked" : "rejected")`))).toEqual([]);
    });

    it("says nothing when the trigger returns a value it does not write literally", () => {
      expect(warnings(library(`(d) => d.get("var:ok") ?? "checked"`))).toEqual([]);
      expect(warnings(library(`(d) => ({ event: d.get("var:ok") as string })`))).toEqual([]);
    });

    it("leaves alone the events a timer or the engine sends", () => {
      const events = { rejected: "Sent back.", late: "Too late.", timedOut: "Timed out." };
      const files = withJson(library(`() => "checked"`, events), "Review/process.fsm.json", (c) => {
        stateOf(c, "Checking").after = { "1h": "late" };
        stateOf(c, "Checking").timeout = "2h";
      });
      expect(warnings(files).map((w) => w.message)).toEqual([expect.stringMatching(/"rejected"/)]);
    });

    it("leaves alone composites and leaves without a trigger", () => {
      const files = withFile(
        library(`() => "checked"`),
        "Review/triggers/review.ts",
        `export const Draft = { watch: [], observe: () => "drafted" };\n`,
      );
      expect(warnings(files)).toEqual([]);
      const onRoot = withJson(validLibrary(), "Review/process.fsm.json", (c) => {
        c.events = { stopped: "Stopped." };
      });
      expect(warnings(onRoot)).toEqual([]);
    });
  });

  describe("P11: a handler reads only the variables its state declares (#436)", () => {
    const warnings = (files: Files) =>
      validateLibrary(files)
        .issues.filter((i) => i.rule === "P11")
        .map((i) => ({ severity: i.severity, path: i.path.join("/"), message: i.message }));
    const handler = (body: string[]) =>
      withFile(
        validLibrary(),
        "Review/handlers/actions/draft.ts",
        [`export async function Draft(ctx: any): Promise<void> {`, ...body, `}`, ``].join("\n"),
      );

    it("warns about a variable the state declares neither as an input nor as an output", () => {
      expect(
        warnings(
          handler([
            `  const { doc, ticketList } = ctx.variables;`,
            `  await ctx.files.write("draft.md", String(doc) + ticketList);`,
          ]),
        ),
      ).toEqual([
        {
          severity: "warning",
          path: "Review/handlers/actions/draft.ts",
          message:
            'the handler of "Draft" reads the variable "ticketList", which "Draft" does not declare (inputs: doc; outputs: none)',
        },
      ]);
      expect(validateLibrary(handler([`  ctx.variables.ticketList;`])).valid).toBe(true);
    });

    it("accepts declared inputs and outputs, and writes", () => {
      const files = withJson(
        handler([
          `  ctx.variables.title = ctx.variables.doc;`,
          `  ctx.variables.round = ((ctx.variables.round as number) ?? 0) + 1;`,
          `  ctx.variables.fresh = 1;`,
        ]),
        "Review/process.fsm.json",
        (c) => {
          stateOf(c, "Draft").outputs.variables = [
            { name: "title", description: "A title." },
            { name: "round", description: "The round." },
          ];
        },
      );
      expect(warnings(files)).toEqual([]);
    });

    it("says nothing about names it cannot read (computed, or the object passed on)", () => {
      expect(
        warnings(handler([`  const key = "x";`, `  use(ctx.variables[key], ctx.variables);`])),
      ).toEqual([]);
    });
  });

  describe("A3: a leaf with its own agent block has its prompt (#418)", () => {
    const issues = (files: Files) =>
      validateLibrary(files)
        .issues.filter((i) => i.rule === "A3")
        .map((i) => ({ severity: i.severity, path: i.path.join("/"), message: i.message }));
    const withAgentBlock = (files: Files) =>
      withJson(files, "Review/process.fsm.json", (c) => {
        stateOf(c, "Draft").agent = { tools: ["Write"], model: "haiku" };
      });

    it("fails on a leaf with an agent block and no prompt, naming the state and the file", () => {
      const files = withFile(withAgentBlock(validLibrary()), "Review/prompts/Draft.md", undefined);
      expect(issues(files)).toEqual([
        {
          severity: "error",
          path: "Review/Draft",
          message: expect.stringMatching(/"Draft" has an agent block.*prompts\/Draft\.md/),
        },
      ]);
      expect(validateLibrary(files).valid).toBe(false);
    });

    it("accepts a leaf with an agent block and its prompt, and an agent block on a composite", () => {
      expect(issues(withAgentBlock(validLibrary()))).toEqual([]);
      const inherited = withJson(validLibrary(), "Review/process.fsm.json", (c) => {
        c.agent = { tools: ["Write"] };
      });
      expect(issues(withFile(inherited, "Review/prompts/Draft.md", undefined))).toEqual([]);
    });

    it("leaves composite agent states alone: a prompt on a composite is not flagged", () => {
      const files = withFile(validLibrary(), "Review/prompts/Review.md", "Review it.\n");
      expect(issues(files)).toEqual([]);
    });
  });

  describe("A5: an agent block's timeout is a duration or a positive number of ms (#438)", () => {
    const issues = (timeout: unknown, on: "Draft" | "Review" = "Draft") =>
      validateLibrary(
        withJson(validLibrary(), "Review/process.fsm.json", (c) => {
          const state = on === "Review" ? c : stateOf(c, on);
          state.agent = { ...(state.agent ?? {}), timeout };
        }),
      )
        .issues.filter((i) => i.rule === "A5")
        .map((i) => [i.severity, i.path.join("/"), i.message]);

    it("accepts a duration, as a leaf's timeout takes it, and a positive number of ms", () => {
      expect(issues("10m")).toEqual([]);
      expect(issues("1h30m")).toEqual([]);
      expect(issues(600_000)).toEqual([]);
      expect(issues("10m", "Review")).toEqual([]);
    });

    it("refuses anything else, naming the state", () => {
      expect(issues("ten minutes")).toEqual([
        [
          "error",
          "Review/Draft",
          'agent.timeout: "ten minutes" is not a duration (like 30s, 5m, 1h30m) or a whole number of milliseconds, up to about 24 days (2147483647 ms)',
        ],
      ]);
      // Over AbortSignal.timeout's range (2^31-1 ms, about 24.8 days), or not a whole number.
      for (const bad of [true, 0, -5, "10", null, "25d", 2 ** 31, 1.5]) {
        expect(issues(bad).length, JSON.stringify(bad)).toBe(1);
      }
      expect(issues("soon", "Review").map(([, path]) => path)).toEqual(["Review"]);
    });
  });

  describe("A6: an agent block's tier, effort and model", () => {
    const issues = (agent: Record<string, unknown>, on: "Draft" | "Review" = "Draft") =>
      validateLibrary(
        withJson(validLibrary(), "Review/process.fsm.json", (c) => {
          const state = on === "Review" ? c : stateOf(c, on);
          state.agent = { ...(state.agent ?? {}), ...agent };
        }),
      )
        .issues.filter((i) => i.rule === "A6")
        .map((i) => [i.severity, i.path.join("/"), i.message]);

    it("accepts every tier and effort, on a leaf and as a process's default", () => {
      for (const tier of ["edge", "small", "normal", "big"]) expect(issues({ tier })).toEqual([]);
      for (const effort of ["low", "medium", "high"]) expect(issues({ effort })).toEqual([]);
      expect(issues({ tier: "big", effort: "high" }, "Review")).toEqual([]);
      expect(issues({ model: "claude-opus-5-6", effort: "low" })).toEqual([]);
    });

    it("refuses an unknown tier or effort, and a model that is not a name", () => {
      expect(issues({ tier: "huge", effort: "max" })).toEqual([
        ["error", "Review/Draft", 'agent.tier: "huge" is not a tier (edge, small, normal, big)'],
        ["error", "Review/Draft", 'agent.effort: "max" is not an effort (low, medium, high)'],
      ]);
      expect(issues({ model: 3 }).map(([s]) => s)).toEqual(["error"]);
      expect(issues({ tier: "Small" }, "Review").map(([, path]) => path)).toEqual(["Review"]);
    });

    it("warns when a block sets both model and tier: the model wins", () => {
      expect(issues({ model: "m-1", tier: "small" })).toEqual([
        [
          "warning",
          "Review/Draft",
          'agent sets both model "m-1" and tier "small": the model wins (a pinned concrete model), the tier is ignored',
        ],
      ]);
      expect(
        validateLibrary(
          withJson(validLibrary(), "Review/process.fsm.json", (c) => {
            stateOf(c, "Draft").agent = {
              ...(stateOf(c, "Draft").agent ?? {}),
              model: "m",
              tier: "big",
            };
          }),
        ).valid,
      ).toBe(true);
    });

    it("does not warn on a model and a tier set at different levels", () => {
      const result = validateLibrary(
        withJson(validLibrary(), "Review/process.fsm.json", (c) => {
          c.agent = { ...(c.agent ?? {}), tier: "small" };
          stateOf(c, "Draft").agent = { ...(stateOf(c, "Draft").agent ?? {}), model: "m" };
        }),
      );
      expect(result.issues.filter((i) => i.rule === "A6")).toEqual([]);
    });
  });

  describe("P3: names match states", () => {
    it("fails on a trigger for no state", () => {
      const files = withFile(
        validLibrary(),
        "Check/triggers/extra.ts",
        `export const Unknown = { watch: [], observe: () => undefined };\n`,
      );
      expect(errorRules(files)).toEqual(["P3"]);
    });
    it("fails on a handler for no state", () => {
      const files = withFile(
        validLibrary(),
        "Review/handlers/actions/more.ts",
        `export function Missing() {}\n`,
      );
      expect(errorRules(files)).toEqual(["P3"]);
    });
    it("fails on a prompt for no state", () => {
      const files = withFile(validLibrary(), "Review/prompts/Missing.md", "x\n");
      expect(errorRules(files)).toEqual(["P3"]);
    });
    it("fails on an exit handler for no state, accepts one for a state", () => {
      const missing = withFile(
        validLibrary(),
        "Check/exits/x.ts",
        `export function Missing() {}\n`,
      );
      expect(errorRules(missing)).toEqual(["P3"]);
      expect(
        errorRules(withFile(validLibrary(), "Check/exits/x.ts", `export function Run() {}\n`)),
      ).toEqual([]);
    });
    it("takes any name for a cleanup kind, but a built-in one", () => {
      const own = withFile(validLibrary(), "Check/cleanups/k.ts", `export function unlock() {}\n`);
      expect(errorRules(own)).toEqual([]);
      const builtIn = withFile(
        validLibrary(),
        "Check/cleanups/k.ts",
        `export function removeFolder() {}\n`,
      );
      expect(errorRules(builtIn)).toEqual(["P3"]);
    });
    it("fails on two triggers for one state", () => {
      const files = withFile(
        validLibrary(),
        "Check/triggers/again.ts",
        `export const Run = { watch: [], observe: () => "done" };\n`,
      );
      expect(errorRules(files)).toEqual(["P3"]);
    });
  });

  describe("P8: triggers are declarations, not functions", () => {
    for (const text of [
      `export function Run() {\n  return "done";\n}\n`,
      `export async function Run() {\n  return "done";\n}\n`,
      `export async function* Run() {\n  yield "done";\n}\n`,
      `export const Run = async (ctx: any) => "done";\n`,
      `export const Run = () => "done";\n`,
      `export const Run = (): string => "done";\n`,
      `export const Run = function () {\n  return "done";\n};\n`,
      `export const Run = async function* () {\n  yield "done";\n};\n`,
    ]) {
      it(`fails on ${text.split("\n")[0]}`, () => {
        expect(errorRules(withFile(validLibrary(), "Check/triggers/run.ts", text))).toEqual(["P8"]);
      });
    }
    it("accepts a declaration whose functions are inside it", () => {
      const text = `export const Run = { watch: [], observe: () => "done" };\n`;
      expect(errorRules(withFile(validLibrary(), "Check/triggers/run.ts", text))).toEqual([]);
    });
    it("accepts a function in a handler", () => {
      const files = withFile(
        validLibrary(),
        "Check/handlers/main/run.ts",
        `export async function Run(ctx: any) {\n  await ctx.files.write("x.md", "x");\n}\n`,
      );
      expect(errorRules(files)).not.toContain("P8");
    });
  });

  it("P4: a leaf with a handler or a prompt declares outputs", () => {
    const files = withJson(validLibrary(), "Review/process.fsm.json", (c) => {
      delete stateOf(c, "Draft").outputs;
    });
    expect(errorRules(files)).toEqual(["P4"]);
  });

  it("P5: declared paths stay in the run folder", () => {
    for (const path of ["../outside.md", "/etc/passwd", "a/../../b", "C:\\x", "file:x"]) {
      const files = withJson(validLibrary(), "Review/process.fsm.json", (c) => {
        stateOf(c, "Draft").outputs.files[0].path = path;
      });
      expect(errorRules(files), path).toEqual(["P5"]);
    }
  });

  it("P5: an output path may be a pattern, kept in the run folder and well formed (#428)", () => {
    for (const path of [
      "issues/*.md",
      "docs/adr/**",
      "a/**/b-?.md",
      "notes/[draft].md",
      "x/{a,b}/*.md",
    ]) {
      const files = withJson(validLibrary(), "Review/process.fsm.json", (c) => {
        stateOf(c, "Draft").outputs.files[0].path = path;
      });
      expect(errorRules(files), path).toEqual([]);
    }
    for (const path of ["../*.md", "/issues/*.md", "docs/a**/x"]) {
      const files = withJson(validLibrary(), "Review/process.fsm.json", (c) => {
        stateOf(c, "Draft").outputs.files[0].path = path;
      });
      expect(errorRules(files), path).toEqual(["P5"]);
    }
  });

  it("P5: an input file is not a pattern (#428)", () => {
    const files = withJson(validLibrary(), "Review/process.fsm.json", (c) => {
      stateOf(c, "Draft").inputs = { files: [{ path: "issues/*.md" }] };
    });
    const issues = validateLibrary(files).issues.filter((i) => i.rule === "P5");
    expect(issues.map((i) => i.severity)).toEqual(["error"]);
    expect(issues[0].message).toContain("an input file is not a pattern");
  });

  it('R1: a state commits "on-exit", a declared file "on-write" (statewalker-fsm#381)', () => {
    const good = withJson(validLibrary(), "Review/process.fsm.json", (c) => {
      stateOf(c, "Draft").commit = "on-exit";
      stateOf(c, "Draft").outputs.files[0].commit = "on-write";
    });
    expect(errorRules(good)).toEqual([]);
    const badState = withJson(validLibrary(), "Review/process.fsm.json", (c) => {
      stateOf(c, "Draft").commit = "always";
    });
    expect(errorRules(badState)).toEqual(["R1"]);
    const badFile = withJson(validLibrary(), "Review/process.fsm.json", (c) => {
      stateOf(c, "Draft").outputs.files[0].commit = "on-exit";
    });
    expect(errorRules(badFile)).toEqual(["R1"]);
  });

  describe("P5: literal paths in process code stay in the instance's files (statewalker-fsm#305)", () => {
    const handler = (...body: string[]) =>
      withFile(
        validLibrary(),
        "Review/handlers/actions/draft.ts",
        [`export async function Draft(ctx: any): Promise<void> {`, ...body, `}`, ``].join("\n"),
      );
    const p5 = (files: Files) =>
      validateLibrary(files).issues.filter((i) => i.rule === "P5" && i.severity === "error");

    it("flags a ctx.files call's literal path, naming the file, its line and the path", () => {
      const issues = p5(
        handler(
          `  await ctx.files.write("draft.md", "x");`,
          `  await ctx.files.read("/draft.md");`,
        ),
      );
      expect(issues.map((i) => [i.path, i.message])).toEqual([
        [
          ["Review/handlers/actions/draft.ts:3"],
          'ctx.files path "/draft.md" starts with "/": write "draft.md"',
        ],
      ]);
    });

    it("flags a file display block's literal path", () => {
      const issues = p5(
        handler(
          `  ctx.show("out", { kind: "file", path: "/draft.md", label: "Draft" });`,
          `  ctx.form("ok", { display: [{ label: "Out", path: "../x.md", kind: "file" }] });`,
        ),
      );
      expect(issues.map((i) => i.path[0])).toEqual([
        "Review/handlers/actions/draft.ts:2",
        "Review/handlers/actions/draft.ts:3",
      ]);
      expect(issues[1].message).toBe(
        `display path "../x.md" has a ".." segment: it leaves the instance's folder`,
      );
    });

    it("leaves paths it cannot read, and good ones, alone", () => {
      const issues = p5(
        handler(
          `  const name = "x.md";`,
          "  await ctx.files.read(name);",
          "  await ctx.files.read(`${name}/a`);",
          `  await ctx.files.write("data/" + name, "x");`,
          `  ctx.show("out", { kind: "file", path: "/" + name });`,
          `  await ctx.files.write("out/draft.md", "x");`,
          `  ctx.show("out", { kind: "file", path: "draft.md" });`,
          // removeFolder drops a trailing "/" at run time, as P5 does (gate pass 1, H1).
          `  await ctx.files.removeFolder("drafts/");`,
        ),
      );
      expect(issues).toEqual([]);
    });

    it("leaves an agent stand-in's call.files alone, wherever it is written", () => {
      // An agent stand-in's files take "/summary.md" (gate pass 1, H2); lib/ is shared code.
      const files = withFile(
        validLibrary(),
        "Review/lib/stand-in.ts",
        `export async function save(call: any) {\n  await call.files.write("/summary.md", "x");\n}\n`,
      );
      expect(p5(files)).toEqual([]);
    });
  });

  describe("P6: process code imports only its own files and the contract's types", () => {
    const withImport = (line: string) =>
      withFile(
        validLibrary(),
        "Review/lib/files.ts",
        `${line}\nexport const exists = () => true;\n`,
      );
    it("fails on a value import of the engine", () => {
      expect(errorRules(withImport(`import { x } from "@statewalker/fsm.process";`))).toEqual([
        "P6",
      ]);
    });
    it("fails on another package", () => {
      expect(errorRules(withImport(`import _ from "lodash";`))).toEqual(["P6"]);
    });
    it("fails on a path out of the process folder", () => {
      expect(errorRules(withImport(`import { y } from "../../Check/lib/x.ts";`))).toEqual(["P6"]);
    });
    it("fails on a missing file", () => {
      expect(errorRules(withImport(`import { y } from "./nothing.ts";`))).toEqual(["P6"]);
    });
    it("fails on a dynamic import", () => {
      expect(errorRules(withImport(`const m = import("./files.ts");`))).toEqual(["P6"]);
    });
  });

  it("P7: no node: imports", () => {
    const files = withFile(
      validLibrary(),
      "Review/lib/files.ts",
      `import { readFile } from "node:fs/promises";\nexport const exists = () => readFile;\n`,
    );
    expect(errorRules(files)).toEqual(["P7"]);
  });

  describe("spawning", () => {
    it("B1: fails on an unknown spawned name in the chart", () => {
      const files = withJson(validLibrary(), "Review/process.fsm.json", (c) => {
        stateOf(c, "Checking").spawns = ["Nope"];
      });
      expect(errorRules(files)).toEqual(["B1"]);
    });
    it("B1: fails on an unknown spawned name in code", () => {
      const files = withFile(
        validLibrary(),
        "Review/lib/spawn.ts",
        `export function check(ctx: any) {\n  return ctx.spawn("check", { process: "Nope" });\n}\n`,
      );
      expect(errorRules(files)).toEqual(["B1"]);
    });
    it("B2: fails on parameters the child's schema refuses", () => {
      for (const parameters of [{ strict: "yes" }, { strict: true, extra: 1 }]) {
        const files = withJson(validLibrary(), "Review/process.fsm.json", (c) => {
          stateOf(c, "Checking").spawns = [{ process: "Check", parameters }];
        });
        expect(errorRules(files), JSON.stringify(parameters)).toEqual(["B2"]);
      }
    });
    it("B2: fails on a missing required parameter", () => {
      const files = withJson(validLibrary(), "Check/process.json", (m) => {
        m.parameters.required = ["level"];
        m.parameters.properties.level = { type: "integer", minimum: 1 };
      });
      expect(errorRules(files)).toEqual(["B2"]);
    });
    it("B3: fails on a spawn cycle", () => {
      const files = withJson(validLibrary(), "Check/process.fsm.json", (c) => {
        c.states[0].spawns = ["Review"];
      });
      const result = validateLibrary(files);
      expect(result.issues.filter((i) => i.severity === "error").map((i) => i.rule)).toEqual([
        "B3",
      ]);
      expect(result.issues.find((i) => i.rule === "B3")?.message).toContain(
        "Check → Review → Check",
      );
    });
    it("B3: fails on a process spawning itself", () => {
      const files = withJson(validLibrary(), "Check/process.fsm.json", (c) => {
        c.states[0].spawns = ["Check"];
      });
      expect(errorRules(files)).toEqual(["B3"]);
    });
  });
});

describe("chart events", () => {
  it("accept a bare sentence as shorthand for a description", () => {
    expect(normalizeEvent("The draft is written.")).toEqual({
      description: "The draft is written.",
    });
  });
  it("keep the optional label, source and condition", () => {
    const event = { description: "d", label: "l", source: "s", condition: "c" };
    expect(normalizeEvent(event)).toEqual(event);
  });
  it("are normalized to objects in the validated chart", () => {
    const review = validateLibrary(validLibrary()).processes.get("Review");
    const draft = review?.chart.states?.find((s) => s.key === "Draft");
    expect(draft?.events).toEqual({ drafted: { description: "The draft is written." } });
  });
});
