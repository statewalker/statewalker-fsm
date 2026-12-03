import { describe, expect, it } from "vitest";
import { CommandCli } from "../src/agents/cli.ts";
import { parseAgentReply } from "../src/agents/prompt.ts";
import { describeMarkdown } from "../src/agents/scripted-template.ts";
import { changedFiles, diff, missingInputs, snapshot } from "../src/observe.ts";
import { checkPackage } from "../src/template/gate.ts";
import { P } from "../src/template/package.ts";
import { Workspace } from "../src/workspace.ts";
import { runScripted, tempWorkspace } from "./helpers.ts";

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
    const io = { files: [{ path: "x/*.md", required: true }, { path: "y.md" }], variables: [{ name: "v", required: true }] };
    expect(missingInputs(io, ws, {})).toEqual(["x/*.md", "$v"]);
  });
});

describe("agent replies", () => {
  it("takes the last JSON object of a reply, fenced or bare", () => {
    expect(parseAgentReply('Done.\n```json\n{"status": "done", "variables": {"a": 1}}\n```')).toEqual({
      status: "done",
      variables: { a: 1 },
    });
    expect(parseAgentReply('I wrote it. {"status": "blocked", "summary": "x {y}"}')).toEqual({ status: "blocked", summary: "x {y}" });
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

describe("the scripted describer", () => {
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
    expect(d.outline[0].fields).toEqual(["Manager", "installed base"]);
    expect(d.outline[1].facts[0]).toBe("IT <n> versus <n> in the reference suite");
    expect(d.rating).toEqual({ label: "Rating", scale: ["Adopt", "Neutral", "Avoid"] });
  });
});

describe("the gate", () => {
  it("passes a good package and names each kind of failure", async () => {
    const run = await runScripted();
    expect(checkPackage(run.ws)).toEqual([]);
    const t = run.ws.readJson<{ sections: Record<string, { heading: string }> }>(P.template) as {
      sections: Record<string, { heading: string }>;
    };
    t.sections.team.heading = "The Team";
    run.ws.writeJson(P.template, t);
    run.ws.writeText(P.homeDeskRules, "changed");
    run.ws.writeText(P.contentSchema, "nothing");
    const groups = new Set(checkPackage(run.ws).map((f) => f.group));
    expect(groups).toEqual(new Set(["EXAMPLE", "CHECKLIST", "SCHEMA", "DESK"]));
  });
});
