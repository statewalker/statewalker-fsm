// PROTOTYPE product-report intents: what a person can do at a user stop. Pure functions on the world.
// Each returns nothing (an edit), `{ facts }` (a decision: triggers.js maps it to an event), or
// `{ error }` (the decision is not possible yet). The UI widgets and the autopilot call the same
// functions, so a headless test exercises exactly what the buttons do.

import { type PtBlock, wordCount } from "../portable-text";
import type { World } from "../world";
import { templateIssues } from "./actions";

const ok = (facts: Record<string, unknown>) => ({ facts });
// An intent names an existing section or part (the UI offers only those), so the lookups are not undefined.
const section = (w: World, id: string) => w.template.sections.find((s) => s.id === id)!;
const part = (w: World, id: string) => w.toc.find((p) => p.id === id)!;
const match = <T extends { id: string; heading?: string }>(
  list: T[],
  text: string,
  name = (x: T) => x.heading as string,
) =>
  list.find(
    (x) =>
      x.id === text.trim().toLowerCase() ||
      name(x).toLowerCase().includes(text.trim().toLowerCase()),
  );

export const intents = {
  // ── ReviewTemplate ──
  renameSection(w: World, id: string, heading: string) {
    section(w, id).heading = heading;
    w.template.issues = templateIssues(w.template.sections);
  },
  setGuidance(w: World, id: string, guidance: string) {
    section(w, id).guidance = guidance;
    w.template.issues = templateIssues(w.template.sections);
  },
  dropSection(w: World, id: string) {
    w.template.sections = w.template.sections.filter((s) => s.id !== id);
    w.template.dropped ??= [];
    w.template.dropped.push(id);
    w.template.issues = templateIssues(w.template.sections);
  },
  approveTemplate(w: World) {
    w.template.approved = true;
    return ok({
      sections: w.template.sections.length,
      "open issues": w.template.issues.length,
      dropped: (w.template.dropped ?? []).join(", ") || "none",
    });
  },
  requestRedraft(w: World, note?: string) {
    if (note) w.template.notes.push(note);
    return ok({ notes: w.template.notes.join("; ") || "none" });
  },

  // ── Requirements ──
  answer(w: World, id: string, value: string) {
    Object.assign(w.requirements.find((r) => r.id === id)!, { answer: value, assumed: false });
  },
  acceptSuggestion(w: World, id: string) {
    const r = w.requirements.find((x) => x.id === id)!;
    Object.assign(r, { answer: r.suggested, assumed: true });
  },
  acceptAllSuggestions(w: World) {
    for (const r of w.requirements)
      if (!r.answer) Object.assign(r, { answer: r.suggested, assumed: true });
  },
  settleRequirements(w: World) {
    const open = w.requirements.filter((r) => !r.answer);
    if (open.length) return { error: `Still open: ${open.map((r) => r.id).join(", ")}` };
    return ok({
      answered: w.requirements.filter((r) => !r.assumed).length,
      "defaults accepted": w.requirements.filter((r) => r.assumed).length,
      product: w.requirements.find((r) => r.id === "product")?.answer,
    });
  },

  // ── ConfirmToc ──
  toggleSource(w: World, partId: string, docId: string) {
    const p = part(w, partId);
    p.sources = p.sources.includes(docId)
      ? p.sources.filter((d) => d !== docId)
      : [...p.sources, docId];
  },
  dropPart(w: World, partId: string) {
    w.toc = w.toc.filter((p) => p.id !== partId);
  },
  confirmToc(w: World) {
    return ok({ parts: w.toc.length, sources: w.toc.reduce((n, p) => n + p.sources.length, 0) });
  },

  // ── ReviewGaps ──
  hint(w: World, partId: string, docId?: string) {
    part(w, partId).hints = docId ? [docId] : [];
  },
  retryGaps(w: World) {
    const hinted = w.toc.filter((p) => p.gaps.length && p.hints.length);
    if (!hinted.length) return { error: "Point at least one gap at a document first." };
    for (const p of hinted) p.status = "planned";
    return ok(Object.fromEntries(hinted.map((p) => [p.id, `look in ${p.hints.join(", ")}`])));
  },
  acceptGaps(w: World) {
    return ok({
      "accepted gaps":
        w.toc
          .filter((p) => p.gaps.length)
          .map((p) => `${p.id} (${p.gaps.join(", ")})`)
          .join("; ") || "none",
    });
  },

  // ── ReviewReport ──
  markRevise(w: World, partId: string, note?: string) {
    part(w, partId).revise = note || undefined;
  },
  approveReport(w: World) {
    return ok({ "open findings": w.findings.length, version: w.report?.version });
  },
  requestRevision(w: World) {
    const parts = w.toc.filter((p) => p.revise);
    if (!parts.length) return { error: "Mark at least one section for revision first." };
    for (const p of parts) p.status = "planned";
    return ok(Object.fromEntries(parts.map((p) => [p.id, p.revise])));
  },

  /** Replace the report document with the user's edit (Portable Text blocks from the editor). */
  editReport(w: World, blocks: PtBlock[]) {
    if (!w.report) return { error: "No report to edit yet." };
    w.report.blocks = blocks;
    w.report.words = wordCount(blocks);
    w.report.edits++;
  },

  /** Show a page (and a quote on it) in the document viewer. */
  focus(w: World, doc: string, page: number | string = 0, quote = "") {
    w.focus = { doc, page: Number(page), quote };
  },

  /**
   * Chat steering: a few phrases map onto the intents above; anything else is kept as a note.
   * Returns { reply }.
   */
  steer(w: World, stateKey: string, text: string) {
    w.chat.push({ from: "user", stateKey, text });
    const say = (reply: string) => {
      w.chat.push({ from: "system", stateKey, text: reply });
      return { reply };
    };
    let m: RegExpMatchArray | null;
    m = text.match(/^drop (.+)$/i);
    if (m) {
      if (stateKey === "ReviewTemplate") {
        const s = match(w.template.sections, m[1]);
        if (!s) return say(`No section matches "${m[1]}".`);
        intents.dropSection(w, s.id);
        return say(`Dropped section "${s.heading}".`);
      }
      const p = match(w.toc, m[1]);
      if (!p) return say(`No part matches "${m[1]}".`);
      intents.dropPart(w, p.id);
      return say(`Dropped part "${p.heading}".`);
    }
    m = text.match(/^rename (.+?) to (.+)$/i);
    if (m) {
      const s = match(w.template.sections, m[1]);
      if (!s) return say(`No section matches "${m[1]}".`);
      intents.renameSection(w, s.id, m[2].trim());
      return say(`Renamed to "${m[2].trim()}".`);
    }
    m = text.match(/look (?:in|at) (.+?) for (.+)$/i);
    if (m) {
      const doc = match(w.docset, m[1], (d) => d.title);
      const p = match(w.toc, m[2]);
      if (!doc || !p) return say(`I need a document and a part I know ("${m[1]}", "${m[2]}").`);
      intents.hint(w, p.id, doc.id);
      return say(`"${p.heading}" will look in ${doc.title} on retry.`);
    }
    m = text.match(/^revise ([^:]+)(?::\s*(.+))?$/i);
    if (m) {
      const p = match(w.toc, m[1]);
      if (!p) return say(`No section matches "${m[1]}".`);
      intents.markRevise(w, p.id, m[2] ?? "Revise as discussed.");
      return say(`"${p.heading}" is marked for revision.`);
    }
    if (stateKey === "ReviewTemplate") w.template.notes.push(text);
    return say(stateKey === "ReviewTemplate" ? "Kept as a note for the next draft." : "Noted.");
  },
};
