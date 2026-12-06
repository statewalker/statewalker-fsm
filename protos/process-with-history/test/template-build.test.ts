// The template-build process, run offline with its scripted stand-ins.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { ProcessContext } from "../contract/context.ts";
import {
  type AgentCli,
  AgentInputProvider,
  ChartLayer,
  inputProviderLayer,
  ScriptedInputProvider,
  validateProcess,
} from "../engine/index.ts";
import { type Anchors, P, type Review } from "../processes/template-build/lib/package.ts";
import { load, run, TEMPLATE_BUILD, tempWorkspace } from "./helpers.ts";

const DOCSET = join(TEMPLATE_BUILD, "examples/docset");
const ANSWERS = {
  questions: (r: { payload: Record<string, unknown> }) => ({
    answers: Object.fromEntries(
      ((r.payload.questions as { id: string }[]) ?? []).map((q) => [q.id, "yes"]),
    ),
  }),
  approval: { decision: "approve" },
};
const build = (o: Parameters<typeof run>[1] = {}) =>
  run(TEMPLATE_BUILD, { seed: DOCSET, answers: ANSWERS, ...o });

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

describe("the template-build process folder", () => {
  it("passes the 25 fsm-validator rules and the engine's rules with no error or warning", async () => {
    const v = validateProcess(await load(TEMPLATE_BUILD));
    expect(v.fsm.filter((i) => i.severity === "error" || i.severity === "warning")).toEqual([]);
    expect(v.process).toEqual([]);
    expect(v.valid).toBe(true);
  });
});

describe("a build from the sample docset", () => {
  it("walks every stage and leaves a gated package", async () => {
    const r = await build({ layers: [new ChartLayer()] });
    expect(r.result.status).toBe("completed");
    expect(r.events()).toEqual(BUILD_PATH);
    for (const p of [
      P.template,
      P.styleGuide,
      P.contentSchema,
      P.notes,
      P.skeleton,
      P.anchors,
      P.homeDeskRules,
      P.handover,
    ])
      expect(r.ws.exists(p), p).toBe(true);
    expect(r.ws.readJson<Anchors>(P.anchors)?.gatePassed).toBe(true);
    const template = r.ws.readJson<{ sections: Record<string, { phase: string }> }>(P.template);
    expect(Object.keys(template?.sections ?? {})).toEqual([
      "background",
      "adoption_process",
      "projects",
      "team",
      "a11y",
      "our_view",
    ]);
    expect(template?.sections.projects.phase).toBe("both");
  });

  it("leaves an observable record of every stage, a journal and a live chart", async () => {
    const r = await build({ layers: [new ChartLayer()] });
    const stage = ".process/stages/005-ResolveAmbiguities";
    for (const f of [
      "request.json",
      "input-request.json",
      "input-response.json",
      "result.json",
      "changes.json",
      "event.json",
    ])
      expect(r.ws.exists(`${stage}/${f}`), f).toBe(true);
    expect(r.ws.readJson(`${stage}/changes.json`)).toEqual({
      files: [{ path: P.answers, change: "added" }],
      variables: [],
    });
    const journal = (r.ws.readText(".process/journal.jsonl") ?? "")
      .trim()
      .split("\n")
      .map((l) => JSON.parse(l));
    expect(journal[0].type).toBe("process:start");
    expect(journal.at(-1).type).toBe("process:end");
    expect(r.ws.readText(".process/chart.html")).toContain("Handover ⇒ completed");
  });

  it("reuses a gated package on the next run, and rebuilds it when asked", async () => {
    const first = await build();
    const again = await build({ workspace: first.workspace });
    expect(again.events()).toEqual(["CheckExisting:templateReusable", "Handover:completed"]);
    expect(again.ws.readText(P.handover)).toContain("reused");
    const rebuilt = await build({ workspace: first.workspace, vars: { forceRebuild: true } });
    expect(rebuilt.events()[0]).toBe("CheckExisting:buildRequired");
    expect(rebuilt.result.status).toBe("completed");
    // Variables are run state: the next run does not inherit forceRebuild.
    const third = await build({ workspace: first.workspace });
    expect(third.events()[0]).toBe("CheckExisting:templateReusable");
  });
});

describe("input states are replaceable", () => {
  it("asks for examples when there are none; another agent can provide them", async () => {
    const harbor = readFileSync(join(DOCSET, "examples/harbor-works.md"), "utf8");
    const r = await build({
      seed: false,
      answers: {
        files: { files: { "harbor-works.md": harbor } },
        approval: { decision: "approve" },
      },
    });
    expect(r.events().slice(0, 4)).toEqual([
      "CheckExisting:buildRequired",
      "CollectExamples:examplesMissing",
      "RequestExamples:examplesProvided",
      "CollectExamples:examplesFound",
    ]);
    expect(r.result.status).toBe("completed");
    expect(r.ws.readText(P.notes)).toContain("[SINGLE-SOURCE]");
  });

  it("fails cleanly when nobody provides examples", async () => {
    const r = await build({ seed: false, answers: { files: () => undefined } });
    expect(r.result.status).toBe("failed");
    expect(r.events()).toEqual([
      "CheckExisting:buildRequired",
      "CollectExamples:examplesMissing",
      "RequestExamples:failed",
      "Failed:reported",
    ]);
    expect(r.ws.readText(P.failure)).toContain("RequestExamples");
  });

  it("an agent answers the format questions in place of a person", async () => {
    const calls: string[] = [];
    const fakeAgent: AgentCli = {
      name: "fake-analyst",
      async invoke(call) {
        calls.push(call.prompt);
        return {
          ok: true,
          text: '{"answers": {"include_a11y": "no"}}',
          data: { answers: { include_a11y: "no" } },
        };
      },
    };
    const r = await build({
      layers: [inputProviderLayer(new AgentInputProvider(fakeAgent, ["questions"]))],
    });
    expect(r.result.status).toBe("completed");
    expect(calls[0]).toContain("include_a11y");
    expect(r.ws.readJson(P.answers)).toEqual({ include_a11y: "no" });
    expect(
      Object.keys(r.ws.readJson<{ sections: object }>(P.template)?.sections ?? {}),
    ).not.toContain("a11y");
  });

  it("a revision re-enters the build at the structure, not at the descriptions", async () => {
    const r = await build({
      answers: {
        questions: ANSWERS.questions,
        approval: [
          { decision: "revise", feedback: "Keep A11y last before the view." },
          { decision: "approve" },
        ],
      },
    });
    const events = r.events();
    const i = events.indexOf("Review:revisionRequested");
    expect(i).toBeGreaterThan(0);
    expect(events[i + 1]).toBe("InferStructure:structureInferred");
    expect(events.filter((e) => e.startsWith("DescribeExamples"))).toHaveLength(1);
    expect(r.ws.readText(P.notes)).toContain("[REVISION] Keep A11y last before the view.");
    expect(r.ws.readJson<Review>(P.review)?.revisions).toBe(1);
    expect(r.result.status).toBe("completed");
  });
});

describe("triggers drive retries and the gate from the artifacts", () => {
  it("retries a stage whose output is incomplete, telling it why", async () => {
    const r = await build({ faults: { emptyOutlineOnce: true } });
    expect(r.events().slice(2, 4)).toEqual([
      "DescribeExamples:descriptionIncomplete",
      "DescribeExamples:examplesDescribed",
    ]);
    expect(
      r.ws.readJson<{ attempt: number }>(".process/stages/004-DescribeExamples/request.json")
        ?.attempt,
    ).toBe(2);
    expect(r.result.status).toBe("completed");
  });

  it("repairs a package the gate fails, then passes", async () => {
    const r = await build({ faults: { skipDeskRules: true } });
    expect(r.events().filter((e) => /RunGate|RepairPackage/.test(e))).toEqual([
      "RunGate:gateFailed",
      "RepairPackage:packageRepaired",
      "RunGate:gatePassed",
    ]);
    expect(r.ws.readJson<Anchors>(P.anchors)?.attempts).toBe(2);
  });

  it("stops the gate after three attempts and hands the failures over", async () => {
    const r = await build({ faults: { skipDeskRules: true, repairDoesNothing: true } });
    expect(r.events().filter((e) => /RunGate|RepairPackage/.test(e))).toEqual([
      "RunGate:gateFailed",
      "RepairPackage:repairIneffective",
      "RunGate:gateFailed",
      "RepairPackage:repairIneffective",
      "RunGate:gateExhausted",
    ]);
    expect(r.ws.readText(P.handover)).toContain("[DESK]");
    expect(r.result.status).toBe("completed");
  });

  it("turns an undeclared trigger event into a failure", async () => {
    const r = await build({
      layers: [
        {
          name: "bad-trigger",
          setup: (rt) =>
            rt.registerTrigger("renderSkeleton", async function* () {
              yield "bogus";
            }),
        },
      ],
    });
    expect(r.events()).toContain("RenderSkeleton:failed");
    expect(r.result.status).toBe("failed");
    expect(r.ws.readText(P.failure)).toContain('undeclared event "bogus"');
  });
});

describe("agent states call a pluggable CLI with the state's prompt", () => {
  it("builds each prompt from prompts/<State>.md and the declared inputs and outputs, and records it", async () => {
    const def = await load(TEMPLATE_BUILD);
    const prompts: Record<string, string> = {};
    let current: ProcessContext | undefined;
    // A fake CLI that "is" the agent: it records the prompt and does the scripted work on the live context.
    const cli: AgentCli = {
      name: "fake-cli",
      async invoke(call) {
        const key = current?.state.key as string;
        prompts[key] = call.prompt;
        await def.scripted?.handlers?.[key]?.(current as ProcessContext);
        return { ok: true, text: '```json\n{"status": "done"}\n```', data: { status: "done" } };
      },
    };
    const capture = {
      name: "capture",
      setup: (rt: Parameters<NonNullable<import("../engine/index.ts").Layer["setup"]>>[0]) => {
        rt.on("state:enter", ({ ctx }) => {
          current = ctx;
        });
      },
    };
    const r = await build({ agent: cli, layers: [capture] });
    expect(r.result.status).toBe("completed");
    expect(prompts.WriteTemplate).toContain("`.report/work/structure.json` (required; present");
    expect(prompts.WriteTemplate).toContain("## Outputs you must produce");
    expect(prompts.WriteTemplate).toContain(def.prompts.WriteTemplate.trim().split("\n")[0]);
    expect(prompts.DescribeExamples).toContain("## Instructions");
    expect(existsSync(join(r.workspace, ".process/stages/007-WriteTemplate/prompt.md"))).toBe(true);
  });
});

describe("providers", () => {
  it("a scripted provider steps through a list of answers", async () => {
    const p = new ScriptedInputProvider({
      approval: [{ decision: "revise" }, { decision: "approve" }],
    });
    const req = {
      kind: "approval" as const,
      state: "Review",
      prompt: "",
      payload: {},
      workspaceRoot: ".",
    };
    expect((await p.provide(req))?.decision).toBe("revise");
    expect((await p.provide(req))?.decision).toBe("approve");
    expect((await p.provide(req))?.decision).toBe("approve");
  });
});

void tempWorkspace;
