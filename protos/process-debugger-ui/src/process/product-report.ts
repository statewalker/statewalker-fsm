// PROTOTYPE sample: a product report process, four levels deep, and one recorded run of it with two
// loops (template re-draft, missing citations), one sub-process per section and a user review.

import { type ProcessNode, record, type ScriptLine } from "./model";

const s = (
  key: string,
  label: string,
  actor: ProcessNode["actor"],
  summary: string,
  more: Partial<ProcessNode> = {},
): ProcessNode => ({ key, label, actor, summary, ...more });

export const productReport: ProcessNode = {
  key: "ProductReport",
  label: "Product report",
  summary: "Examples → template → data analysis → extraction → report.",
  transitions: [
    ["", "start", "ExamplesAnalysis"],
    ["ExamplesAnalysis", "examplesAnalysed", "TemplateGeneration"],
    ["TemplateGeneration", "templateReady", "DataAnalysis"],
    ["DataAnalysis", "sourcesMapped", "DataExtraction"],
    ["DataExtraction", "dataExtracted", "ReportGeneration"],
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
          ["ReadExamples", "examplesRead", "CompareStructures"],
          ["CompareStructures", "examplesAnalysed", ""],
        ],
        children: [
          s("ListExamples", "List examples", "tool", "List the house's example reports."),
          s("ReadExamples", "Read examples", "system", "Split each example into sections."),
          s(
            "CompareStructures",
            "Compare structures",
            "system",
            "Align headings; count how often each section appears.",
          ),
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
        s(
          "DraftTemplate",
          "Draft template",
          "agent",
          "Keep common sections; write guidance and length.",
        ),
        s(
          "CheckTemplate",
          "Check template",
          "tool",
          "Gate: every section has a heading, a kind and guidance.",
        ),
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
      "DataExtraction",
      "Data extraction",
      "system",
      "Fill each section from its sources, one sub-process per section.",
      {
        transitions: [
          ["", "*", "ExtractSection"],
          ["ExtractSection", "sectionCited", "ExtractSection"],
          ["ExtractSection", "dataExtracted", ""],
        ],
        children: [
          s(
            "ExtractSection",
            "Extract section",
            "system",
            "Retrieve passages, write the section, check its citations.",
            {
              perItem: "section",
              transitions: [
                ["", "*", "Retrieve"],
                ["Retrieve", "passagesFound", "Write"],
                ["Write", "sectionWritten", "CheckCitations"],
                ["CheckCitations", "citationsMissing", "Write"],
                ["CheckCitations", "sectionCited", ""],
              ],
              children: [
                s(
                  "Retrieve",
                  "Retrieve passages",
                  "tool",
                  "Search the mapped sources for this section.",
                ),
                s(
                  "Write",
                  "Write section",
                  "agent",
                  "Write the section from the passages, citing pages.",
                ),
                s("CheckCitations", "Check citations", "tool", "Gate: every fact cites a page."),
              ],
            },
          ),
        ],
      },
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
        s("Audit", "Audit report", "agent", "Check facts against citations; flag weak claims."),
        s("Review", "Review by analyst", "user", "The analyst approves or requests changes."),
        s("Deliver", "Deliver", "tool", "Write the report file."),
      ],
    }),
  ],
};

const X = (section: string, leaf: string) => ["DataExtraction", `ExtractSection#${section}`, leaf];

const script: ScriptLine[] = [
  { event: "start", actor: "system", to: ["ExamplesAnalysis", "ListExamples"], ms: 400 },
  {
    event: "examplesFound",
    actor: "tool",
    to: ["ExamplesAnalysis", "ReadExamples"],
    set: { examples: ["2025-Q3 Beta.pdf", "2025-Q4 Alpha.pdf", "2026-Q1 Gamma.pdf"] },
    ms: 5200,
  },
  {
    event: "examplesRead",
    actor: "system",
    to: ["ExamplesAnalysis", "CompareStructures"],
    set: { examplesRead: 3 },
    ms: 900,
  },
  {
    event: "examplesAnalysed",
    actor: "system",
    to: ["TemplateGeneration", "DraftTemplate"],
    set: { commonSections: ["Summary", "Performance", "Projects", "Risks", "Outlook"] },
    ms: 7400,
  },
  {
    event: "templateDrafted",
    actor: "agent",
    to: ["TemplateGeneration", "CheckTemplate"],
    set: { "template.version": 1, "template.sections": 5, "template.missingGuidance": ["Risks"] },
    ms: 300,
  },
  {
    event: "templateInvalid",
    actor: "tool",
    to: ["TemplateGeneration", "DraftTemplate"],
    note: "Section 'Risks' has no guidance",
    ms: 4100,
  },
  {
    event: "templateDrafted",
    actor: "agent",
    to: ["TemplateGeneration", "CheckTemplate"],
    set: { "template.version": 2, "template.missingGuidance": [] },
    ms: 300,
  },
  { event: "templateReady", actor: "tool", to: ["DataAnalysis", "ReadDocset"], ms: 11800 },
  {
    event: "docsetIndexed",
    actor: "tool",
    to: ["DataAnalysis", "IdentifyProduct"],
    set: { "docset.documents": 42, "docset.pages": 1310 },
    ms: 1200,
  },
  {
    event: "productIdentified",
    actor: "system",
    to: ["DataAnalysis", "MapSources"],
    set: { product: { name: "Northwind Studio III", confidence: 0.86, assumed: true } },
    note: "3 documents are about another product: recorded as assumed",
    ms: 2600,
  },
  {
    event: "sourcesMapped",
    actor: "system",
    to: X("Performance", "Retrieve"),
    set: { sourceMap: { Performance: 7, Projects: 12, Risks: 5 }, currentSection: "Performance" },
    ms: 1900,
  },
  {
    event: "passagesFound",
    actor: "tool",
    to: X("Performance", "Write"),
    set: { passages: 14 },
    ms: 9300,
  },
  {
    event: "sectionWritten",
    actor: "agent",
    to: X("Performance", "CheckCitations"),
    set: { "sections.Performance": "draft", uncited: 2 },
    ms: 500,
  },
  {
    event: "citationsMissing",
    actor: "tool",
    to: X("Performance", "Write"),
    note: "2 facts cite no page (Growth, Ratio)",
    ms: 3700,
  },
  {
    event: "sectionWritten",
    actor: "agent",
    to: X("Performance", "CheckCitations"),
    set: { uncited: 0 },
    ms: 500,
  },
  {
    event: "sectionCited",
    actor: "tool",
    to: X("Projects", "Retrieve"),
    set: { "sections.Performance": "filled", currentSection: "Projects" },
    ms: 2300,
  },
  {
    event: "passagesFound",
    actor: "tool",
    to: X("Projects", "Write"),
    set: { passages: 31 },
    ms: 12600,
  },
  {
    event: "sectionWritten",
    actor: "agent",
    to: X("Projects", "CheckCitations"),
    set: { "sections.Projects": "draft" },
    ms: 600,
  },
  {
    event: "sectionCited",
    actor: "tool",
    to: X("Risks", "Retrieve"),
    set: { "sections.Projects": "filled", currentSection: "Risks" },
    ms: 1700,
  },
  {
    event: "passagesFound",
    actor: "tool",
    to: X("Risks", "Write"),
    set: { passages: 4 },
    note: "only 4 passages: thin sources",
    ms: 6100,
  },
  {
    event: "sectionWritten",
    actor: "agent",
    to: X("Risks", "CheckCitations"),
    set: { "sections.Risks": "draft" },
    ms: 400,
  },
  {
    event: "dataExtracted",
    actor: "system",
    to: ["ReportGeneration", "Assemble"],
    set: {
      "sections.Risks": "partial",
      gaps: ["Risks: no 2026 stress test in the docset"],
      currentSection: null,
    },
    ms: 1500,
  },
  {
    event: "reportAssembled",
    actor: "system",
    to: ["ReportGeneration", "Audit"],
    set: { "report.pages": 18, "report.facts": 96 },
    ms: 8800,
  },
  {
    event: "auditPassed",
    actor: "agent",
    to: ["ReportGeneration", "Review"],
    set: { "audit.uncitedFacts": 0, "audit.warnings": 1 },
    ms: 64000,
  },
  {
    event: "changesRequested",
    actor: "user",
    to: ["ReportGeneration", "Assemble"],
    set: { "review.comments": ["Shorten the outlook"] },
    ms: 1400,
  },
  {
    event: "reportAssembled",
    actor: "system",
    to: ["ReportGeneration", "Audit"],
    set: { "report.pages": 17 },
    ms: 7900,
  },
  { event: "auditPassed", actor: "agent", to: ["ReportGeneration", "Review"], ms: 21000 },
  {
    event: "approved",
    actor: "user",
    to: ["ReportGeneration", "Deliver"],
    set: { "review.approved": true },
    ms: 700,
  },
  {
    event: "reportDelivered",
    actor: "tool",
    to: [],
    set: { "report.file": "northwind-studio-iii-2026-q2.pdf" },
    ms: 0,
  },
];

const initial = {
  examples: [],
  template: null,
  docset: { documents: 0, pages: 0 },
  product: null,
  sections: {},
  gaps: [],
  report: null,
};

export const productReportRun = record(productReport, initial, script);
