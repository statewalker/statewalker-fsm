// PROTOTYPE sample for variant F: the product report as four process definitions and three recorded
// runs. Which child processes exist depends on the run: one ExtractSection per mapped section, a
// ResolveGap only for a section with thin sources, a FactCheck per claim the audit flags.

import type { Actor, ProcessNode } from "@/process/model";
import { type ChildScript, type Line, type Run, recordRun } from "./model";

const s = (
  key: string,
  label: string,
  actor: Actor,
  summary: string,
  more: Partial<ProcessNode> = {},
): ProcessNode => ({ key, label, actor, summary, ...more });

const ProductReport: ProcessNode = {
  key: "ProductReport",
  label: "Product report",
  summary: "Examples → template → data analysis → extraction → report.",
  transitions: [
    ["", "start", "ExamplesAnalysis"],
    ["ExamplesAnalysis", "examplesAnalysed", "TemplateGeneration"],
    ["ExamplesAnalysis", "noExamples", ""],
    ["TemplateGeneration", "templateReady", "DataAnalysis"],
    ["DataAnalysis", "sourcesMapped", "ExtractSections"],
    ["ExtractSections", "sectionsExtracted", "ReportGeneration"],
    ["ReportGeneration", "reportDelivered", ""],
  ],
  children: [
    s(
      "ExamplesAnalysis",
      "Examples analysis",
      "system",
      "List, read and compare the example reports.",
      {
        transitions: [
          ["", "*", "ListExamples"],
          ["ListExamples", "examplesFound", "ReadExamples"],
          ["ListExamples", "noExamples", ""],
          ["ReadExamples", "examplesRead", "CompareStructures"],
          ["CompareStructures", "examplesAnalysed", ""],
        ],
        children: [
          s("ListExamples", "List examples", "tool", "List the house's example reports."),
          s("ReadExamples", "Read examples", "system", "Split each example into sections."),
          s("CompareStructures", "Compare structures", "system", "Align headings across examples."),
        ],
      },
    ),
    s("TemplateGeneration", "Template generation", "agent", "Draft the template, then check it.", {
      transitions: [
        ["", "*", "DraftTemplate"],
        ["DraftTemplate", "templateDrafted", "CheckTemplate"],
        ["CheckTemplate", "templateInvalid", "DraftTemplate"],
        ["CheckTemplate", "templateReady", ""],
      ],
      children: [
        s("DraftTemplate", "Draft template", "agent", "Keep common sections; write guidance."),
        s("CheckTemplate", "Check template", "tool", "Every section has a heading and guidance."),
      ],
    }),
    s(
      "DataAnalysis",
      "Data analysis",
      "system",
      "Index the docset, identify the product, map sources.",
      {
        transitions: [
          ["", "*", "ReadDocset"],
          ["ReadDocset", "docsetIndexed", "IdentifyProduct"],
          ["IdentifyProduct", "productIdentified", "MapSources"],
          ["MapSources", "sourcesMapped", ""],
        ],
        children: [
          s("ReadDocset", "Read docset", "tool", "Open every document and index its pages."),
          s(
            "IdentifyProduct",
            "Identify product",
            "system",
            "Pick the product most documents are about.",
          ),
          s("MapSources", "Map sources", "system", "Rank documents for each section."),
        ],
      },
    ),
    s(
      "ExtractSections",
      "Extract sections",
      "system",
      "One ExtractSection process per mapped section, in parallel.",
      { spawns: "ExtractSection", perItem: "section" },
    ),
    s("ReportGeneration", "Report generation", "system", "Assemble, audit, review and deliver.", {
      transitions: [
        ["", "*", "Assemble"],
        ["Assemble", "reportAssembled", "Audit"],
        ["Audit", "auditPassed", "Review"],
        ["Review", "changesRequested", "Assemble"],
        ["Review", "approved", "Deliver"],
        ["Deliver", "reportDelivered", ""],
      ],
      children: [
        s("Assemble", "Assemble report", "system", "Put the sections in template order."),
        s("Audit", "Audit report", "agent", "Flag weak claims; one FactCheck per claim.", {
          spawns: "FactCheck",
          perItem: "claim",
        }),
        s("Review", "Review by analyst", "user", "The analyst approves or requests changes."),
        s("Deliver", "Deliver", "tool", "Write the report file."),
      ],
    }),
  ],
};

const ExtractSection: ProcessNode = {
  key: "ExtractSection",
  label: "Extract section",
  summary: "Retrieve passages, write the section, check its citations.",
  transitions: [
    ["", "start", "Retrieve"],
    ["Retrieve", "passagesFound", "Write"],
    ["Retrieve", "sourcesThin", "FillGap"],
    ["FillGap", "gapFilled", "Write"],
    ["FillGap", "sectionSkipped", ""],
    ["Write", "sectionWritten", "CheckCitations"],
    ["CheckCitations", "citationsMissing", "Write"],
    ["CheckCitations", "sectionCited", ""],
  ],
  children: [
    s("Retrieve", "Retrieve passages", "tool", "Search the mapped sources for this section."),
    s("FillGap", "Fill gap", "system", "Thin sources: resolve the gap first.", {
      spawns: "ResolveGap",
      perItem: "section",
    }),
    s("Write", "Write section", "agent", "Write the section, citing pages."),
    s("CheckCitations", "Check citations", "tool", "Every fact cites a page."),
  ],
};

const ResolveGap: ProcessNode = {
  key: "ResolveGap",
  label: "Resolve gap",
  summary: "Search the whole docset, else ask the analyst.",
  transitions: [
    ["", "start", "SearchDocset"],
    ["SearchDocset", "found", ""],
    ["SearchDocset", "nothingFound", "AskAnalyst"],
    ["AskAnalyst", "answered", "RecordAnswer"],
    ["RecordAnswer", "recorded", ""],
  ],
  children: [
    s("SearchDocset", "Search docset", "tool", "Search every document, not only the mapped ones."),
    s("AskAnalyst", "Ask analyst", "user", "The analyst provides the data or says skip."),
    s("RecordAnswer", "Record answer", "system", "Store the answer as a cited source."),
  ],
};

const FactCheck: ProcessNode = {
  key: "FactCheck",
  label: "Fact check",
  summary: "Find the claim's source and compare.",
  transitions: [
    ["", "start", "LocateSource"],
    ["LocateSource", "located", "CompareClaim"],
    ["CompareClaim", "confirmed", ""],
    ["CompareClaim", "mismatch", "Correct"],
    ["Correct", "corrected", ""],
  ],
  children: [
    s("LocateSource", "Locate source", "tool", "Open the cited page."),
    s("CompareClaim", "Compare claim", "agent", "Does the page say what the report says?"),
    s("Correct", "Correct claim", "agent", "Rewrite the claim from the page."),
  ],
};

export const DEFS: Record<string, ProcessNode> = {
  ProductReport,
  ExtractSection,
  ResolveGap,
  FactCheck,
};

// ── scenarios ─────────────────────────────────────────────────────────────────────────────────

interface SectionPlan {
  name: string;
  passages: number;
  citationRetries?: number;
  /** thin sources: how the ResolveGap child ends */
  gap?: "found" | "answered" | "skipped";
}

interface Scenario {
  id: string;
  label: string;
  templateRetries: number;
  sections: SectionPlan[];
  /** claims flagged by each audit round (one round per review round) */
  claims: { claim: string; verdict: "confirmed" | "corrected" }[][];
  reviewRounds: number;
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

function resolveGap(sec: SectionPlan): ChildScript {
  const lines: Line[] = [{ event: "start", actor: "system", to: ["SearchDocset"], ms: 2600 }];
  if (sec.gap === "found")
    lines.push({
      event: "found",
      actor: "tool",
      to: [],
      set: { result: "3 passages in the annual report" },
      ms: 0,
    });
  else
    lines.push(
      {
        event: "nothingFound",
        actor: "tool",
        to: ["AskAnalyst"],
        note: `no ${sec.name} data anywhere in the docset`,
        ms: 34000,
      },
      {
        event: "answered",
        actor: "user",
        to: ["RecordAnswer"],
        set: {
          answer: sec.gap === "skipped" ? "skip this section" : "use the Q2 risk memo (uploaded)",
        },
        ms: 500,
      },
      { event: "recorded", actor: "system", to: [], ms: 0 },
    );
  return { def: "ResolveGap", item: sec.name, data: { section: sec.name }, lines };
}

function extractSection(sec: SectionPlan, i: number): ChildScript {
  const lines: Line[] = [
    { event: "start", actor: "system", to: ["Retrieve"], ms: 2000 + 700 * i + sec.passages * 60 },
  ];
  if (sec.gap) {
    lines.push({
      event: "sourcesThin",
      actor: "tool",
      to: ["FillGap"],
      set: { passages: sec.passages },
      note: `only ${sec.passages} passages`,
      ms: 300,
      spawn: [resolveGap(sec)],
    });
    if (sec.gap === "skipped") {
      lines.push({
        event: "sectionSkipped",
        actor: "system",
        to: [],
        set: { status: "skipped" },
        ms: 0,
      });
      return {
        def: "ExtractSection",
        item: sec.name,
        data: { section: sec.name, status: "pending" },
        lines,
      };
    }
    lines.push({
      event: "gapFilled",
      actor: "system",
      to: ["Write"],
      ms: 5000 + sec.passages * 250,
    });
  } else
    lines.push({
      event: "passagesFound",
      actor: "tool",
      to: ["Write"],
      set: { passages: sec.passages },
      ms: 5000 + sec.passages * 250,
    });
  lines.push({
    event: "sectionWritten",
    actor: "agent",
    to: ["CheckCitations"],
    set: { status: "draft", uncited: sec.citationRetries ? 2 : 0 },
    ms: 500,
  });
  for (let r = 0; r < (sec.citationRetries ?? 0); r++)
    lines.push(
      {
        event: "citationsMissing",
        actor: "tool",
        to: ["Write"],
        note: "2 facts cite no page",
        ms: 3600,
      },
      {
        event: "sectionWritten",
        actor: "agent",
        to: ["CheckCitations"],
        set: { uncited: r === (sec.citationRetries ?? 0) - 1 ? 0 : 1 },
        ms: 500,
      },
    );
  lines.push({ event: "sectionCited", actor: "tool", to: [], set: { status: "filled" }, ms: 0 });
  return {
    def: "ExtractSection",
    item: sec.name,
    data: { section: sec.name, status: "pending" },
    lines,
  };
}

function factCheck(c: { claim: string; verdict: "confirmed" | "corrected" }): ChildScript {
  const lines: Line[] = [
    { event: "start", actor: "system", to: ["LocateSource"], ms: 1800 },
    { event: "located", actor: "tool", to: ["CompareClaim"], set: { page: 42 }, ms: 2600 },
  ];
  if (c.verdict === "confirmed")
    lines.push({
      event: "confirmed",
      actor: "agent",
      to: [],
      set: { verdict: "confirmed" },
      ms: 0,
    });
  else
    lines.push(
      {
        event: "mismatch",
        actor: "agent",
        to: ["Correct"],
        note: "the page gives a different figure",
        ms: 3100,
      },
      { event: "corrected", actor: "agent", to: [], set: { verdict: "corrected" }, ms: 0 },
    );
  return { def: "FactCheck", item: slug(c.claim), data: { claim: c.claim }, lines };
}

function scenarioRun(sc: Scenario): Run {
  const R = ["ReportGeneration"];
  const lines: Line[] = [
    { event: "start", actor: "system", to: ["ExamplesAnalysis", "ListExamples"], ms: 400 },
    {
      event: "examplesFound",
      actor: "tool",
      to: ["ExamplesAnalysis", "ReadExamples"],
      set: { examples: 3 },
      ms: 5200,
    },
    {
      event: "examplesRead",
      actor: "system",
      to: ["ExamplesAnalysis", "CompareStructures"],
      ms: 900,
    },
    {
      event: "examplesAnalysed",
      actor: "system",
      to: ["TemplateGeneration", "DraftTemplate"],
      set: { commonSections: sc.sections.map((x) => x.name) },
      ms: 7000,
    },
  ];
  for (let r = 0; r < sc.templateRetries; r++)
    lines.push(
      {
        event: "templateDrafted",
        actor: "agent",
        to: ["TemplateGeneration", "CheckTemplate"],
        set: { "template.version": r + 1 },
        ms: 300,
      },
      {
        event: "templateInvalid",
        actor: "tool",
        to: ["TemplateGeneration", "DraftTemplate"],
        note: "a section has no guidance",
        ms: 4100,
      },
    );
  lines.push(
    {
      event: "templateDrafted",
      actor: "agent",
      to: ["TemplateGeneration", "CheckTemplate"],
      set: { "template.version": sc.templateRetries + 1 },
      ms: 300,
    },
    { event: "templateReady", actor: "tool", to: ["DataAnalysis", "ReadDocset"], ms: 11000 },
    {
      event: "docsetIndexed",
      actor: "tool",
      to: ["DataAnalysis", "IdentifyProduct"],
      set: { "docset.documents": 42 },
      ms: 1200,
    },
    {
      event: "productIdentified",
      actor: "system",
      to: ["DataAnalysis", "MapSources"],
      set: { product: "Northwind Studio III" },
      ms: 2400,
    },
    {
      event: "sourcesMapped",
      actor: "system",
      to: ["ExtractSections"],
      set: { sections: Object.fromEntries(sc.sections.map((x) => [x.name, "pending"])) },
      ms: 600,
      spawn: sc.sections.map(extractSection),
    },
    {
      event: "sectionsExtracted",
      actor: "system",
      to: [...R, "Assemble"],
      set: {
        sections: Object.fromEntries(
          sc.sections.map((x) => [x.name, x.gap === "skipped" ? "skipped" : "filled"]),
        ),
        gaps: sc.sections
          .filter((x) => x.gap === "skipped")
          .map((x) => `${x.name}: skipped by the analyst`),
      },
      ms: 8000,
    },
  );
  for (let r = 0; r <= sc.reviewRounds; r++) {
    const claims = sc.claims[r] ?? [];
    lines.push({
      event: "reportAssembled",
      actor: "system",
      to: [...R, "Audit"],
      set: { "report.version": r + 1 },
      ms: claims.length ? 900 : 7000,
      spawn: claims.length ? claims.map(factCheck) : undefined,
    });
    lines.push({
      event: "auditPassed",
      actor: "agent",
      to: [...R, "Review"],
      set: { "audit.flagged": claims.length },
      ms: 40000,
    });
    if (r < sc.reviewRounds)
      lines.push({
        event: "changesRequested",
        actor: "user",
        to: [...R, "Assemble"],
        set: { "review.comments": ["Shorten the outlook"] },
        ms: 6000,
      });
  }
  lines.push(
    {
      event: "approved",
      actor: "user",
      to: [...R, "Deliver"],
      set: { "review.approved": true },
      ms: 700,
    },
    {
      event: "reportDelivered",
      actor: "tool",
      to: [],
      set: { "report.file": "northwind-studio-iii.pdf" },
      ms: 0,
    },
  );
  return recordRun(
    sc.id,
    sc.label,
    DEFS,
    "ProductReport",
    { product: null, sections: {}, gaps: [], report: null },
    lines,
  );
}

export const RUNS: Run[] = [
  scenarioRun({
    id: "run-1",
    label: "Run 1 · 30 Nov 14:02 · 3 sections, one gap answered, 2 fact checks",
    templateRetries: 1,
    sections: [
      { name: "Performance", passages: 14, citationRetries: 1 },
      { name: "Projects", passages: 31 },
      { name: "Risks", passages: 4, gap: "answered" },
    ],
    claims: [
      [
        { claim: "Growth 18.2%", verdict: "confirmed" },
        { claim: "Deployment of Acme", verdict: "corrected" },
      ],
    ],
    reviewRounds: 0,
  }),
  scenarioRun({
    id: "run-2",
    label: "Run 2 · 1 Dec 09:15 · 5 sections, review round, late fact check",
    templateRetries: 0,
    sections: [
      { name: "Performance", passages: 12 },
      { name: "Projects", passages: 28, citationRetries: 2 },
      { name: "Risks", passages: 9 },
      { name: "A11y", passages: 3, gap: "found" },
      { name: "Outlook", passages: 6 },
    ],
    claims: [[], [{ claim: "Ratio 1.9x", verdict: "corrected" }]],
    reviewRounds: 1,
  }),
  scenarioRun({
    id: "run-3",
    label: "Run 3 · 1 Dec 11:40 · 2 sections, one skipped",
    templateRetries: 0,
    sections: [
      { name: "Performance", passages: 10 },
      { name: "Risks", passages: 2, gap: "skipped" },
    ],
    claims: [],
    reviewRounds: 0,
  }),
];
