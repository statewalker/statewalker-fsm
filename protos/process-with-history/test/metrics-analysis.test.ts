// The metrics-analysis process, run offline with its scripted stand-ins: one test per path of the chart.

import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { ProcessContext } from "../contract/context.ts";
import {
  type AgentCli,
  AgentInputProvider,
  inputProviderLayer,
  type Layer,
  validateProcess,
} from "../engine/index.ts";
import type { Data } from "../processes/metrics-analysis/lib/compute.ts";
import { type Fill, type Provenance, Q } from "../processes/metrics-analysis/lib/model.ts";
import { load, METRICS, run, tempWorkspace } from "./helpers.ts";

const DOCSET = join(METRICS, "examples/docset");
const ANSWERS = {
  questions: (r: { payload: Record<string, unknown> }) => ({
    answers: Object.fromEntries(
      ((r.payload.questions as { id: string; options?: string[] }[]) ?? []).map((q) => [
        q.id,
        q.options?.[0] ?? "yes",
      ]),
    ),
  }),
};
const metrics = (o: Parameters<typeof run>[1] = {}) =>
  run(METRICS, { seed: DOCSET, answers: ANSWERS, ...o });

const INTAKE = [
  "CheckTemplate:templateMissing",
  "BuildTemplate:templateBuilt",
  "CheckCollection:documentsFound",
];
const FILL = [
  "NextTab:tabSelected",
  "FillTab:tabWritten",
  "NextTab:tabSelected",
  "FillTab:questionsRaised",
  "AskAnalyst:answersGiven",
  "FillTab:tabWritten",
  "NextTab:allTabsWritten",
];
const HAPPY = [
  ...INTAKE,
  ...FILL,
  "Compute:tableFilled",
  "CheckProvenance:needsRuling",
  "RuleFindings:auditClean",
  "Handover:completed",
];

const cell = (data: Data | undefined, tab: string, row: number, key: string) =>
  data?.tabs[tab]?.rows?.[row]?.[key]?.value;

describe("the metrics-analysis process folder", () => {
  it("passes the 25 fsm-validator rules and the engine's rules with no error or warning", async () => {
    const v = validateProcess(await load(METRICS));
    expect(v.fsm.filter((i) => i.severity === "error" || i.severity === "warning")).toEqual([]);
    expect(v.process).toEqual([]);
    expect(v.valid).toBe(true);
  });
});

describe("a fill from the sample docset", () => {
  it("builds the template, fills each tab, computes, audits and hands over", async () => {
    const r = await metrics();
    expect(r.result.status).toBe("completed");
    expect(r.events()).toEqual(HAPPY);
    const data = r.ws.readJson<Data>(Q.data);
    expect(data?.tabs.terms.scalars?.target_size.value).toBe(750);
    expect(data?.tabs.terms.scalars?.product_name.value).toBe("Alder Ridge Labs Product IV");
    // The analyst's answer picked the later Backlog of Product III, cited from the quarterly report.
    expect(cell(data, "release_history", 2, "backlog")).toBe(389.7);
    expect(data?.tabs.release_history.rows?.[2].backlog).toMatchObject({
      source: { file: "documents/q2-report.md" },
    });
    expect(cell(data, "release_history", 0, "ratio")).toBeCloseTo((301.6 + 12.5) / 172.4, 9);
    expect(data?.summary.pooled_ratio.value).toBeCloseTo(
      (301.6 + 12.5 + 198 + 176.4 + 41.2 + 389.7) / (172.4 + 231.5 + 312.8),
      9,
    );
    expect(r.ws.readJson<Provenance>(Q.provenance)?.summary).toEqual({
      match: 23,
      mismatch: 0,
      source_not_found: 0,
      unsourced: 0,
      empty: 1,
    });
    expect(r.ws.readText(Q.table)).toContain("| Pooled Ratio | 1.56 | x |");
    const handover = r.ws.readText(Q.handover) ?? "";
    expect(handover).toContain("Team pledge (terms.team_pledge)");
    expect(handover).toMatch(/## Unresolved\n\nNone\./);
  });

  it("keeps the example's figures out of the template", async () => {
    const r = await metrics();
    const template = r.ws.readText(Q.template) ?? "";
    for (const residue of ["Meridian", "412.9", "600"]) expect(template).not.toContain(residue);
    expect(
      JSON.parse(template).tabs[1].columns.find((c: { key: string }) => c.key === "ratio").formula,
    ).toBe("(shipped + backlog) / planned");
  });

  it("finishes at the check when every value matches its source", async () => {
    const workspace = tempWorkspace(DOCSET);
    writeFileSync(
      join(workspace, "documents/addendum.md"),
      "# Addendum\n\nThe Team pledge is 15 million units.\n",
    );
    const r = await metrics({ workspace });
    expect(r.events()).toContain("CheckProvenance:auditClean");
    expect(r.events()).not.toContain("RuleFindings:auditClean");
    expect(r.ws.readJson<Data>(Q.data)?.tabs.terms.scalars?.team_pledge.value).toBe(15);
  });

  it("reuses the template and the valid parts on the next run, and rebuilds the template when asked", async () => {
    const first = await metrics();
    const again = await metrics({ workspace: first.workspace });
    expect(again.events().slice(0, 4)).toEqual([
      "CheckTemplate:templateReady",
      "CheckCollection:documentsFound",
      "NextTab:allTabsWritten",
      "Compute:tableFilled",
    ]);
    const rebuilt = await metrics({ workspace: first.workspace, vars: { rebuildTemplate: true } });
    expect(rebuilt.events()[0]).toBe("CheckTemplate:templateMissing");
  });

  it("has no stage to run without a template or a house workbook", async () => {
    const r = await metrics({ seed: false });
    expect(r.events()).toEqual(["CheckTemplate:noStage", "Handover:completed"]);
    expect(r.ws.readText(Q.handover)).toContain("No stage");
  });
});

describe("input states are replaceable", () => {
  /** A workspace with the house workbook only. */
  const withoutDocuments = () => {
    const workspace = tempWorkspace(false);
    mkdirSync(join(workspace, ".qa"), { recursive: true });
    cpSync(join(DOCSET, ".qa/examples"), join(workspace, ".qa/examples"), { recursive: true });
    return workspace;
  };

  it("asks for documents when there are none; another layer can provide them", async () => {
    const workspace = withoutDocuments();
    const r = await metrics({
      workspace,
      answers: { ...ANSWERS, files: { copyFrom: join(DOCSET, "documents") } },
    });
    expect(r.events().slice(2, 5)).toEqual([
      "CheckCollection:documentsMissing",
      "RequestDocuments:documentsProvided",
      "CheckCollection:documentsFound",
    ]);
    expect(r.result.status).toBe("completed");
  });

  it("fails cleanly when nobody provides documents", async () => {
    const workspace = withoutDocuments();
    const r = await metrics({ workspace, answers: { files: () => undefined } });
    expect(r.result.status).toBe("failed");
    expect(r.events().slice(-2)).toEqual(["RequestDocuments:failed", "Failed:reported"]);
    expect(r.ws.readText(Q.failure)).toContain("RequestDocuments");
  });

  it("an agent answers the analyst's questions in place of a person", async () => {
    const prompts: string[] = [];
    const analyst: AgentCli = {
      name: "fake-analyst",
      async invoke(call) {
        prompts.push(call.prompt);
        const answers = { backlog_alder_ridge_labs_product_iii: "release history date" };
        return { ok: true, text: JSON.stringify({ answers }), data: { answers } };
      },
    };
    const r = await metrics({
      layers: [inputProviderLayer(new AgentInputProvider(analyst, ["questions"]))],
    });
    expect(r.result.status).toBe("completed");
    expect(prompts[0]).toContain("prefer the most recent figure");
    expect(prompts[0]).toContain("backlog_alder_ridge_labs_product_iii");
    expect(cell(r.ws.readJson<Data>(Q.data), "release_history", 2, "backlog")).toBe(368.9);
  });

  it("asks nothing where the worker raises no question", async () => {
    const r = await metrics({ faults: { noQuestions: true } });
    expect(r.events()).not.toContain("AskAnalyst:answersGiven");
    expect(r.result.status).toBe("completed");
  });
});

describe("triggers drive retries, the tab loop and the audit from the artifacts", () => {
  it("retries a template that carries the example's values, telling the builder why", async () => {
    const r = await metrics({ faults: { badTemplateOnce: true } });
    expect(r.events().slice(0, 3)).toEqual([
      "CheckTemplate:templateMissing",
      "BuildTemplate:templateInvalid",
      "BuildTemplate:templateBuilt",
    ]);
    expect(r.transitions[1].reason).toContain(
      "the template carries the example's values: Meridian Systems IV",
    );
    expect(r.result.status).toBe("completed");
  });

  it("retries a malformed part, then passes a tab over after three attempts", async () => {
    const once = await metrics({ faults: { badTabOnce: true } });
    expect(once.events().slice(3, 6)).toEqual([
      "NextTab:tabSelected",
      "FillTab:tabIncomplete",
      "FillTab:tabWritten",
    ]);
    const always = await metrics({ faults: { badTab: "terms" } });
    expect(always.events().slice(3, 8)).toEqual([
      "NextTab:tabSelected",
      "FillTab:tabIncomplete",
      "FillTab:tabIncomplete",
      "FillTab:tabPassedOver",
      "NextTab:tabSelected",
    ]);
    expect(always.ws.readJson<Fill>(Q.fill)?.passedOver).toEqual(["terms"]);
    expect(always.ws.readText(Q.handover)).toContain(
      "- tab terms: no valid part after three attempts",
    );
    expect(always.result.status).toBe("completed");
  });

  it("refines once from the auditor's findings, then the audit is clean", async () => {
    const r = await metrics({ faults: { wrongValue: true } });
    const tail = r.events().slice(HAPPY.length - 4);
    expect(tail).toEqual([
      "Compute:tableFilled",
      "CheckProvenance:needsRuling",
      "RuleFindings:findingsFound",
      "Refine:refined",
      "Compute:tableFilled",
      "CheckProvenance:needsRuling",
      "RuleFindings:auditClean",
      "Handover:completed",
    ]);
    expect(cell(r.ws.readJson<Data>(Q.data), "release_history", 1, "shipped")).toBe(198);
  });

  it("ships with the findings named when the refinement changes nothing", async () => {
    const r = await metrics({ faults: { wrongValue: true, refineDoesNothing: true } });
    expect(r.events().slice(-2)).toEqual(["Refine:refineIneffective", "Handover:completed"]);
    expect(r.ws.readText(Q.handover)).toContain(
      "release_history[Alder Ridge Labs Product II].shipped: mismatch (the source prints 198)",
    );
  });

  it("ships with the findings named when they survive the one refinement pass", async () => {
    const r = await metrics({ faults: { wrongValue: true, refineWrong: true } });
    expect(r.events().slice(-3)).toEqual([
      "CheckProvenance:needsRuling",
      "RuleFindings:findingsRemain",
      "Handover:completed",
    ]);
    expect(r.events().filter((e) => e.startsWith("Refine:"))).toEqual(["Refine:refined"]);
    expect(r.ws.readText(Q.handover)).toContain("shipped: mismatch");
  });

  it("asks the auditor again for missing rulings, then ships with them named", async () => {
    const r = await metrics({ faults: { incompleteRulings: true } });
    expect(r.events().slice(-4)).toEqual([
      "RuleFindings:rulingsIncomplete",
      "RuleFindings:rulingsIncomplete",
      "RuleFindings:findingsRemain",
      "Handover:completed",
    ]);
    expect(r.ws.readText(Q.handover)).toContain("terms.team_pledge: no ruling");
  });
});

describe("agent states call a pluggable CLI with the state's prompt", () => {
  it("gives the tab worker its tab through the declared input variable", async () => {
    const def = await load(METRICS);
    const prompts: Record<string, string[]> = {};
    let current: ProcessContext | undefined;
    const cli: AgentCli = {
      name: "fake-cli",
      async invoke(call) {
        const key = current?.state.key as string;
        prompts[key] = [...(prompts[key] ?? []), call.prompt];
        await def.scripted?.handlers?.[key]?.(current as ProcessContext);
        return { ok: true, text: '{"status": "done"}', data: { status: "done" } };
      },
    };
    const capture: Layer = {
      name: "capture",
      setup: (rt) => {
        rt.on("state:enter", ({ ctx }) => {
          current = ctx;
        });
      },
    };
    const r = await metrics({ agent: cli, layers: [capture] });
    expect(r.result.status).toBe("completed");
    expect(Object.keys(prompts).sort()).toEqual(["BuildTemplate", "FillTab", "RuleFindings"]);
    expect(prompts.FillTab[0]).toContain('variable `currentTab` = "terms"');
    expect(prompts.FillTab[1]).toContain('variable `currentTab` = "release_history"');
    expect(prompts.FillTab[0]).toContain("`.qa/tabs/*.json`");
    expect(prompts.RuleFindings[0]).toContain("You are the auditor.");
  });
});
