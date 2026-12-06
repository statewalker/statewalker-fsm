import { describe, expect, it } from "vitest";
import { CommandCli } from "../engine/agents/cli.ts";
import { parseAgentReply } from "../engine/agents/prompt.ts";
import { changedFiles, diff, missingInputs, snapshot } from "../engine/observe.ts";
import { Workspace } from "../engine/workspace.ts";
import { evaluate, parseExpr } from "../processes/metrics-analysis/lib/expr.ts";
import {
  exampleResidue,
  type Template,
  validatePart,
  validateTemplate,
} from "../processes/metrics-analysis/lib/model.ts";
import { numbersIn, quotePrints } from "../processes/metrics-analysis/lib/provenance.ts";
import { templateFromWorkbook } from "../processes/metrics-analysis/scripted/agents.ts";
import { describeMarkdown } from "../processes/template-build/scripted/agents.ts";
import { tempWorkspace } from "./helpers.ts";

describe("observation", () => {
  it("diffs declared files (globs) and variables", () => {
    const ws = new Workspace(tempWorkspace(false));
    const io = { files: [{ path: "out/*.json" }], variables: [{ name: "n" }] };
    ws.writeText("out/a.json", "1");
    ws.writeText("out/b.json", "1");
    const before = snapshot(io, ws, { n: 1 });
    ws.writeText("out/a.json", "2");
    ws.writeText("out/c.json", "1");
    ws.writeText("other.txt", "ignored");
    const changes = diff(before, snapshot(io, ws, { n: 2 }));
    expect(changes.files).toEqual([
      { path: "out/a.json", change: "modified" },
      { path: "out/c.json", change: "added" },
    ]);
    expect(changes.variables).toEqual([{ name: "n", before: 1, after: 2 }]);
    expect(changedFiles(changes, "out/*.json")).toEqual(["out/a.json", "out/c.json"]);
  });

  it("lists missing required inputs", () => {
    const ws = new Workspace(tempWorkspace(false));
    const io = {
      files: [{ path: "x/*.md", required: true }, { path: "y.md" }],
      variables: [{ name: "v", required: true }],
    };
    expect(missingInputs(io, ws, {})).toEqual(["x/*.md", "$v"]);
  });
});

describe("agent replies", () => {
  it("takes the last JSON object of a reply, fenced or bare", () => {
    expect(
      parseAgentReply('Done.\n```json\n{"status": "done", "variables": {"a": 1}}\n```'),
    ).toEqual({
      status: "done",
      variables: { a: 1 },
    });
    expect(parseAgentReply('I wrote it. {"status": "blocked", "summary": "x {y}"}')).toEqual({
      status: "blocked",
      summary: "x {y}",
    });
    expect(parseAgentReply("no json")).toBeUndefined();
  });

  it("runs any CLI as an agent through a command line", async () => {
    const cli = new CommandCli(
      `node -e "process.stdin.on('data',()=>{});process.stdin.on('end',()=>console.log(JSON.stringify({status:'done'})))"`,
    );
    const reply = await cli.invoke({ prompt: "hello", cwd: tempWorkspace(false) });
    expect(reply.ok).toBe(true);
    expect(reply.data).toEqual({ status: "done" });
  });
});

describe("template-build: the scripted describer", () => {
  it("reads outline, info box fields, phase signals and the rating", () => {
    const d = describeMarkdown(
      "x.md",
      "# Note — X\n\n## Facts\n\n- **Manager:** A\n- **installed base:** 1\n\n## Projects\n\nIT 29% versus 24% in the reference suite.\n\n## View\n\nGood.\n\n**Rating:** Neutral (Scale: Adopt / Neutral / Avoid)\n",
    );
    expect(d.outline.map((o) => [o.heading, o.kind, o.judgement])).toEqual([
      ["Facts", "infobox", false],
      ["Projects", "prose", true],
      ["View", "views", true],
    ]);
    expect(d.rating).toEqual({ label: "Rating", scale: ["Adopt", "Neutral", "Avoid"] });
  });
});

describe("metrics-analysis: formulas", () => {
  const row = (v: Record<string, number | null>) => ({
    get: (n: string) => (n in v ? v[n] : undefined),
  });

  it("evaluates arithmetic with precedence, blanks and aggregations", () => {
    expect(
      evaluate(
        parseExpr("(shipped + backlog) / planned"),
        row({ shipped: 3, backlog: 1, planned: 2 }),
      ),
    ).toBe(2);
    expect(evaluate(parseExpr("a + b * -c"), row({ a: 1, b: 2, c: 3 }))).toBe(-5);
    expect(evaluate(parseExpr("a / b"), row({ a: 1, b: null }))).toBeNull();
    const rows = [row({ x: 1, y: 2 }), row({ x: 3, y: null }), row({ x: 5, y: 4 })];
    expect(evaluate(parseExpr("sum(x) / sum(y)"), { get: () => undefined, rows })).toBe(9 / 6);
    expect(evaluate(parseExpr("max(x) - min(x)"), { get: () => undefined, rows })).toBe(4);
  });

  it("rejects what is not the language, and names unknowns and zero divisors", () => {
    for (const bad of ["a +", "process.exit()", "a; b", "foo(a)", "(a"])
      expect(() => parseExpr(bad), bad).toThrow();
    expect(() => evaluate(parseExpr("a / b"), row({ a: 1, b: 0 }))).toThrow("division by zero");
    expect(() => evaluate(parseExpr("zz"), row({}))).toThrow('unknown name "zz"');
  });
});

describe("metrics-analysis: template and parts", () => {
  const workbook = `# Analysis — Example (Acme Product II)\n\n## Terms\n\n| Field | Value | Unit |\n|---|---|---|\n| Product name | Acme Product II | |\n| Fee | 2.0 | % |\n\n## Products\n\n| Product | Planned (m units) | Backlog (m units) | Ratio (x) |\n|---|---|---|---|\n| Acme I | 100.0 | 150.0 | 1.50 |\n\n## Formulas\n\n- Ratio = Backlog / Planned\n\n## Summary\n\n| Metric | Tab | Formula | Unit |\n|---|---|---|---|\n| Pooled | Products | sum(Backlog) / sum(Planned) | x |\n`;

  it("derives a valid template from a house workbook, with formulas over keys and no residue", () => {
    const t = templateFromWorkbook(workbook);
    expect(validateTemplate(t)).toEqual([]);
    expect(t.tabs.map((x) => [x.id, x.kind])).toEqual([
      ["terms", "scalars"],
      ["products", "table"],
    ]);
    expect(t.tabs[1].columns?.find((c) => c.key === "ratio")?.formula).toBe("backlog / planned");
    expect(t.summary?.[0].formula).toBe("sum(backlog) / sum(planned)");
    const residue = exampleResidue(workbook);
    expect(residue).toEqual(
      expect.arrayContaining(["Acme Product II", "2.0", "Acme I", "100.0", "1.50"]),
    );
    expect(residue.filter((v) => JSON.stringify(t).includes(v))).toEqual([]);
  });

  it("names what is wrong with a template and with a part", () => {
    const t: Template = {
      name: "x",
      tabs: [
        {
          id: "products",
          title: "Products",
          kind: "table",
          row: "product",
          columns: [
            { key: "product", label: "Product", type: "text" },
            { key: "r", label: "R", type: "number", formula: "backlog / product" },
          ],
        },
      ],
      summary: [{ key: "s", label: "S", tab: "nope", formula: "sum(r)" }],
    };
    expect(validateTemplate(t)).toEqual([
      'tab "products" column "r": formula names unknown backlog',
      'tab "products" column "r": formula uses text columns product',
      'summary "s": tab "nope" is not a table tab',
    ]);
    const good = templateFromWorkbook(workbook);
    expect(
      validatePart(good, "products", {
        tab: "products",
        rows: [{ product: { value: "A", source: { file: "f", quote: "A" } } }],
      }),
    ).toEqual(['row 1 "planned" is missing', 'row 1 "backlog" is missing']);
    expect(
      validatePart(good, "terms", {
        tab: "terms",
        scalars: {
          product_name: { value: null, searched: "all" },
          fee: { value: "2", source: { file: "f", quote: "2" } },
        },
      }),
    ).toEqual(['scalar "fee" must be a number']);
  });
});

describe("metrics-analysis: provenance", () => {
  it("finds figures in prose, in CSV lines and as percentages", () => {
    expect(numbersIn("Product II,2016,250.0,231.5,198.0")).toEqual(
      expect.arrayContaining([2016, 250, 231.5, 198]),
    );
    expect(numbersIn("a target size of 1,250 million units")).toContain(1250);
    expect(quotePrints("a error budget of 1.75% per release", 1.75)).toBe(true);
    expect(quotePrints("Product II,2016,250.0,231.5,198.0,176.4", 189)).toBe(false);
    expect(quotePrints("# Alder Ridge Labs Product IV", "alder ridge labs product iv")).toBe(true);
  });
});
