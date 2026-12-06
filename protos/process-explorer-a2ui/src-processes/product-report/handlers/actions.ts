// PROTOTYPE product-report actions: the operations of each state. They talk only to the services port
// and the world, and return what they observed. They decide no event: triggers.js does.
//
// Actions run on leaf states only. A state that is a leaf at L0 (a whole stage) composes the same
// operations its L1 children run one by one, so every level produces the same world data.

import type { Scope } from "@/core/engine/types";
import { reportMarkdown, reportToPortableText, wordCount } from "../portable-text";
import type { Services } from "../services/fake-services";
import {
  type Doc,
  type Example,
  type Fact,
  type Finding,
  type Mismatch,
  newPart,
  type Part,
  type TemplateSection,
  type World,
} from "../world";

/** The engine's scope, with this package's world and (in a sub-process) the worker's item. */
type S<Item = unknown> = Omit<Scope, "world" | "item"> & { world: World; item: Item };

export const MAX_ATTEMPTS = 3;
export const MAX_REFINE_PASSES = 2;

// ── Checks the process makes in code (no model): these are the conditions of the events ─────────

/** Facts whose quote is not on the cited page. */
export function verifyCitations(facts: Fact[], docset: Doc[]) {
  const mismatches: Mismatch[] = [];
  for (const fact of facts) {
    if (!fact.cite) continue;
    const [doc, page, quote] = fact.cite;
    const pageText = docset.find((d) => d.id === doc)?.pages?.[page] ?? "";
    fact.verified = pageText.includes(quote);
    if (!fact.verified)
      mismatches.push({ field: fact.field, quote, doc, page: page + 1, pageText });
  }
  return mismatches;
}

/** Template fields no fact fills. */
export const gapsOf = (part: Part, facts: Fact[]) =>
  part.fields.filter((f) => !facts.some((x) => x.field === f));

/** Split prose into sentences; an initial ("A. Marlow") does not end one. */
export const sentences = (text: string) => text.split(/(?<=[.!?])(?<!\b[A-Z]\.)\s+(?=[A-Z])/);

/** Sentences of a retrieved part that carry no [n] citation. */
export const unsupportedSentences = (text: string) =>
  sentences(text)
    .map((s) => s.trim())
    .filter((s) => s && !/\[\d+\]/.test(s));

/** Template sections missing a heading, a kind or guidance. */
export const templateIssues = (sections: TemplateSection[]) =>
  sections
    .map((s) => ({
      section: s.id,
      missing: (["heading", "kind", "guidance"] as const).filter((k) => !s[k]),
    }))
    .filter((i) => i.missing.length);

// ── Operations ────────────────────────────────────────────────────────────────────────────────

const pct = (x: number) => `${Math.round(x * 100)}%`;

/** The actions map: state key → async (scope) => observations. */
export function createActions(sv: Services) {
  const ops = {
    async listExamples(s: S) {
      const list = await s.await(sv.listExamples());
      s.world.examples = list.map((e) => ({ ...e, status: "listed", text: "", sections: [] }));
      s.changed();
      return list.length;
    },
    async readExample(s: S, ex: Example) {
      ex.status = "reading";
      s.world.focus = { example: ex.id };
      s.changed();
      const doc = await s.await(sv.readExample(ex.id));
      ex.text = doc.text;
      ex.status = "read";
      s.changed();
    },
    splitSections(s: S, ex: Example) {
      ex.sections = ex.text
        .split(/^## /m)
        .filter(Boolean)
        .map((chunk) => {
          const [heading, ...rest] = chunk.split("\n");
          return { heading: heading.trim(), text: rest.join("\n").trim() };
        });
      ex.status = "split";
      s.changed();
    },
    async classifySections(s: S, ex: Example) {
      for (const section of ex.sections)
        Object.assign(section, await s.await(sv.classifySection(section)));
      ex.status = "analysed";
      s.changed();
    },
    async analyseExample(s: S, ex: Example) {
      await ops.readExample(s, ex);
      ops.splitSections(s, ex);
      await ops.classifySections(s, ex);
    },
    compareStructures(s: S) {
      const w = s.world;
      const byId = new Map<
        string,
        { id: string; variants: Set<string>; freq: number; positions: number[] }
      >();
      for (const ex of w.examples)
        ex.sections.forEach((sec, i) => {
          const id = sec.sectionId ?? sec.heading;
          const e = byId.get(id) ?? { id, variants: new Set(), freq: 0, positions: [] };
          e.variants.add(sec.heading);
          e.freq++;
          e.positions.push(i);
          byId.set(id, e);
        });
      w.structure = [...byId.values()]
        .map((e) => ({
          id: e.id,
          heading: [...e.variants][0],
          variants: [...e.variants],
          freq: e.freq,
          of: w.examples.length,
          position: e.positions.reduce((a, b) => a + b, 0) / e.positions.length,
        }))
        .sort((a, b) => a.position - b.position);
      s.changed();
      return w.structure.filter((x) => x.freq / x.of > 0.5).length;
    },
    async draftTemplate(s: S) {
      const t = s.world.template;
      t.version++;
      t.approved = false;
      t.dropped ??= [];
      const dropped = t.dropped;
      const sections = await s.await(
        sv.draftTemplate({ structure: s.world.structure, version: t.version, notes: t.notes }),
      );
      t.sections = sections.filter((x) => !dropped.includes(x.id));
      t.issues = templateIssues(t.sections);
      s.changed();
    },
    checkTemplate(s: S) {
      const t = s.world.template;
      t.issues = templateIssues(t.sections);
      s.changed();
      return t.issues;
    },
    async readDocset(s: S) {
      const w = s.world;
      const list = await s.await(sv.listDocset());
      w.docset = list.map((d) => ({ ...d, indexed: false, pages: [] }));
      s.changed();
      for (const d of w.docset) {
        Object.assign(d, await s.await(sv.readDocument(d.id)), { indexed: true });
        w.focus = { doc: d.id, page: 0 };
        s.changed();
      }
    },
    async identifyProduct(s: S) {
      const w = s.world;
      const votes: Record<string, number> = {};
      for (const d of w.docset) votes[d.product as string] = (votes[d.product as string] ?? 0) + 1;
      const [name, count] = Object.entries(votes).sort((a, b) => b[1] - a[1])[0];
      w.product = { name, votes, share: count / w.docset.length, assumed: true };
      const defaults = await s.await(sv.requirementDefaults());
      for (const r of w.requirements) r.suggested = r.id === "product" ? name : defaults[r.id];
      s.changed();
      return w.product;
    },
    assumeRequirements(s: S) {
      for (const r of s.world.requirements)
        if (!r.answer) Object.assign(r, { answer: r.suggested, assumed: true });
      s.changed();
    },
    async mapSources(s: S) {
      const w = s.world;
      const keepA11y = w.requirements.find((r) => r.id === "a11y")?.answer !== "No";
      const sections = w.template.sections.filter((x) => keepA11y || x.id !== "a11y");
      w.toc = [];
      for (const section of sections) {
        const sources =
          section.phase === "analysis" ? [] : await s.await(sv.rankSources(section, w.docset));
        w.toc.push(newPart(section, sources));
        s.changed();
      }
      return w.toc;
    },
    planParts(s: S) {
      const todo = s.world.toc.filter((p) => p.status === "planned" || p.revise);
      for (const p of todo) p.status = "planned";
      s.changed();
      return todo;
    },
    async searchPassages(s: S, part: Part) {
      const w = s.world;
      part.status = "searching";
      part.lookedIn = [...new Set([...part.sources, ...part.hints])];
      s.changed();
      if (part.phase === "analysis") {
        // An analysis part reads the parts already written, not the docset.
        part.passages = w.toc
          .filter((p) => p !== part && p.text)
          .map((p) => ({ part: p.id, text: p.text }));
      } else {
        const hits = await s.await(sv.searchPassages(part));
        part.passages = hits.map((h) => ({
          ...h,
          text: w.docset.find((d) => d.id === h.doc)?.pages[h.page] ?? "",
        }));
      }
      s.changed();
      return part.passages;
    },
    async readPassages(s: S, part: Part) {
      part.status = "reading";
      for (const p of part.passages) {
        if (!p.doc) continue;
        s.world.focus = { doc: p.doc, page: p.page };
        s.changed();
        await s.await(sv.readDocument(p.doc));
      }
    },
    async extractFacts(s: S, part: Part) {
      part.status = "extracting";
      part.attempts++;
      s.changed();
      part.facts = await s.await(sv.extractFacts(part, part.attempts));
      part.gaps = gapsOf(part, part.facts);
      part.draft = part.facts.map((f) => `${f.field}: ${f.value}`).join("\n");
      s.changed();
      return part.facts;
    },
    checkCitations(s: S, part: Part) {
      part.status = "checking";
      part.mismatches = verifyCitations(part.facts, s.world.docset);
      const first = part.mismatches[0];
      if (first) s.world.focus = { doc: first.doc, page: first.page - 1, quote: first.quote };
      s.changed();
      return part.mismatches;
    },
    async reformulate(s: S, part: Part) {
      part.status = "writing";
      s.changed();
      part.text = await s.await(sv.reformulate(part, part.facts));
      part.revise = undefined;
      part.status = "filled";
      s.changed();
    },
    recordGap(s: S, part: Part) {
      part.gaps = [...part.fields];
      part.facts = [];
      part.text = "";
      part.status = "gap";
      part.revise = undefined;
      s.changed();
    },
    /** A whole part, as the L0/L1 levels run it inside one state. */
    async extractPart(s: S, part: Part): Promise<void> {
      part.attempts = 0;
      if (!(await ops.searchPassages(s, part)).length) return ops.recordGap(s, part);
      await ops.readPassages(s, part);
      do await ops.extractFacts(s, part);
      while (ops.checkCitations(s, part).length && part.attempts < MAX_ATTEMPTS);
      await ops.reformulate(s, part);
    },
    assemble(s: S) {
      const w = s.world;
      const product =
        w.requirements.find((r) => r.id === "product")?.answer ?? w.product?.name ?? "Product";
      const sections = w.toc.map((p) => ({
        id: p.id,
        heading: p.heading,
        text: p.text,
        cites: p.facts.map((f) => f.cite),
        gaps: p.gaps,
      }));
      const blocks = reportToPortableText(`${product} — product report`, sections);
      w.report = {
        version: (w.report?.version ?? 0) + 1,
        product,
        parts: sections.length,
        blocks,
        words: wordCount(blocks),
        edits: 0,
      };
      s.changed();
      return w.report;
    },
    auditCoverage(s: S, part: Part) {
      const findings: Finding[] = part.gaps.map((g) => ({
        id: `${part.id}:gap:${g}`,
        part: part.id,
        kind: "coverage",
        text: `Missing: ${g}`,
      }));
      ops.setFindings(s, part, "coverage", findings);
      return findings;
    },
    async auditFaithfulness(s: S, part: Part) {
      const unsupported = part.phase === "analysis" ? [] : unsupportedSentences(part.text);
      const judged = await s.await(sv.judgeSection(part));
      const findings: Finding[] = [
        ...unsupported.map((text, i) => ({
          id: `${part.id}:unsupported:${i}`,
          part: part.id,
          kind: "unsupported",
          text: `No citation: "${text}"`,
        })),
        ...judged.map((f, i) => ({ id: `${part.id}:${f.kind}:${i}`, part: part.id, ...f })),
      ];
      ops.setFindings(s, part, "faithfulness", findings);
      return findings;
    },
    setFindings(s: S, part: Part, check: string, findings: Finding[]) {
      const kinds = check === "coverage" ? ["coverage"] : ["unsupported", "review"];
      s.world.findings = [
        ...s.world.findings.filter((f) => f.part !== part.id || !kinds.includes(f.kind)),
        ...findings,
      ];
      s.changed();
    },
    async auditAll(s: S) {
      s.world.findings = [];
      for (const part of s.world.toc) {
        ops.auditCoverage(s, part);
        await ops.auditFaithfulness(s, part);
      }
      return s.world.findings;
    },
    async refine(s: S) {
      const w = s.world;
      w.refinePasses++;
      const parts = [
        ...new Set(w.findings.filter((f) => f.kind === "unsupported").map((f) => f.part)),
      ].map((id) => w.toc.find((p) => p.id === id) as Part);
      for (const part of parts) {
        part.revise = "Remove sentences without a citation.";
        await ops.reformulate(s, part);
      }
      return parts;
    },
    async deliver(s: S) {
      const w = s.world;
      // Deliver runs after Assemble, so the report exists.
      const report = w.report!;
      const markdown = reportMarkdown(report.blocks, w.docset);
      const file = `${report.product.replace(/\W+/g, "-")}-report.md`;
      const result = await s.await(sv.writeReport(file, markdown));
      w.delivered = { ...result, markdown };
      s.changed();
      return w.delivered;
    },
  };

  const plannedParts = (w: World) => w.toc.filter((p) => p.status === "planned");
  const sum = <T>(list: T[], f: (x: T) => number) => list.reduce((n, x) => n + f(x), 0);

  /** state key → async (scope) => observations. Chips on the chart come from `s.output`. */
  return {
    // ── L0 stages (leaves at L0 only) ──
    async ExamplesAnalysis(s: S) {
      const examples = await ops.listExamples(s);
      if (!examples) return { examples };
      for (const ex of s.world.examples) await ops.analyseExample(s, ex);
      const shared = ops.compareStructures(s);
      s.output([`${examples} examples`, `${shared} shared sections`]);
      return { examples, read: examples, shared };
    },
    async TemplateGeneration(s: S) {
      do await ops.draftTemplate(s);
      while (ops.checkTemplate(s).length);
      const t = s.world.template;
      s.output([`v${t.version}`, `${t.sections.length} sections`]);
      return { sections: t.sections.length, issues: 0, drafts: t.version };
    },
    async DataAnalysis(s: S) {
      await ops.readDocset(s);
      const product = await ops.identifyProduct(s);
      ops.assumeRequirements(s);
      const toc = await ops.mapSources(s);
      s.output([`${s.world.docset.length} docs`, `${toc.length} parts`, "all assumed"]);
      return {
        product: product.name,
        share: product.share,
        parts: toc.length,
        assumed: s.world.requirements.length,
      };
    },
    async DataExtraction(s: S) {
      const todo = ops.planParts(s);
      for (const part of todo) await ops.extractPart(s, part);
      const gaps = s.world.toc.filter((p) => p.gaps.length).map((p) => p.id);
      s.output([`${todo.length} parts`, `${gaps.length} with gaps`]);
      return { written: todo.length, gaps };
    },
    async ReportGeneration(s: S) {
      ops.assemble(s);
      const findings = await ops.auditAll(s);
      const d = await ops.deliver(s);
      s.output([d.file, `${findings.length} findings unresolved`]);
      return { file: d.file, bytes: d.bytes, findings: findings.length };
    },

    // ── ExamplesAnalysis steps ──
    async ListExamples(s: S) {
      const examples = await ops.listExamples(s);
      s.output([`${examples} examples`]);
      return { examples };
    },
    async ReadExamples(s: S) {
      for (const ex of s.world.examples) await ops.analyseExample(s, ex);
      const n = s.world.examples.length;
      s.output([`${n} read`, `${sum(s.world.examples, (e) => e.sections.length)} sections`]);
      return { read: n, of: n };
    },
    async AnalyseExamples(s: S) {
      const runs = await s.await(
        s.spawn(s.config.process as string, s.world.examples, (ex) => ex.title.split(" — ")[0]),
      );
      const ended = runs.filter((r) => r.status === "done").length;
      s.output([`${runs.length} workers`, `${ended} ended`]);
      return { workers: runs.length, ended };
    },
    async CompareStructures(s: S) {
      const shared = ops.compareStructures(s);
      s.output([`${s.world.structure.length} headings`, `${shared} shared`]);
      return { distinct: s.world.structure.length, shared };
    },

    // ── ExampleAnalysis sub-process (item = example) ──
    async ReadExample(s: S<Example>) {
      await ops.readExample(s, s.item);
      s.output([`${s.item.text.length} chars`]);
      return { characters: s.item.text.length };
    },
    async SplitSections(s: S<Example>) {
      ops.splitSections(s, s.item);
      s.output([`${s.item.sections.length} sections`]);
      return { headings: s.item.sections.map((x) => x.heading) };
    },
    async ClassifySections(s: S<Example>) {
      await ops.classifySections(s, s.item);
      const kinds: Record<string, number> = {};
      for (const x of s.item.sections) kinds[x.kind as string] = (kinds[x.kind as string] ?? 0) + 1;
      s.output(Object.entries(kinds).map(([k, n]) => `${n} ${k}`));
      return { kinds, unclassified: s.item.sections.filter((x) => !x.kind).length };
    },

    // ── TemplateGeneration steps ──
    async DraftTemplate(s: S) {
      await ops.draftTemplate(s);
      const t = s.world.template;
      s.output([`v${t.version}`, `${t.sections.length} sections`]);
      return { version: t.version, sections: t.sections.length, notes: t.notes.length };
    },
    async CheckTemplate(s: S) {
      const issues = ops.checkTemplate(s);
      s.output(issues.length ? [`${issues.length} issues`] : ["valid"]);
      return { sections: s.world.template.sections.length, issues };
    },

    // ── DataAnalysis steps ──
    async ReadDocset(s: S) {
      await ops.readDocset(s);
      const w = s.world;
      const pages = sum(w.docset, (d) => d.pages.length);
      s.output([`${w.docset.length} docs`, `${pages} pages`]);
      return {
        documents: w.docset.length,
        pages,
        empty: w.docset.filter((d) => !d.pages.length).length,
      };
    },
    async IdentifyProduct(s: S) {
      const product = await ops.identifyProduct(s);
      // Without a Requirements stop after this state (L1), the run assumes every requirement.
      if (!s.config.events?.productAmbiguous) ops.assumeRequirements(s);
      s.output([product.name.split(" ").slice(-2).join(" "), pct(product.share)]);
      return { name: product.name, votes: product.votes, share: product.share };
    },
    async MapSources(s: S) {
      const toc = await ops.mapSources(s);
      s.output([`${toc.length} parts`, `${sum(toc, (p) => p.sources.length)} sources`]);
      return {
        parts: toc.length,
        withoutSources: toc.filter((p) => p.phase !== "analysis" && !p.sources.length).length,
        analysis: toc.filter((p) => p.phase === "analysis").length,
      };
    },

    // ── DataExtraction steps ──
    async PlanParts(s: S) {
      const todo = ops.planParts(s);
      s.output([`${todo.length} parts`]);
      return { parts: todo.map((p) => p.id) };
    },
    async ExtractParts(s: S) {
      const w = s.world;
      if (s.config.process) {
        // Retrieval parts first, all in parallel; analysis parts read them, so they go second.
        const todo = plannedParts(w);
        const runs = [];
        for (const phase of ["retrieval", "analysis"]) {
          const wave = todo.filter((p) => p.phase === phase);
          if (wave.length)
            runs.push(
              ...(await s.await(s.spawn(s.config.process as string, wave, (p) => p.heading))),
            );
        }
        const gaps = w.toc
          .filter((p) => p.gaps.length)
          .map((p) => `${p.id} (${p.gaps.join(", ")})`);
        s.output([`${runs.length} workers`, `${gaps.length} with gaps`]);
        return {
          workers: runs.length,
          ended: runs.filter((r) => r.status === "done").length,
          gaps,
        };
      }
      const part = plannedParts(w)[0];
      if (part) await ops.extractPart(s, part);
      const left = plannedParts(w).length;
      s.output([`${w.toc.length - left} of ${w.toc.length} done`]);
      return {
        written: part?.id,
        attempts: part?.attempts,
        left,
        gaps: w.toc.filter((p) => p.gaps.length).map((p) => p.id),
      };
    },

    // ── PartExtraction sub-process (item = part) ──
    async SearchPassages(s: S<Part>) {
      const part = s.item;
      part.attempts = 0;
      const hits = await ops.searchPassages(s, part);
      s.output([`${hits.length} passages`]);
      return {
        passages: hits.length,
        lookedIn: part.phase === "analysis" ? ["written parts"] : part.lookedIn,
        hints: part.hints,
      };
    },
    async ReadPassages(s: S<Part>) {
      await ops.readPassages(s, s.item);
      s.output([`${s.item.passages.length} read`]);
      return { pages: s.item.passages.length };
    },
    async ExtractFacts(s: S<Part>) {
      const part = s.item;
      await ops.extractFacts(s, part);
      s.output([
        `${part.facts.length} facts`,
        ...(part.gaps.length ? [`${part.gaps.length} unfilled`] : []),
      ]);
      return {
        filled: part.fields.length - part.gaps.length,
        of: part.fields.length,
        unfilled: part.gaps,
        attempt: part.attempts,
      };
    },
    async CheckCitations(s: S<Part>) {
      const part = s.item;
      const mismatches = ops.checkCitations(s, part);
      s.output(
        mismatches.length ? [`${mismatches.length} mismatch`] : [`${part.facts.length} verified`],
      );
      return {
        mismatches,
        attempts: part.attempts,
        maxAttempts: MAX_ATTEMPTS,
        quotes: part.facts.filter((f) => f.cite).length,
        verified: part.facts.filter((f) => f.verified).length,
      };
    },
    async Reformulate(s: S<Part>) {
      const part = s.item;
      await ops.reformulate(s, part);
      const words = part.text.split(/\s+/).length;
      s.output([`${words} words`, `${part.facts.length} citations`]);
      return { words, limit: part.length, citations: part.facts.filter((f) => f.cite).length };
    },
    async RecordGap(s: S<Part>) {
      ops.recordGap(s, s.item);
      s.output([`${s.item.gaps.length} gaps`]);
      return { unfilled: s.item.gaps, lookedIn: s.item.lookedIn };
    },

    // ── ReportGeneration steps ──
    async Assemble(s: S) {
      const r = ops.assemble(s);
      s.output([`v${r.version}`, `${r.words} words`]);
      return { parts: r.parts, words: r.words, version: r.version };
    },
    async AuditReport(s: S) {
      const w = s.world;
      if (s.config.process) {
        w.findings = [];
        const runs = await s.await(s.spawn(s.config.process as string, w.toc, (p) => p.heading));
        s.output([`${runs.length} workers`, `${w.findings.length} findings`]);
        return { workers: runs.length, findings: w.findings.length };
      }
      const findings = await ops.auditAll(s);
      s.output([`${findings.length} findings`, `pass ${w.refinePasses}`]);
      return { findings: findings.length, passes: w.refinePasses, maxPasses: MAX_REFINE_PASSES };
    },
    async Refine(s: S) {
      const parts = await ops.refine(s);
      s.output([`pass ${s.world.refinePasses}`, `${parts.length} rewritten`]);
      return { rewritten: parts.map((p) => p.id), passes: s.world.refinePasses };
    },
    async Deliver(s: S) {
      const d = await ops.deliver(s);
      s.output([d.file]);
      return { file: d.file, bytes: d.bytes };
    },

    // ── SectionAudit sub-process (item = part) ──
    async CheckCoverage(s: S<Part>) {
      const f = ops.auditCoverage(s, s.item);
      s.output([f.length ? `${f.length} missing` : "complete"]);
      return { fields: s.item.fields.length, missing: f.map((x) => x.text.slice(9)) };
    },
    async CheckFaithfulness(s: S<Part>) {
      const f = await ops.auditFaithfulness(s, s.item);
      s.output([f.length ? `${f.length} findings` : "faithful"]);
      return {
        sentences: sentences(s.item.text).filter(Boolean).length,
        findings: f.map((x) => x.kind),
      };
    },
  };
}
