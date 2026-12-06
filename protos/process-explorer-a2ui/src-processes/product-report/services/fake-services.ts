// PROTOTYPE fake implementation of the services port, backed by fixtures.
//
// The port is the seam between the process and the real operations. The actions layer calls only
// these functions; a real implementation would call the backend tools instead (collection listing,
// read_document, search_collection, the model for drafting, extraction, reformulation and audit,
// render_report). `delay(units)` simulates latency so a run is watchable; tests pass none.
//
// Port:
//   listExamples() → [{ id, title }]
//   readExample(id) → { id, title, text }
//   classifySection({ heading, text }) → { kind, sectionId }
//   draftTemplate({ structure, version, notes }) → [section]
//   listDocset() → [{ id, title }]
//   readDocument(id) → { id, title, product, pages: [text] }
//   requirementDefaults() → { [questionId]: value }
//   rankSources(section, docs) → [docId]
//   searchPassages(part) → [{ doc, page }]
//   extractFacts(part, attempt) → [{ field, value, cite: [doc, page, quote] }]
//   reformulate(part, facts) → text with [n] citing facts[n-1]
//   judgeSection(part) → [{ kind, text }]   (findings code cannot compute)
//   writeReport(name, markdown) → { file, bytes }

import type { Doc, Fact, Part, StructureEntry, TemplateSection } from "../world";
import {
  DOCSET,
  EXAMPLES,
  EXTRACTION,
  HEADING_ALIASES,
  REQUIREMENT_DEFAULTS,
  SOURCE_MAP,
  TEMPLATE_SECTIONS,
} from "./fixtures";

const clone = <T>(v: T): T => structuredClone(v);

export function createFakeServices({
  delay = async (_units: number) => {},
}: {
  delay?: (units: number) => Promise<void>;
} = {}) {
  const sectionIdOf = (heading: string) =>
    Object.keys(HEADING_ALIASES).find((id) => HEADING_ALIASES[id].includes(heading));
  /** A hint steers the retry only when it points at the document holding the missing facts. */
  const steered = (part: Part) => {
    const s = EXTRACTION[part.id]?.steered;
    return s && part.hints.includes(s.doc) ? s : undefined;
  };

  return {
    async listExamples() {
      await delay(1);
      return EXAMPLES.map(({ id, title }) => ({ id, title }));
    },
    async readExample(id: string) {
      await delay(1);
      const ex = EXAMPLES.find((e) => e.id === id)!;
      return {
        id,
        title: ex.title,
        text: ex.sections.map((s) => `## ${s.heading}\n${s.text}`).join("\n\n"),
      };
    },
    async classifySection({ heading }: { heading: string }) {
      await delay(0.3);
      const sectionId = sectionIdOf(heading);
      return {
        sectionId,
        kind: TEMPLATE_SECTIONS.find((s) => s.id === sectionId)?.kind ?? "prose",
      };
    },
    async draftTemplate({
      structure,
      version,
      notes,
    }: {
      structure: StructureEntry[];
      version: number;
      notes: string[];
    }): Promise<TemplateSection[]> {
      await delay(2);
      const common = new Set(structure.filter((s) => s.freq / s.of >= 0.5).map((s) => s.id));
      return TEMPLATE_SECTIONS.filter((s) => common.has(s.id)).map((s) => ({
        ...clone(s),
        // The first draft cannot guide the analysis section: it has no example text to learn from.
        guidance:
          s.phase === "analysis" && version === 1
            ? ""
            : `Cover ${s.fields.join(", ")}.${notes.length ? ` Notes: ${notes.join("; ")}` : ""}`,
      }));
    },
    async listDocset() {
      await delay(1);
      return DOCSET.map(({ id, title }) => ({ id, title }));
    },
    async readDocument(id: string) {
      await delay(0.6);
      return clone(DOCSET.find((d) => d.id === id));
    },
    async requirementDefaults() {
      await delay(0.5);
      return { ...REQUIREMENT_DEFAULTS };
    },
    async rankSources(section: TemplateSection, _docs: Doc[]) {
      await delay(0.4);
      return [...(SOURCE_MAP[section.id] ?? [])];
    },
    async searchPassages(part: Part) {
      await delay(1);
      const e = EXTRACTION[part.id];
      if (!e) return [];
      const found = e.passages.filter(([doc]) => part.sources.includes(doc));
      const s = steered(part);
      return [...found, ...(s?.passages ?? [])].map(([doc, page]) => ({ doc, page }));
    },
    async extractFacts(part: Part, attempt: number) {
      await delay(1.5);
      const e = EXTRACTION[part.id];
      const facts = clone(e.facts);
      if (e.wrongFirst && attempt === 1)
        facts[facts.findIndex((f) => f.field === e.wrongFirst?.field)] = clone(e.wrongFirst);
      return [...facts, ...clone(steered(part)?.facts ?? [])];
    },
    async reformulate(part: Part, facts: Fact[]) {
      await delay(1.5);
      const e = EXTRACTION[part.id];
      const s = steered(part);
      let text =
        e.text + (s && facts.some((f) => s.facts.some((sf) => sf.field === f.field)) ? s.text : "");
      if (part.revise && e.unsupported) text = text.replace(e.unsupported, "").trim();
      return text.trim();
    },
    async judgeSection(part: Part): Promise<Array<{ kind: string; text: string }>> {
      await delay(1);
      return part.kind === "rating"
        ? [{ kind: "review", text: `Rating "${part.facts[0]?.value}" needs a human sign-off.` }]
        : [];
    },
    async writeReport(name: string, markdown: string) {
      await delay(1);
      return { file: name, bytes: markdown.length };
    },
  };
}

/** The services port, as the fake implements it. */
export type Services = ReturnType<typeof createFakeServices>;
