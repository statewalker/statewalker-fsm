import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { AgentCli } from "../src/agents/cli.ts";
import { templateScriptedStages } from "../src/agents/scripted-template.ts";
import { AgentInputProvider, ScriptedInputProvider } from "../src/inputs/providers.ts";
import { agentCliLayer, ChartLayer, inputProviderLayer } from "../src/layers/index.ts";
import type { Anchors, Review } from "../src/template/package.ts";
import { P } from "../src/template/package.ts";
import { Workspace } from "../src/workspace.ts";
import { DOCSET, DEFAULT_ANSWERS, runScripted, tempWorkspace } from "./helpers.ts";

const BUILD_PATH = [
  "CheckExisting:buildRequired",
  "CollectExamples:examplesFound",
  "DescribeExamples:examplesDescribed",
  "InferStructure:ambiguitiesFound",
  "ResolveAmbiguities:ambiguitiesResolved",
  "InferStructure:structureInferred",
  "WriteTemplate:templateWritten",
  "WriteStyleGuide:styleGuideWritten",
  "WriteContentSchema:contentSchemaWritten",
  "RenderSkeleton:skeletonRendered",
  "RunGate:gatePassed",
  "Review:approved",
  "Handover:completed",
];

describe("a build from the sample docset", () => {
  it("walks every stage and leaves a gated package", async () => {
    const run = await runScripted({ layers: [new ChartLayer()] });
    expect(run.result.status).toBe("completed");
    expect(run.events()).toEqual(BUILD_PATH);
    for (const p of [P.template, P.styleGuide, P.contentSchema, P.notes, P.skeleton, P.anchors, P.homeDeskRules, P.handover])
      expect(run.ws.exists(p), p).toBe(true);
    expect(run.ws.readJson<Anchors>(P.anchors)?.gatePassed).toBe(true);
    const template = run.ws.readJson<{ sections: Record<string, { phase: string }> }>(P.template);
    expect(Object.keys(template?.sections ?? {})).toEqual(["background", "adoption_process", "projects", "team", "a11y", "our_view"]);
    expect(template?.sections.projects.phase).toBe("both");
    expect(template?.sections.background.phase).toBe("retrieval");
  });

  it("leaves an observable record of every stage, a journal and a live chart", async () => {
    const run = await runScripted({ layers: [new ChartLayer()] });
    const stage = ".process/stages/005-ResolveAmbiguities";
    for (const f of ["request.json", "input-request.json", "input-response.json", "result.json", "changes.json", "event.json"])
      expect(run.ws.exists(`${stage}/${f}`), f).toBe(true);
    expect(run.ws.readJson(`${stage}/changes.json`)).toEqual({ files: [{ path: P.answers, change: "added" }], variables: [] });
    const journal = (run.ws.readText(".process/journal.jsonl") ?? "")
      .trim()
      .split("\n")
      .map((l) => JSON.parse(l));
    expect(journal[0].type).toBe("process:start");
    expect(journal.at(-1).type).toBe("process:end");
    expect(run.ws.readText(".process/chart.html")).toContain("Handover ⇒ completed");
  });

  it("reuses a gated package on the next run, and rebuilds it when asked", async () => {
    const first = await runScripted();
    const again = await runScripted({ workspace: first.workspace });
    expect(again.events()).toEqual(["CheckExisting:templateReusable", "Handover:completed"]);
    expect(again.ws.readText(P.handover)).toContain("reused");
    const rebuilt = await runScripted({ workspace: first.workspace, vars: { forceRebuild: true } });
    expect(rebuilt.events()[0]).toBe("CheckExisting:buildRequired");
    expect(rebuilt.result.status).toBe("completed");
    // Variables are run state: the next run does not inherit forceRebuild.
    const third = await runScripted({ workspace: first.workspace });
    expect(third.events()[0]).toBe("CheckExisting:templateReusable");
  });
});

describe("input stages are replaceable", () => {
  it("asks for examples when there are none; another agent can provide them", async () => {
    const workspace = tempWorkspace(false);
    const harbor = readFileSync(join(DOCSET, "examples/harbor-works.md"), "utf8");
    const run = await runScripted({
      workspace,
      answers: { files: { files: { "harbor-works.md": harbor } }, review: { decision: "approve" } },
    });
    expect(run.events().slice(0, 4)).toEqual([
      "CheckExisting:buildRequired",
      "CollectExamples:examplesMissing",
      "RequestExamples:examplesProvided",
      "CollectExamples:examplesFound",
    ]);
    expect(run.result.status).toBe("completed");
    expect(run.ws.readText(P.notes)).toContain("[SINGLE-SOURCE]");
  });

  it("fails cleanly when nobody provides examples", async () => {
    const run = await runScripted({ workspace: tempWorkspace(false), answers: { files: () => undefined } });
    expect(run.result.status).toBe("failed");
    expect(run.events()).toEqual([
      "CheckExisting:buildRequired",
      "CollectExamples:examplesMissing",
      "RequestExamples:failed",
      "Failed:reported",
    ]);
    expect(run.ws.readText(P.failure)).toContain("RequestExamples");
  });

  it("an agent answers the format questions in place of a person", async () => {
    const calls: string[] = [];
    const fakeAgent: AgentCli = {
      name: "fake-analyst",
      async invoke(call) {
        calls.push(call.prompt);
        return { ok: true, text: '{"answers": {"include_a11y": "no"}}', data: { answers: { include_a11y: "no" } } };
      },
    };
    const run = await runScripted({ layers: [inputProviderLayer(new AgentInputProvider(fakeAgent, ["questions"]))] });
    expect(run.result.status).toBe("completed");
    expect(calls[0]).toContain("include_a11y");
    expect(run.ws.readJson(P.answers)).toEqual({ include_a11y: "no" });
    const template = run.ws.readJson<{ sections: Record<string, unknown> }>(P.template);
    expect(Object.keys(template?.sections ?? {})).not.toContain("a11y");
    expect(run.ws.readText(P.notes)).toContain("[JUDGEMENT:include_a11y]");
  });

  it("a revision re-enters the build at the structure, not at the descriptions", async () => {
    const run = await runScripted({
      answers: {
        questions: DEFAULT_ANSWERS.questions,
        review: [{ decision: "revise", feedback: "Keep A11y last before the view." }, { decision: "approve" }],
      },
    });
    const events = run.events();
    const i = events.indexOf("Review:revisionRequested");
    expect(i).toBeGreaterThan(0);
    expect(events[i + 1]).toBe("InferStructure:structureInferred");
    expect(events.filter((e) => e.startsWith("DescribeExamples"))).toHaveLength(1);
    expect(run.ws.readText(P.notes)).toContain("[REVISION] Keep A11y last before the view.");
    expect(run.ws.readJson<Review>(P.review)?.revisions).toBe(1);
    expect(run.result.status).toBe("completed");
  });
});

describe("triggers drive retries and the gate from the artifacts", () => {
  it("retries a stage whose output is incomplete, telling it why", async () => {
    const run = await runScripted({ faults: { emptyOutlineOnce: true } });
    expect(run.events().slice(2, 4)).toEqual(["DescribeExamples:descriptionIncomplete", "DescribeExamples:examplesDescribed"]);
    expect(run.ws.readJson<{ attempt: number }>(".process/stages/004-DescribeExamples/request.json")?.attempt).toBe(2);
    expect(run.result.status).toBe("completed");
  });

  it("repairs a package the gate fails, then passes", async () => {
    const run = await runScripted({ faults: { skipDeskRules: true } });
    const gate = run.events().filter((e) => /RunGate|RepairPackage/.test(e));
    expect(gate).toEqual(["RunGate:gateFailed", "RepairPackage:packageRepaired", "RunGate:gatePassed"]);
    expect(run.ws.readJson<Anchors>(P.anchors)?.attempts).toBe(2);
    expect(run.ws.readText(P.notes)).toContain("[REPAIR:DESK]");
  });

  it("stops the gate after three attempts and hands the failures over", async () => {
    const run = await runScripted({ faults: { skipDeskRules: true, repairDoesNothing: true } });
    const gate = run.events().filter((e) => /RunGate|RepairPackage/.test(e));
    expect(gate).toEqual([
      "RunGate:gateFailed",
      "RepairPackage:repairIneffective",
      "RunGate:gateFailed",
      "RepairPackage:repairIneffective",
      "RunGate:gateExhausted",
    ]);
    expect(run.events()).toContain("Review:approved");
    expect(run.ws.readText(P.handover)).toContain("[DESK]");
    expect(run.result.status).toBe("completed");
  });

  it("turns an undeclared trigger event into a failure", async () => {
    const run = await runScripted({
      layers: [
        { name: "bad-trigger", setup: (rt) => rt.registerTrigger("renderSkeleton", { emits: ["skeletonRendered"], run: () => "bogus" }) },
      ],
    });
    expect(run.events()).toContain("RenderSkeleton:failed");
    expect(run.result.status).toBe("failed");
    expect(run.ws.readText(P.failure)).toContain('undeclared event "bogus"');
  });
});

describe("agent stages call a pluggable CLI", () => {
  it("builds each prompt from the state's declared inputs and outputs and records it", async () => {
    const scripted = templateScriptedStages();
    const prompts: Record<string, string> = {};
    // A fake CLI that "is" the agent: it records the prompt and does the scripted work.
    const cli: AgentCli = {
      name: "fake-cli",
      async invoke(call) {
        const key = (call.prompt.match(/^# Stage .*› (\w+)$/m) as RegExpMatchArray)[1];
        prompts[key] = call.prompt;
        const ws = new Workspace(call.cwd);
        const vars = ws.readVars();
        await scripted[key]({ workspace: ws, vars, event: "", attempt: 1, visits: 1, recordDir: "", state: { key } } as never);
        return { ok: true, text: '```json\n{"status": "done"}\n```', data: { status: "done" } };
      },
    };
    const run = await runScripted({ layers: [agentCliLayer(cli)] });
    expect(run.result.status).toBe("completed");
    expect(prompts.WriteTemplate).toContain("`.report/work/structure.json` (required; present");
    expect(prompts.WriteTemplate).toContain("## Outputs you must produce");
    expect(prompts.WriteTemplate).toContain("`.report/template/template.json`");
    expect(existsSync(join(run.workspace, ".process/stages/007-WriteTemplate/prompt.md"))).toBe(true);
  });
});

describe("providers", () => {
  it("a scripted provider steps through a list of answers", async () => {
    const p = new ScriptedInputProvider({ review: [{ decision: "revise" }, { decision: "approve" }] });
    const r = { kind: "review", state: "Review", prompt: "", payload: {}, workspaceRoot: "." };
    expect((await p.provide(r))?.decision).toBe("revise");
    expect((await p.provide(r))?.decision).toBe("approve");
    expect((await p.provide(r))?.decision).toBe("approve");
  });
});
