// PROTOTYPE product-report triggers: the event conditions of models.js, as code. Each turns a state's
// signal (an action's "done" result, or a user's "intent") into `{ event, facts }`; the facts are
// what the debugger shows as the reason. Returning nothing proposes no event.

import type { Scope, Signal } from "@/core/engine/types";

type Proposal = { event: string; facts: Record<string, unknown> } | undefined;

const ev = (event: string, facts: Record<string, unknown>) => ({ event, facts });
const pct = (x: number) => `${Math.round(x * 100)}%`;
const list = (xs?: string[]) => (xs?.length ? xs.join(", ") : "none");

/** Trigger on the state's action result. The result is whatever the state's action returned, hence `any`. */
// biome-ignore lint/suspicious/noExplicitAny: action results are open-ended, one shape per state
const onDone = (fn: (result: any, s: Scope) => Proposal) => (signal: Signal, s: Scope) =>
  signal.type === "done" ? fn(signal.result, s) : undefined;
/** Trigger on user decisions: intent name → event. Edits (no mapping) propose nothing. */
const onIntent = (map: Record<string, string>) => (signal: Signal) =>
  signal.type === "intent" && map[signal.name]
    ? ev(map[signal.name], { ...signal.result?.facts, by: signal.by })
    : undefined;

export const triggers = {
  // ── L0 stages ──
  ExamplesAnalysis: onDone((r) =>
    r.examples
      ? ev("examplesAnalysed", {
          "examples read": `${r.read} of ${r.examples}`,
          "sections in > half of examples": r.shared,
        })
      : ev("noExamples", { examples: 0 }),
  ),
  TemplateGeneration: onDone((r) =>
    ev("templateReady", {
      sections: r.sections,
      "sections with issues": r.issues,
      drafts: r.drafts,
    }),
  ),
  DataAnalysis: onDone((r) =>
    ev("sourcesMapped", {
      product: `${r.product} (${pct(r.share)}, assumed)`,
      parts: r.parts,
      "requirements assumed": r.assumed,
    }),
  ),
  DataExtraction: onDone((r) =>
    ev("dataExtracted", { "parts written": r.written, "parts with gaps": list(r.gaps) }),
  ),
  ReportGeneration: onDone((r) =>
    ev("reportDelivered", {
      file: r.file,
      bytes: r.bytes,
      "findings shipped unresolved": r.findings,
    }),
  ),

  // ── ExamplesAnalysis ──
  ListExamples: onDone((r) =>
    r.examples ? ev("examplesFound", { examples: r.examples }) : ev("noExamples", { examples: 0 }),
  ),
  ReadExamples: onDone((r) =>
    r.read === r.of ? ev("examplesRead", { "examples split": `${r.read} of ${r.of}` }) : undefined,
  ),
  AnalyseExamples: onDone((r) => ev("examplesRead", { workers: r.workers, ended: r.ended })),
  CompareStructures: onDone((r) =>
    r.shared
      ? ev("examplesAnalysed", {
          "distinct sections": r.distinct,
          "in > half of examples": r.shared,
        })
      : undefined,
  ),
  ReadExample: onDone((r) =>
    r.characters ? ev("exampleRead", { characters: r.characters }) : undefined,
  ),
  SplitSections: onDone((r) =>
    r.headings.length ? ev("sectionsFound", { headings: r.headings.join(" · ") }) : undefined,
  ),
  ClassifySections: onDone((r) =>
    r.unclassified
      ? undefined
      : ev("sectionsClassified", {
          kinds: Object.entries(r.kinds)
            .map(([k, n]) => `${k} ${n}`)
            .join(", "),
        }),
  ),

  // ── TemplateGeneration ──
  DraftTemplate: onDone((r) =>
    r.sections
      ? ev("templateDrafted", { version: r.version, sections: r.sections, notes: r.notes })
      : undefined,
  ),
  ReviewTemplate: onIntent({
    approveTemplate: "templateApproved",
    requestRedraft: "redraftRequested",
  }),
  CheckTemplate: onDone((r) =>
    r.issues.length
      ? ev(
          "templateInvalid",
          Object.fromEntries(
            r.issues.map((i: { section: string; missing: string[] }) => [
              i.section,
              `missing ${i.missing.join(", ")}`,
            ]),
          ),
        )
      : ev("templateReady", { sections: r.sections, "sections with issues": 0 }),
  ),

  // ── DataAnalysis ──
  ReadDocset: onDone((r) =>
    r.empty
      ? undefined
      : ev("docsetIndexed", {
          documents: r.documents,
          "indexed pages": r.pages,
          "documents without pages": r.empty,
        }),
  ),
  IdentifyProduct: onDone((r, s) => {
    const votes = Object.entries(r.votes)
      .map(([k, v]) => `${k}: ${v}`)
      .join(", ");
    const strict = Boolean(s.config.events?.productAmbiguous); // L2: ask the user at 75% or below
    if (strict && r.share <= 0.75)
      return ev("productAmbiguous", { votes, "top share": pct(r.share), threshold: "75%" });
    return ev("productIdentified", {
      votes,
      "top share": pct(r.share),
      recorded: strict ? "identified" : "assumed",
    });
  }),
  Requirements: onIntent({ settleRequirements: "requirementsSettled" }),
  MapSources: onDone((r) =>
    r.withoutSources
      ? undefined
      : ev("sourcesMapped", {
          parts: r.parts,
          "retrieval parts without sources": 0,
          "analysis parts": r.analysis,
        }),
  ),
  ConfirmToc: onIntent({ confirmToc: "tocConfirmed" }),

  // ── DataExtraction ──
  PlanParts: onDone((r) =>
    r.parts.length ? ev("partsPlanned", { parts: r.parts.join(", ") }) : undefined,
  ),
  ExtractParts: onDone((r, s) => {
    if (s.config.process) {
      const facts = { workers: r.workers, ended: r.ended, "parts with gaps": list(r.gaps) };
      return r.gaps.length ? ev("gapsFound", facts) : ev("dataExtracted", facts);
    }
    return r.left
      ? ev("partExtracted", { written: r.written, attempts: r.attempts, "parts left": r.left })
      : ev("dataExtracted", { "parts left": 0, "parts with gaps": list(r.gaps) });
  }),
  ReviewGaps: onIntent({ retryGaps: "retryRequested", acceptGaps: "dataExtracted" }),

  // ── PartExtraction ──
  SearchPassages: onDone((r) =>
    r.passages
      ? ev("passagesFound", { passages: r.passages, "looked in": list(r.lookedIn) })
      : ev("nothingFound", { passages: 0, "looked in": list(r.lookedIn), hints: list(r.hints) }),
  ),
  ReadPassages: onDone((r) => ev("passagesRead", { "pages read": r.pages })),
  ExtractFacts: onDone((r) =>
    ev("factsExtracted", {
      filled: `${r.filled} of ${r.of}`,
      unfilled: list(r.unfilled),
      attempt: r.attempt,
    }),
  ),
  CheckCitations: onDone((r) => {
    const [m] = r.mismatches;
    if (m && r.attempts < r.maxAttempts)
      return ev("citationMismatch", {
        quote: `"${m.quote}"`,
        [`${m.doc} p.${m.page} says`]: `"${m.pageText}"`,
        attempt: `${r.attempts} of ${r.maxAttempts}`,
      });
    return ev("citationsVerified", {
      quotes: r.quotes,
      "found on page": r.verified,
      attempts: r.attempts,
    });
  }),
  Reformulate: onDone((r) =>
    r.words <= r.limit
      ? ev("partWritten", { words: r.words, limit: r.limit, citations: r.citations })
      : undefined,
  ),
  RecordGap: onDone((r) =>
    ev("gapRecorded", { unfilled: list(r.unfilled), "looked in": list(r.lookedIn) }),
  ),

  // ── ReportGeneration ──
  Assemble: onDone((r) => ev("assembled", { parts: r.parts, words: r.words, version: r.version })),
  AuditReport: onDone((r, s) => {
    if (s.config.process) return ev("auditDone", { workers: r.workers, findings: r.findings });
    const facts = { findings: r.findings, "refinement passes": `${r.passes} of ${r.maxPasses}` };
    return r.findings && r.passes < r.maxPasses
      ? ev("findingsOpen", facts)
      : ev("auditClean", facts);
  }),
  Refine: onDone((r) =>
    ev("refined", {
      "parts rewritten": r.rewritten.length
        ? r.rewritten.join(", ")
        : "none (findings need data, not rewriting)",
      pass: r.passes,
    }),
  ),
  ReviewReport: onIntent({ approveReport: "reportApproved", requestRevision: "revisionRequested" }),
  Deliver: onDone((r) =>
    r.file ? ev("reportDelivered", { file: r.file, bytes: r.bytes }) : undefined,
  ),

  // ── SectionAudit ──
  CheckCoverage: onDone((r) =>
    ev("coverageChecked", { fields: r.fields, missing: list(r.missing) }),
  ),
  CheckFaithfulness: onDone((r) =>
    ev("auditDone", { sentences: r.sentences, findings: list(r.findings) }),
  ),
};
