// PROTOTYPE domain state of one report run. Plain data: the actions layer writes it, the UI layer
// and the intents read and change it, tests assert on it.

import type { PtBlock } from "./portable-text";

export const REQUIREMENT_QUESTIONS = [
  { id: "product", question: "Which product is the report about?" },
  { id: "period", question: "Which reporting date should figures use?" },
  { id: "audience", question: "Who reads it: adoption committee or client?" },
  { id: "a11y", question: "Keep the optional A11y section?" },
];

/** A citation: document id, 0-based page, verbatim quote. */
export type Cite = [doc: string, page: number, quote: string];

export interface ExampleSection {
  heading: string;
  text: string;
  kind?: string;
  sectionId?: string;
}

/** One example report of the house. */
export interface Example {
  id: string;
  title: string;
  status: string;
  text: string;
  sections: ExampleSection[];
}

/** One section of the common structure across the examples. */
export interface StructureEntry {
  id: string;
  heading: string;
  variants: string[];
  freq: number;
  of: number;
  position: number;
}

export interface TemplateSection {
  id: string;
  heading: string;
  kind: string;
  phase: string;
  fields: string[];
  length: number;
  guidance?: string;
  optional?: boolean;
}

export interface TemplateIssue {
  section: string;
  missing: string[];
}

export interface Template {
  version: number;
  sections: TemplateSection[];
  issues: TemplateIssue[];
  notes: string[];
  approved: boolean;
  dropped?: string[];
}

/** A docset document. `product` and `pages` are known once it is read. */
export interface Doc {
  id: string;
  title: string;
  product?: string;
  pages: string[];
  indexed: boolean;
}

export interface Product {
  name: string;
  votes: Record<string, number>;
  share: number;
  assumed: boolean;
}

export interface Requirement {
  id: string;
  question: string;
  suggested?: string;
  answer?: string;
  assumed: boolean;
}

/** A page of a source document, or (for an analysis part) another part's text. */
export interface Passage {
  doc?: string;
  page?: number;
  part?: string;
  text: string;
}

export interface Fact {
  field: string;
  value: string;
  cite: Cite | null;
  verified?: boolean;
}

export interface Mismatch {
  field: string;
  quote: string;
  doc: string;
  /** 1-based, as shown to the user. */
  page: number;
  pageText: string;
}

export interface Finding {
  id: string;
  part: string;
  kind: string;
  text: string;
}

export interface Report {
  version: number;
  product: string;
  parts: number;
  blocks: PtBlock[];
  words: number;
  edits: number;
}

export interface Delivered {
  file: string;
  bytes: number;
  markdown: string;
}

/** What the document viewer shows: a page (and a quote on it), or an example. */
export interface Focus {
  doc?: string;
  page?: number;
  quote?: string;
  example?: string;
}

export interface ChatMessage {
  from: "user" | "system";
  stateKey: string;
  text: string;
}

export interface World {
  examples: Example[];
  structure: StructureEntry[];
  template: Template;
  docset: Doc[];
  product?: Product;
  requirements: Requirement[];
  toc: Part[];
  report?: Report;
  findings: Finding[];
  refinePasses: number;
  delivered?: Delivered;
  focus?: Focus;
  chat: ChatMessage[];
}

export function newWorld(): World {
  return {
    examples: [], // { id, title, status, text, sections: [{ heading, text, kind, sectionId }] }
    structure: [], // { id, heading, variants, freq, of }
    template: { version: 0, sections: [], issues: [], notes: [], approved: false },
    docset: [], // { id, title, product, pages, indexed }
    product: undefined, // { name, votes, share, assumed }
    requirements: REQUIREMENT_QUESTIONS.map((q) => ({
      ...q,
      suggested: undefined,
      answer: undefined,
      assumed: false,
    })),
    toc: [], // parts, see newPart
    report: undefined, // { version, product, parts, blocks: Portable Text, words, edits }
    findings: [], // { id, part, kind, text }
    refinePasses: 0,
    delivered: undefined, // { file, markdown, bytes }
    focus: undefined, // what the document viewer shows: { doc, page, quote } or { example }
    chat: [], // { from: "user" | "system", stateKey, text }
  };
}

/** One report part: a template section being filled. */
export function newPart(section: TemplateSection, sources: string[]): Part {
  return {
    id: section.id,
    heading: section.heading,
    kind: section.kind,
    phase: section.phase,
    fields: section.fields,
    length: section.length, // word limit from the template
    guidance: section.guidance,
    sources, // document ids the search reads
    hints: [], // document ids the user pointed the part at
    status: "planned", // planned · searching · reading · extracting · checking · writing · filled · gap
    passages: [], // { doc, page, text }
    facts: [], // { field, value, cite: [doc, page, quote], verified }
    mismatches: [],
    attempts: 0,
    text: "",
    draft: "",
    gaps: [], // fields with no fact
    lookedIn: [],
    revise: undefined, // the user's note when sent back for revision
  };
}

export type PartStatus =
  | "planned"
  | "searching"
  | "reading"
  | "extracting"
  | "checking"
  | "writing"
  | "filled"
  | "gap";

/** One report part: see newPart. */
export interface Part {
  id: string;
  heading: string;
  kind: string;
  phase: string;
  fields: string[];
  length: number;
  guidance?: string;
  sources: string[];
  hints: string[];
  status: PartStatus;
  passages: Passage[];
  facts: Fact[];
  mismatches: Mismatch[];
  attempts: number;
  text: string;
  draft: string;
  gaps: string[];
  lookedIn: string[];
  revise?: string;
}
