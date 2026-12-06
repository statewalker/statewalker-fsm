// PROTOTYPE the generated report as a Portable Text document (https://www.portabletext.org/).
// React-free: the actions build the document, intents replace it after an edit, and the delivered
// markdown is serialised from it. The view shows and edits it as the catalog's `Document`.
//
//   h1 block         the report title
//   h2 block         one per section heading
//   normal block     the section text; each cited clause carries a `citation` annotation
//                    { doc, page, quote }; an unfilled section is one italic "Not filled: …" line

import { portableTextToMarkdown } from "@portabletext/markdown";
import type { Cite, Doc } from "./world";

export interface PtSpan {
  _type: "span";
  _key: string;
  text: string;
  marks: string[];
}

export interface PtCitation {
  _type: "citation";
  _key: string;
  doc: string;
  page: number;
  quote: string;
}

export interface PtBlock {
  _type: "block";
  _key: string;
  style: string;
  children: PtSpan[];
  markDefs: PtCitation[];
}

/** One report section as assembled from its part. */
export interface ReportSection {
  id: string;
  heading: string;
  text: string;
  cites: Array<Cite | null | undefined>;
  gaps: string[];
}

/** The editor schema, as plain data (report-editor.jsx wraps it with defineSchema). */
export const REPORT_SCHEMA = {
  decorators: [{ name: "strong" }, { name: "em" }],
  styles: [{ name: "normal" }, { name: "h1" }, { name: "h2" }],
  annotations: [
    {
      name: "citation",
      fields: [
        { name: "doc", type: "string" },
        { name: "page", type: "number" },
        { name: "quote", type: "string" },
      ],
    },
  ],
  lists: [],
  inlineObjects: [],
  blockObjects: [],
};

const span = (_key: string, text: string, marks: string[] = []): PtSpan => ({
  _type: "span",
  _key,
  text,
  marks,
});
const block = (
  _key: string,
  style: string,
  children: PtSpan[],
  markDefs: PtCitation[] = [],
): PtBlock => ({ _type: "block", _key, style, children, markDefs });

/**
 * "A targets 600m units [1] with a 2027 release [2]." → spans where the clause before each [n] is
 * annotated with facts[n-1].cite; the markers themselves are dropped (the editor numbers them).
 */
export function citedBlock(
  id: string,
  text: string,
  cites: Array<Cite | null | undefined>,
): PtBlock {
  const children: PtSpan[] = [];
  const markDefs: PtCitation[] = [];
  const parts = text.split(/\s*\[(\d+)\]/); // text, n, text, n, …, text
  for (let i = 0; i < parts.length; i += 2) {
    const n = parts[i + 1];
    const cite = n && cites[Number(n) - 1];
    // The pattern matches any string, so the match is never null.
    const [, lead, clause] = parts[i].match(/^([.,;:!?]?\s*)([\s\S]*)$/) as RegExpMatchArray;
    if (!cite) {
      if (parts[i]) children.push(span(`${id}-s${i}`, parts[i]));
      continue;
    }
    if (lead) children.push(span(`${id}-l${i}`, lead));
    const key = `${id}-c${n}`;
    markDefs.push({ _type: "citation", _key: key, doc: cite[0], page: cite[1], quote: cite[2] });
    children.push(span(`${id}-s${i}`, clause, [key]));
  }
  return block(id, "normal", children.length ? children : [span(`${id}-s`, "")], markDefs);
}

/** @param sections [{ id, heading, text, cites: [[doc, page, quote] | undefined], gaps }] */
export function reportToPortableText(title: string, sections: ReportSection[]): PtBlock[] {
  const blocks = [block("title", "h1", [span("title-s", title)])];
  for (const x of sections) {
    blocks.push(block(`h-${x.id}`, "h2", [span(`h-${x.id}-s`, x.heading)]));
    blocks.push(
      x.text
        ? citedBlock(`p-${x.id}`, x.text, x.cites)
        : block(`p-${x.id}`, "normal", [
            span(`p-${x.id}-s`, `Not filled: ${x.gaps.join(", ")}`, ["em"]),
          ]),
    );
  }
  return blocks;
}

/** Words of the document's text. */
export const wordCount = (blocks: Array<{ children?: Array<{ text?: string }> }>) =>
  blocks
    .flatMap((b) => b.children ?? [])
    .map((c) => c.text ?? "")
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;

/** Markdown with one footnote per citation, numbered in reading order. */
export function reportMarkdown(blocks: PtBlock[], docset: Doc[]) {
  const notes: PtCitation[] = [];
  const body = portableTextToMarkdown(blocks, {
    marks: {
      citation: ({ children, value }) => {
        notes.push(value);
        return `${children}[^${notes.length}]`;
      },
    },
  });
  const title = (id: string) => docset.find((d) => d.id === id)?.title ?? id;
  return [
    body,
    ...notes.map((c, i) => `[^${i + 1}]: ${title(c.doc)}, p. ${c.page + 1}: "${c.quote}"`),
  ].join("\n\n");
}
