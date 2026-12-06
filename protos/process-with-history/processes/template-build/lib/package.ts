// The template package: where its files live and the shapes the stages exchange.

export const P = {
  examplesDir: "examples",
  examples: "examples/*.md",
  deskRules: "desk_rules.md",
  descriptionsDir: ".report/work/examples",
  descriptions: ".report/work/examples/*.json",
  structure: ".report/work/structure.json",
  answers: ".report/work/answers.json",
  review: ".report/work/review.json",
  home: ".report/template",
  template: ".report/template/template.json",
  styleGuide: ".report/template/style_guide.md",
  contentSchema: ".report/template/content_schema.md",
  notes: ".report/template/derivation_notes.md",
  homeDeskRules: ".report/template/desk_rules.md",
  skeleton: ".report/template/sample_skeleton.md",
  anchors: ".report/template/anchors.json",
  handover: ".report/handover.md",
  failure: ".report/failure.md",
} as const;

export const PHASES = ["retrieval", "analysis", "both"] as const;
export type Phase = (typeof PHASES)[number];

/** One heading of an example, in order. */
export type OutlineEntry = {
  heading: string;
  level: number;
  /** prose | infobox (label/value lines) | views (the closing judgement with a rating) */
  kind: "prose" | "infobox" | "views";
  words: number;
  /** The section holds a judgement or a figure set against a reference suite or peer. */
  judgement: boolean;
  /** Kinds of fact the section gives (never values). */
  facts: string[];
  /** Field labels, for an info box. */
  fields?: string[];
};

/** .report/work/examples/<stem>.json */
export type ExampleDescription = {
  file: string;
  title: string;
  language: string;
  outline: OutlineEntry[];
  rating?: { label: string; scale: string[] } | null;
  voice: string;
};

export type StructureSection = {
  id: string;
  heading: string;
  type: "prose" | "views";
  phase: Phase;
  guidance: string;
  analysisGuidance?: string;
  words: number;
  facts: string[];
  sources: string[];
};
export type Question = { id: string; question: string; options?: string[] };

/** .report/work/structure.json */
export type Structure = {
  name: string;
  language: string;
  layout: "single-column" | "two-column";
  sections: StructureSection[];
  infoBoxes: { id: string; title: string; fields: string[] }[];
  rating: { label: string; scale: string[] } | null;
  questions: Question[];
};

export type TemplateSection = {
  heading: string;
  type: "prose" | "views";
  phase: Phase;
  guidance: string;
  analysis?: { guidance: string; max_words?: number };
  length: { words: number };
};

/** .report/template/template.json */
export type TemplateJson = {
  name: string;
  language: string;
  layout: { mode: string; flow: string[] };
  sections: Record<string, TemplateSection>;
  info_boxes: Record<string, { title: string; fields: string[] }>;
  rating?: { label: string; scale: string[] } | null;
  labels?: Record<string, string>;
};

export type GateFailure = { group: string; message: string };
/** .report/template/anchors.json */
export type Anchors = {
  gatePassed: boolean;
  attempts: number;
  failures: GateFailure[];
  checkedAt: string;
};

/** .report/work/review.json */
export type Review = {
  decision: "approve" | "revise";
  feedback?: string;
  reviewer?: string;
  revisions: number;
};

export function isParseError(value: unknown): value is { __error: string } {
  return typeof value === "object" && value !== null && "__error" in value;
}

export function stemOf(file: string): string {
  return file.replace(/^.*\//, "").replace(/\.[^.]+$/, "");
}

export function normalizeHeading(h: string): string {
  return h.replace(/[’']/g, "'").replace(/\s+/g, " ").trim().toLowerCase();
}

/** Open questions: listed in structure.json with no answer in answers.json. */
export function openQuestions(
  structure: Structure | undefined,
  answers: Record<string, unknown> | undefined,
): Question[] {
  const qs = structure?.questions ?? [];
  return qs.filter((q) => {
    const a = answers?.[q.id];
    return a === undefined || a === null || (typeof a === "string" && a.trim() === "");
  });
}

export const MAX_GATE_ATTEMPTS = 3;
