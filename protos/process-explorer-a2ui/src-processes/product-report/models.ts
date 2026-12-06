// PROTOTYPE process models, re-modelled from simple to detailed.
// Same schema as the report-processes deck: `transitions` are [from, event, to] ("" = initial/final),
// every state and event may carry a `label` (else the explorer shows the words of its key),
// every leaf declares its `events` as { source, trigger, condition }, `process` names a sub-process
// the state runs once per item, in parallel.

import type { EventInfo, Level, StateConfig } from "@/core/engine/types";

const ev = (source: string, trigger: string, condition: string): EventInfo => ({
  source,
  trigger,
  condition,
});
const st = (
  key: string,
  label: string,
  summary: string,
  more: Partial<StateConfig> = {},
): StateConfig => ({ key, label, summary, actor: "system", ...more });
/** The child state at `path` (indexes into `states`): the L2 configs reuse L1's states. */
const at = (config: StateConfig, ...path: number[]): StateConfig =>
  path.reduce((c, i) => (c.states ?? [])[i], config);

// ── Level 0: the five stages, one line ────────────────────────────────────────────────────────

const L0 = {
  key: "ProductReport",
  label: "Product report",
  summary: "Examples → template → data analysis → extraction → report.",
  goal: "A cited product report built from the house's example reports and the product's docset.",
  transitions: [
    ["", "*", "ExamplesAnalysis"],
    ["ExamplesAnalysis", "examplesAnalysed", "TemplateGeneration"],
    ["TemplateGeneration", "templateReady", "DataAnalysis"],
    ["DataAnalysis", "sourcesMapped", "DataExtraction"],
    ["DataExtraction", "dataExtracted", "ReportGeneration"],
    ["ReportGeneration", "reportDelivered", ""],
  ],
  states: [
    st(
      "ExamplesAnalysis",
      "Examples analysis",
      "Read the example reports and find their common structure.",
      {
        goal: "Know which sections every report of this house has.",
        events: {
          examplesAnalysed: ev(
            "system",
            "structure computed",
            "every example is read and at least one section heading is shared",
          ),
        },
      },
    ),
    st(
      "TemplateGeneration",
      "Template generation",
      "Turn the common structure into a report template.",
      {
        goal: "One template: sections, kind, guidance, length.",
        events: {
          templateReady: ev(
            "system",
            "template checked",
            "every section has a heading, a kind and guidance",
          ),
        },
      },
    ),
    st(
      "DataAnalysis",
      "Data analysis",
      "Index the docset, identify the product, map sources to sections.",
      {
        goal: "Each template section knows which documents to read.",
        events: {
          sourcesMapped: ev(
            "system",
            "source map built",
            "the product is identified and every retrieval section has a source list",
          ),
        },
      },
    ),
    st("DataExtraction", "Data extraction", "Fill each section from its sources, with citations.", {
      goal: "Every section filled or its gaps named.",
      events: {
        dataExtracted: ev(
          "system",
          "last part written",
          "every part is filled or has its gaps recorded",
        ),
      },
    }),
    st("ReportGeneration", "Report generation", "Assemble, audit and deliver the report.", {
      goal: "A delivered report whose every fact cites a page.",
      events: { reportDelivered: ev("system", "file written", "the report file exists") },
    }),
  ],
} satisfies StateConfig;

// ── Level 1: each stage opens into its steps; loops appear ────────────────────────────────────

const L1 = {
  ...L0,
  summary: "The five stages, each broken into its steps, with the citation and refinement loops.",
  transitions: [...L0.transitions, ["ExamplesAnalysis", "noExamples", ""]],
  states: [
    st("ExamplesAnalysis", "Examples analysis", "List, read and compare the example reports.", {
      transitions: [
        ["", "*", "ListExamples"],
        ["ListExamples", "examplesFound", "ReadExamples"],
        ["ListExamples", "noExamples", ""],
        ["ReadExamples", "examplesRead", "CompareStructures"],
        ["CompareStructures", "examplesAnalysed", ""],
      ],
      states: [
        st("ListExamples", "List examples", "List the house's example reports.", {
          events: {
            examplesFound: ev("tool", "listing result", "at least one example report exists"),
            noExamples: ev("tool", "listing result", "the examples folder is empty"),
          },
        }),
        st(
          "ReadExamples",
          "Read examples",
          "Read each example, one after the other, and split it into sections.",
          {
            events: {
              examplesRead: ev(
                "system",
                "last example read",
                "every listed example has been split into sections",
              ),
            },
          },
        ),
        st(
          "CompareStructures",
          "Compare structures",
          "Align headings across examples; count how often each section appears.",
          {
            events: {
              examplesAnalysed: ev(
                "system",
                "alignment done",
                "at least one section appears in more than half of the examples",
              ),
            },
          },
        ),
      ],
    }),
    st("TemplateGeneration", "Template generation", "Draft the template, then check it.", {
      transitions: [
        ["", "*", "DraftTemplate"],
        ["DraftTemplate", "templateDrafted", "CheckTemplate"],
        ["CheckTemplate", "templateInvalid", "DraftTemplate"],
        ["CheckTemplate", "templateReady", ""],
      ],
      states: [
        st(
          "DraftTemplate",
          "Draft template",
          "Keep sections found in at least half of the examples; write guidance and length.",
          {
            events: {
              templateDrafted: ev("agent", "draft written", "the draft lists at least one section"),
            },
          },
        ),
        st(
          "CheckTemplate",
          "Check template",
          "Gate: every section has a heading, a kind and guidance.",
          {
            events: {
              templateReady: ev(
                "tool",
                "check result",
                "no section misses a heading, a kind or guidance",
              ),
              templateInvalid: ev(
                "tool",
                "check result",
                "a section misses a heading, a kind or guidance",
              ),
            },
          },
        ),
      ],
    }),
    st("DataAnalysis", "Data analysis", "Index the docset, identify the product, map sources.", {
      transitions: [
        ["", "*", "ReadDocset"],
        ["ReadDocset", "docsetIndexed", "IdentifyProduct"],
        ["IdentifyProduct", "productIdentified", "MapSources"],
        ["MapSources", "sourcesMapped", ""],
      ],
      states: [
        st("ReadDocset", "Read docset", "Open every document and index its pages.", {
          events: {
            docsetIndexed: ev(
              "tool",
              "index built",
              "every document has at least one indexed page",
            ),
          },
        }),
        st(
          "IdentifyProduct",
          "Identify product",
          "Pick the product most documents are about; record the rest as assumed.",
          {
            events: {
              productIdentified: ev(
                "system",
                "vote counted",
                "one product has the majority of documents (recorded as assumed)",
              ),
            },
          },
        ),
        st(
          "MapSources",
          "Map sources",
          "For each section, rank documents and keep the best ones.",
          {
            events: {
              sourcesMapped: ev("system", "map built", "every retrieval section has a source list"),
            },
          },
        ),
      ],
    }),
    st("DataExtraction", "Data extraction", "Plan the parts, then extract them one at a time.", {
      transitions: [
        ["", "*", "PlanParts"],
        ["PlanParts", "partsPlanned", "ExtractParts"],
        ["ExtractParts", "partExtracted", "ExtractParts"],
        ["ExtractParts", "dataExtracted", ""],
      ],
      states: [
        st("PlanParts", "Plan parts", "One part per template section still to fill.", {
          events: { partsPlanned: ev("system", "plan written", "at least one part needs filling") },
        }),
        st(
          "ExtractParts",
          "Extract next part",
          "Search, extract, cite and write the next part (sequential).",
          {
            events: {
              partExtracted: ev("system", "part written", "a part was written and parts remain"),
              dataExtracted: ev("system", "last part written", "no part remains to fill"),
            },
          },
        ),
      ],
    }),
    st("ReportGeneration", "Report generation", "Assemble, audit, refine, deliver.", {
      transitions: [
        ["", "*", "Assemble"],
        ["Assemble", "assembled", "AuditReport"],
        ["AuditReport", "auditClean", "Deliver"],
        ["AuditReport", "findingsOpen", "Refine"],
        ["Refine", "refined", "Assemble"],
        ["Deliver", "reportDelivered", ""],
      ],
      states: [
        st("Assemble", "Assemble", "Merge the parts in template order.", {
          events: { assembled: ev("tool", "merge result", "every part is in the merged report") },
        }),
        st("AuditReport", "Audit report", "Check every sentence for a citation.", {
          events: {
            auditClean: ev(
              "agent",
              "audit result",
              "no open finding, or the refinement pass limit (2) is reached",
            ),
            findingsOpen: ev(
              "agent",
              "audit result",
              "at least one finding and fewer than 2 passes done",
            ),
          },
        }),
        st("Refine", "Refine", "Route each finding to its part and fix it.", {
          events: {
            refined: ev("agent", "rewrites done", "every routed finding has been acted on"),
          },
        }),
        st("Deliver", "Deliver", "Write the report file.", {
          events: { reportDelivered: ev("tool", "file written", "the report file exists") },
        }),
      ],
    }),
  ],
} satisfies StateConfig;

// ── Level 2: parallel sub-processes and user stops ────────────────────────────────────────────

const user = (key: string, label: string, summary: string, more?: Partial<StateConfig>) =>
  st(key, label, summary, { actor: "user", ...more });

const L2 = {
  ...L1,
  summary:
    "Parallel workers per example, per part and per audit share; the user settles template, requirements, TOC, gaps and the final report.",
  transitions: [
    ["", "*", "ExamplesAnalysis"],
    ["ExamplesAnalysis", "examplesAnalysed", "TemplateGeneration"],
    ["ExamplesAnalysis", "noExamples", ""],
    ["TemplateGeneration", "templateReady", "DataAnalysis"],
    ["DataAnalysis", "tocConfirmed", "DataExtraction"],
    ["DataExtraction", "dataExtracted", "ReportGeneration"],
    ["ReportGeneration", "revisionRequested", "DataExtraction"],
    ["ReportGeneration", "reportDelivered", ""],
  ],
  states: [
    {
      ...L1.states[0],
      summary: "List the examples, analyse them in parallel, compare structures.",
      transitions: [
        ["", "*", "ListExamples"],
        ["ListExamples", "examplesFound", "AnalyseExamples"],
        ["ListExamples", "noExamples", ""],
        ["AnalyseExamples", "examplesRead", "CompareStructures"],
        ["CompareStructures", "examplesAnalysed", ""],
      ],
      states: [
        at(L1, 0, 0),
        st(
          "AnalyseExamples",
          "Analyse examples",
          "One ExampleAnalysis worker per example report, in parallel.",
          {
            process: "ExampleAnalysis",
            events: {
              examplesRead: ev(
                "child",
                "all workers finished",
                "every ExampleAnalysis worker has ended",
              ),
            },
          },
        ),
        at(L1, 0, 2),
      ],
    },
    {
      ...L1.states[1],
      summary: "Draft the template, let the user review it, then check it.",
      transitions: [
        ["", "*", "DraftTemplate"],
        ["DraftTemplate", "templateDrafted", "ReviewTemplate"],
        ["ReviewTemplate", "redraftRequested", "DraftTemplate"],
        ["ReviewTemplate", "templateApproved", "CheckTemplate"],
        ["CheckTemplate", "templateInvalid", "ReviewTemplate"],
        ["CheckTemplate", "templateReady", ""],
      ],
      states: [
        at(L1, 1, 0),
        user(
          "ReviewTemplate",
          "Review template",
          "The user drops, renames or re-guides sections, or asks for a redraft.",
          {
            events: {
              templateApproved: ev(
                "user",
                "Approve button",
                "the user approves the template as shown",
              ),
              redraftRequested: ev(
                "user",
                "Redraft button",
                "the user asks for a new draft with their notes",
              ),
            },
          },
        ),
        at(L1, 1, 1),
      ],
    },
    {
      ...L1.states[2],
      summary:
        "Index, identify the product, grill the user on requirements, map sources, confirm the TOC.",
      transitions: [
        ["", "*", "ReadDocset"],
        ["ReadDocset", "docsetIndexed", "IdentifyProduct"],
        ["IdentifyProduct", "productIdentified", "Requirements"],
        ["IdentifyProduct", "productAmbiguous", "Requirements"],
        ["Requirements", "requirementsSettled", "MapSources"],
        ["MapSources", "sourcesMapped", "ConfirmToc"],
        ["ConfirmToc", "tocConfirmed", ""],
      ],
      states: [
        at(L1, 2, 0),
        st("IdentifyProduct", "Identify product", "Vote on the product named in each document.", {
          events: {
            productIdentified: ev(
              "system",
              "vote counted",
              "one product has more than 75% of the documents",
            ),
            productAmbiguous: ev(
              "system",
              "vote counted",
              "no product has more than 75% of the documents",
            ),
          },
        }),
        user(
          "Requirements",
          "Requirements",
          "Grilling: the user answers or accepts each assumed default.",
          {
            events: {
              requirementsSettled: ev(
                "user",
                "Continue button",
                "every question is answered or its default accepted",
              ),
            },
          },
        ),
        at(L1, 2, 2),
        user(
          "ConfirmToc",
          "Confirm TOC",
          "The user drops parts or points them at other documents.",
          {
            events: {
              tocConfirmed: ev("user", "Confirm button", "the user confirms the table of contents"),
            },
          },
        ),
      ],
    },
    {
      ...L1.states[3],
      summary: "Plan the parts, extract them in parallel, let the user settle the gaps.",
      transitions: [
        ["", "*", "PlanParts"],
        ["PlanParts", "partsPlanned", "ExtractParts"],
        ["ExtractParts", "gapsFound", "ReviewGaps"],
        ["ExtractParts", "dataExtracted", ""],
        ["ReviewGaps", "retryRequested", "ExtractParts"],
        ["ReviewGaps", "dataExtracted", ""],
      ],
      states: [
        st(
          "PlanParts",
          "Plan parts",
          "One part per section that is not filled yet, or that the user sent back.",
          {
            events: {
              partsPlanned: ev("system", "plan written", "at least one part needs filling"),
            },
          },
        ),
        st(
          "ExtractParts",
          "Extract parts",
          "One PartExtraction worker per planned part, in parallel.",
          {
            process: "PartExtraction",
            events: {
              dataExtracted: ev(
                "child",
                "all workers finished",
                "every worker ended and no part has an open gap",
              ),
              gapsFound: ev(
                "child",
                "all workers finished",
                "at least one part has unfilled fields",
              ),
            },
          },
        ),
        user(
          "ReviewGaps",
          "Review gaps",
          "For each gap the user points to a document, or accepts it.",
          {
            events: {
              retryRequested: ev(
                "user",
                "Retry button",
                "at least one gap has a hint (a document to look in)",
              ),
              dataExtracted: ev("user", "Accept button", "the user accepts the remaining gaps"),
            },
          },
        ),
      ],
    },
    {
      ...L1.states[4],
      summary: "Assemble, audit in parallel, let the user review, deliver.",
      transitions: [
        ["", "*", "Assemble"],
        ["Assemble", "assembled", "AuditReport"],
        ["AuditReport", "auditDone", "ReviewReport"],
        ["ReviewReport", "reportApproved", "Deliver"],
        ["ReviewReport", "revisionRequested", ""],
        ["Deliver", "reportDelivered", ""],
      ],
      states: [
        at(L1, 4, 0),
        st("AuditReport", "Audit report", "One SectionAudit worker per section, in parallel.", {
          actor: "agent",
          process: "SectionAudit",
          events: {
            auditDone: ev("child", "all workers finished", "every SectionAudit worker has ended"),
          },
        }),
        user(
          "ReviewReport",
          "Review report",
          "The user reads the report and findings; approves or sends sections back.",
          {
            events: {
              reportApproved: ev("user", "Approve button", "the user approves the report"),
              revisionRequested: ev(
                "user",
                "Revise button",
                "at least one section is marked for revision",
              ),
            },
          },
        ),
        at(L1, 4, 3),
      ],
    },
  ],
} satisfies StateConfig;

// ── Sub-processes (Level 2 only) ──────────────────────────────────────────────────────────────

const ExampleAnalysis = {
  key: "ExampleAnalysis",
  label: "Example analysis",
  summary: "One example report: read, split, classify.",
  transitions: [
    ["", "*", "ReadExample"],
    ["ReadExample", "exampleRead", "SplitSections"],
    ["SplitSections", "sectionsFound", "ClassifySections"],
    ["ClassifySections", "sectionsClassified", ""],
  ],
  states: [
    st("ReadExample", "Read example", "Open the example report.", {
      actor: "tool",
      events: { exampleRead: ev("tool", "read_document result", "the document has text") },
    }),
    st("SplitSections", "Split sections", "Cut the text at its headings.", {
      events: { sectionsFound: ev("system", "split done", "at least one heading found") },
    }),
    st(
      "ClassifySections",
      "Classify sections",
      "Tag each section: prose, key-value, table, team or rating.",
      {
        actor: "agent",
        events: { sectionsClassified: ev("agent", "tags written", "every section has a kind") },
      },
    ),
  ],
} satisfies StateConfig;

const PartExtraction = {
  key: "PartExtraction",
  label: "Part extraction",
  summary: "One report part: search, read, extract, cite, reformulate.",
  transitions: [
    ["", "*", "SearchPassages"],
    ["SearchPassages", "passagesFound", "ReadPassages"],
    ["SearchPassages", "nothingFound", "RecordGap"],
    ["ReadPassages", "passagesRead", "ExtractFacts"],
    ["ExtractFacts", "factsExtracted", "CheckCitations"],
    ["CheckCitations", "citationMismatch", "ExtractFacts"],
    ["CheckCitations", "citationsVerified", "Reformulate"],
    ["Reformulate", "partWritten", ""],
    ["RecordGap", "gapRecorded", ""],
  ],
  states: [
    st(
      "SearchPassages",
      "Search passages",
      "Rank the pages of the part's sources against its fields and hints.",
      {
        actor: "tool",
        events: {
          passagesFound: ev(
            "tool",
            "search result",
            "at least one page scores above the threshold",
          ),
          nothingFound: ev(
            "tool",
            "search result",
            "no page of the part's sources scores above the threshold",
          ),
        },
      },
    ),
    st("ReadPassages", "Read passages", "Read the ranked pages.", {
      actor: "tool",
      events: { passagesRead: ev("tool", "read_document results", "every ranked page is read") },
    }),
    st("ExtractFacts", "Extract facts", "Fill the part's fields; each value carries a quote.", {
      actor: "agent",
      events: {
        factsExtracted: ev("agent", "facts written", "every field is filled or listed as unfilled"),
      },
    }),
    st(
      "CheckCitations",
      "Check citations",
      "Every quote must appear verbatim on its cited page (3 attempts).",
      {
        actor: "tool",
        events: {
          citationsVerified: ev(
            "tool",
            "add_provenance result",
            "every quote is found on its page, or 3 attempts are used",
          ),
          citationMismatch: ev(
            "tool",
            "add_provenance result",
            "a quote is not on its page and fewer than 3 attempts are used",
          ),
        },
      },
    ),
    st("Reformulate", "Reformulate", "Write the facts as house prose, numbered citations kept.", {
      actor: "agent",
      events: {
        partWritten: ev("tool", "write_part result", "the text passes length and citation rules"),
      },
    }),
    st("RecordGap", "Record gap", "Name the unfilled fields and where the worker looked.", {
      events: {
        gapRecorded: ev(
          "system",
          "gap written",
          "unfilled fields and looked-in documents recorded",
        ),
      },
    }),
  ],
} satisfies StateConfig;

const SectionAudit = {
  key: "SectionAudit",
  label: "Section audit",
  summary: "One section: coverage and faithfulness.",
  transitions: [
    ["", "*", "CheckCoverage"],
    ["CheckCoverage", "coverageChecked", "CheckFaithfulness"],
    ["CheckFaithfulness", "auditDone", ""],
  ],
  states: [
    st("CheckCoverage", "Check coverage", "Are the section's required fields all present?", {
      actor: "agent",
      events: {
        coverageChecked: ev(
          "agent",
          "coverage list",
          "every required field is marked present or missing",
        ),
      },
    }),
    st(
      "CheckFaithfulness",
      "Check faithfulness",
      "Does every sentence carry a citation that supports it?",
      {
        actor: "agent",
        events: {
          auditDone: ev(
            "agent",
            "findings written",
            "every sentence is marked supported or a finding",
          ),
        },
      },
    ),
  ],
} satisfies StateConfig;

export const LEVELS: Level[] = [
  {
    id: "L0",
    name: "L0 · Stages",
    note: "Five stages in a line. Each stage is one fake handler doing the whole stage. No loops, no user.",
    root: L0,
    processes: {},
  },
  {
    id: "L1",
    name: "L1 · Steps",
    note: "Each stage opens into steps. Loops appear (template check, next part, refinement). Parts are extracted one after another. The user is still absent: requirements are assumed.",
    root: L1,
    processes: {},
  },
  {
    id: "L2",
    name: "L2 · Parallel + user stops",
    note: "Examples, parts and audit shares run as parallel sub-processes. Five user stops: review template, requirements, confirm TOC, review gaps, review report. A revision loops the report back to extraction.",
    root: L2,
    processes: { ExampleAnalysis, PartExtraction, SectionAudit },
  },
];
