// PROTOTYPE domain state of one report run. Plain data: the actions layer writes it, the UI layer
// and the intents read and change it, tests assert on it.

export const REQUIREMENT_QUESTIONS = [
  { id: "product", question: "Which product is the report about?" },
  { id: "period", question: "Which reporting date should figures use?" },
  { id: "audience", question: "Who reads it: adoption committee or client?" },
  { id: "a11y", question: "Keep the optional A11y section?" },
];

export function newWorld() {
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
export function newPart(section, sources) {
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
