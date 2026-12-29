// completeness.ts <model.json> [--json] [--lines]: the model's missing elements, each as a question to the owner
// (`ask`: the source leaves a route open) or a finding for the writer (`fix`: the model says something it cannot hold).
// Every item names the model field it concerns and the source words (`src`) it is about. Deterministic: the same
// model gives the same list, in model order, ranked by the number of steps each item affects.
import { readFileSync } from "node:fs";
import { gapsOf } from "./acceptance.ts";
import { withCallCells } from "./calls.ts";
import { evidenceOf, readersAfter } from "./chart.ts";
import {
  alikeItems,
  bare,
  cellOf,
  type Edge,
  ENGINE_EVENTS,
  edgesOf,
  endOf,
  entryStep,
  type Model,
  movesOf,
  type Process,
  paramOf,
  placeCancel,
  type Step,
  spreadStops,
  stepOf,
  writesOf,
} from "./model.ts";
import { withoutLimits } from "./weave.ts";

export type Item = {
  id: string;
  rule: string;
  kind: "ask" | "fix";
  field: string;
  src: string;
  text: string;
  affects: number;
};

const WAIT =
  /\b(next (working )?day|(working )?days? (before|after)|end of the (week|day|month)|(after|within|in) (a|one|two|three|four|five|\d+) (working )?(day|hour|week|minute)s?|wait (a|one|until))\b/i;
/** A check over a list's items or a count: the kind that can be wrong and still pass its example. */
const OVER_A_LIST = /\.(all|exists|exists_one|filter|map)\(|\bsize\(/;
/** The most steps a process may have outside every phase. */
const LOOSE_STEPS = 12;
/** An instruction to write files. */
const WRITES_FILES = /\b(write|create|save|add|append)\b[^.\n]{0,60}\bfiles?\b/i;
const VERDICT = /verdict|\b(decision|decided|choice|word)\b/i;
const ANYTIME = /\bat any (point|time|moment|stage)\b|\bany time before\b|\bat any point before\b/i;
const ROUTE_WORDS =
  /\b(goes to|go to|sent to|routes?|leads? to|on to|goes on|is asked|are asked)\b|→/i;
const TWO_FACTS = /\s(or)\s/i;
/** A fact and what follows from it: "The manager gave no request, which stopped the onboarding." */
const AND_ITS_EFFECT = /, (which|so)\s|\sand so\s/i;
const AFTER_WORDS =
  /\b(then|after|else|otherwise|as (it stands|is)|stop|give up|gives? up|escalat|goes? out|ends?|until)\b/i;

function srcOf(x: { src?: string } | undefined, fallback = ""): string {
  return (x?.src ?? fallback).slice(0, 160);
}

/** The cells written on every route into each step (intersection), from the process's start. */
export function definitelyWritten(p: Process): Map<string, Set<string>> {
  const all = new Set((p.cells ?? []).map((c) => c.name));
  const into = new Map<string, Set<string>>();
  const first = entryStep(p, p.start ?? p.steps[0].id)!;
  into.set(first, new Set());
  let changed = true;
  while (changed) {
    changed = false;
    for (const s of p.steps) {
      const inn = into.get(s.id);
      if (!inn) continue;
      for (const e of edgesOf(p, s)) {
        if (!e.to) continue;
        const t = entryStep(p, e.to);
        if (!t) continue;
        const out = new Set([
          ...inn,
          ...e.writes.filter((w) => all.has(w)),
          ...(e.loop ? [e.loop.id] : []),
        ]);
        const prev = into.get(t);
        const next = prev ? new Set([...prev].filter((x) => out.has(x))) : out;
        if (!prev || next.size !== prev.size) {
          into.set(t, next);
          changed = true;
        }
      }
    }
  }
  return into;
}

/** The cells written on some route into each step (union), from the process's start. */
export function maybeWritten(p: Process): Map<string, Set<string>> {
  const into = new Map<string, Set<string>>();
  const first = entryStep(p, p.start ?? p.steps[0].id)!;
  into.set(first, new Set());
  let changed = true;
  while (changed) {
    changed = false;
    for (const s of p.steps) {
      const inn = into.get(s.id);
      if (!inn) continue;
      for (const e of edgesOf(p, s)) {
        const t = e.to ? entryStep(p, e.to) : undefined;
        if (!t) continue;
        const prev = into.get(t) ?? new Set<string>();
        const n0 = prev.size;
        for (const w of [...inn, ...e.writes]) prev.add(w);
        if (!into.has(t) || prev.size !== n0) {
          into.set(t, prev);
          changed = true;
        }
      }
    }
  }
  return into;
}

/** Steps reachable from a step (following every edge that stays in the process). */
function reach(p: Process, from: string, skipRevise = true): Set<string> {
  const seen = new Set<string>();
  const todo = [from];
  while (todo.length) {
    const x = todo.pop()!;
    const s = stepOf(p, x);
    if (!s) continue;
    for (const e of edgesOf(p, s)) {
      if (skipRevise && e.how === "revise") continue;
      const t = e.to ? entryStep(p, e.to) : undefined;
      if (t && !seen.has(t)) {
        seen.add(t);
        todo.push(t);
      }
    }
  }
  return seen;
}

/** The edges into an end, with the cells written on that route. */
function endRoutes(
  p: Process,
  into: Map<string, Set<string>>,
): Map<string, { e: Edge; written: Set<string> }[]> {
  const out = new Map<string, { e: Edge; written: Set<string> }[]>();
  for (const s of p.steps) {
    const inn = into.get(s.id);
    if (!inn) continue;
    for (const e of edgesOf(p, s)) {
      if (e.to) continue;
      const end = e.end ?? e.event;
      if (!out.has(end)) out.set(end, []);
      out.get(end)!.push({
        e,
        written: new Set([
          ...inn,
          ...e.writes,
          ...(s.kind === "agent" && e.how === "outcome" ? [] : []),
        ]),
      });
    }
  }
  return out;
}

export function completeness(lowered: Model): Item[] {
  const m0 = withoutLimits(lowered);
  const m: Model = { ...m0, processes: spreadStops(withCallCells(m0)).processes.map(placeCancel) };
  const items: Item[] = [];
  const add = (
    rule: string,
    kind: Item["kind"],
    field: string,
    src: string,
    text: string,
    affects = 1,
  ) => items.push({ id: `${rule}:${field}`, rule, kind, field, src, text, affects });
  const roleOf = (id?: string) => m.roles.find((r) => r.id === id);
  const allSteps = m.processes.flatMap((p) => p.steps.map((s) => ({ p, s })));
  const sysSteps = new Map<string, string[]>();
  const spawnedBy = (name: string) =>
    allSteps.filter(({ s }) => s.kind === "spawn" && s.spawn?.process === name);

  // an answer refused for what was written elsewhere says so: the person filled in all they were asked for
  for (const { p, s } of allSteps)
    for (const x of s.answers ?? []) {
      if (typeof x.when !== "string" || x.message) continue;
      const known = [
        ...new Set([...x.when.matchAll(/\b(?:vars|params)\.(\w+)/g)].map((y) => y[1])),
      ];
      if (known.length)
        add(
          "answer-message",
          "fix",
          `${p.name}.steps[${s.id}].answers[${x.event}]`,
          srcOf(s),
          `${s.id} refuses ${x.event} by what ${known.join(", ")} hold${known.length === 1 ? "s" : ""}, and does not tell the person so: give the answer a \`message\` that says what is missing or wrong, and where`,
        );
    }
  // roles: every role acts; every outside system is reached and faked; agent tiers fit the work, not the role
  for (const r of m.roles) {
    // what a call to the fake leaves behind, that no later answer shows
    const answers = r.fake?.responses ?? [];
    // the fakes share what they were told
    const read = JSON.stringify(
      m.roles.flatMap((x) => x.fake?.responses ?? []).map((x) => [x.when, x.unless, x.stdout]),
    );
    const unread = answers.flatMap((x) => [
      ...(x.sets && !read.includes(x.sets) ? [x.sets] : []),
      ...(x.keep && !read.includes(`{{kept.${x.keep.split("{{")[0]}`) ? [x.keep] : []),
      ...(x.add && !read.includes(`{{list.${x.add.to.split("{{")[0]}`) ? [x.add.to] : []),
    ]);
    // a write that says which item it links, and a read-back that lists the same ones whatever was linked
    const fixed = answers.filter(
      (x) =>
        x.when &&
        /^\s*\[\s*\{/.test(x.stdout ?? "") &&
        !x.stdout?.includes("{{") &&
        answers.some(
          (w) =>
            w.sets === x.when &&
            !w.once &&
            !w.merges &&
            !/comment|merge|create/.test(w.match) &&
            !(x.stdout?.match(/\d+/g) ?? []).some((n) => w.match.includes(n)),
        ),
    );
    if (fixed.length)
      add(
        "fake-fixed",
        "fix",
        `roles.${r.id}.fake.responses`,
        srcOf(r),
        `the fake ${r.id} lists the same entries after ${[...new Set(fixed.map((x) => x.when))].join(", ")}, whatever the call linked: an agent that reads its change back finds it wrong. Let the write \`add\` what it names (a group of its match) to a list, and the read-back show \`[{{list.<name>}}]\``,
      );
    if (unread.length)
      add(
        "fake-unread",
        "fix",
        `roles.${r.id}.fake.responses`,
        srcOf(r),
        `the fake ${r.id} takes ${[...new Set(unread)].join(", ")} and no later answer shows it: an agent that reads its change back sees nothing done`,
      );
    // answers that contradict the fake repository beside them
    const gits = m.roles.flatMap((x) => [x.fake?.git ?? []].flat());
    if (gits.length) {
      const still = answers.filter(
        (x) =>
          !x.merges && !x.exit && /\bmerge\b/.test(x.match) && /\bmerged\b/i.test(x.stdout ?? ""),
      );
      const fixed = answers.filter((x) =>
        /"(headRefOid|headSha|head)\\?":\s*\\?"[0-9a-f]{7,40}\b/.test(x.stdout ?? ""),
      );
      if (still.length)
        add(
          "fake-merge",
          "fix",
          `roles.${r.id}.fake.responses`,
          srcOf(r),
          `the fake ${r.id} says merged (${still.map((x) => x.match).join(", ")}) and main of ${gits.join(", ")} never moves: give that answer \`"merges": "<folder>:<branch>"\``,
        );
      if (fixed.length)
        add(
          "fake-head",
          "fix",
          `roles.${r.id}.fake.responses`,
          srcOf(r),
          `the fake ${r.id} shows a head commit no repository has (${fixed.map((x) => x.match).join(", ")}): show \`{{head.<folder>:<branch>}}\`, and make a branch the source finds there already with \`commits\``,
        );
    }
    const steps = allSteps.filter(
      ({ s }) => s.role === r.id || [...(s.uses ?? []), ...(s.also ?? [])].includes(r.id),
    );
    // a person an end names has the work from there on: it is outside the process
    const takesOver =
      r.kind === "person" &&
      m.processes.some((p) =>
        p.ends.some((e) => `${e.description} ${e.src}`.toLowerCase().includes(r.id.toLowerCase())),
      );
    if (!steps.length && !r.starts && !takesOver)
      add(
        "role-unused",
        r.kind === "system" ? "fix" : "ask",
        `roles.${r.id}`,
        srcOf(r),
        r.kind === "system"
          ? `the outside system ${r.id} is reached by no step (\`uses\`): name the steps that reach it, or drop it`
          : `${r.id} has no step: what does ${r.id} do, and where?`,
      );
    if (r.kind === "system" && !r.fake && steps.length)
      add(
        "system-fake",
        "fix",
        `roles.${r.id}.fake`,
        srcOf(r),
        `the outside system ${r.id} has no fake: the tests cannot stand in for it`,
      );
    if (r.kind === "agent") {
      const own = allSteps.filter(({ s }) => s.kind === "agent" && s.role === r.id);
      const inherit = own.filter(({ s, p }) => !s.tier && !p.tier);
      if (inherit.length >= 4 && r.tier === "big")
        add(
          "tier-by-role",
          "fix",
          `roles.${r.id}.tier`,
          srcOf(r),
          `${inherit.length} of ${own.length} steps of ${r.id} run on ${r.tier}/${r.effort} only because the role does: give each step the tier of its own work (small/low for extraction and checks, normal/medium for writing and judging): ${inherit.map(({ s }) => s.id).join(", ")}`,
          inherit.length,
        );
    }
  }

  for (const p of m.processes) {
    const at = (x: string) => `${p.name}/${x}`;
    const into = definitelyWritten(p);
    const isChild = p !== m.processes[0];
    const results = (p.cells ?? []).filter((c) => c.result);
    const sendsTo = (s: Step, ev: string) => s.next[ev];

    // phases: a long process with no stage gives its agents no context of the stage they serve, and its reader none
    const staged = new Set((p.phases ?? []).flatMap((ph) => ph.steps));
    const loose = p.steps.filter((s) => !staged.has(s.id));
    if ((p.steps.length >= 8 && !(p.phases ?? []).length) || loose.length > LOOSE_STEPS) {
      // steps in a row, one leading to the next, that hold a cell in common no step far off uses
      const uses = (s: Step) =>
        new Set([...writesOf(p, s), ...(s.reads ?? []).map(bare).filter((r) => cellOf(p, r))]);
      const groups = (p.cells ?? [])
        .map((c) => ({ c: c.name, by: loose.filter((s) => uses(s).has(c.name)).map((s) => s.id) }))
        .filter((x) => x.by.length >= 2 && x.by.length <= 6)
        .sort((a, b) => b.by.length - a.by.length)
        .slice(0, 5)
        .map((x) => `${x.by.join(", ")} (${x.c})`);
      add(
        "no-phase",
        "fix",
        `${p.name}.phases`,
        srcOf(p as any),
        `${p.name} has ${loose.length} steps in no phase (${loose.map((s) => s.id).join(", ")}): give each stage of the source whose steps share cells its phase${groups.length ? `. Steps that share a cell: ${groups.join("; ")}` : ""}`,
      );
    }

    // ends: results that differ sent to one end, which hands on nothing that tells them apart
    for (const e of p.ends) {
      const names = new Map<string, string>();
      for (const s of p.steps)
        for (const x of [
          ...(s.answers ?? []).filter((a) => !a.declined),
          ...(s.outcomes ?? []),
          ...(s.branches ?? []),
        ])
          if (s.next[x.event] === e.event && x.event !== e.event)
            // the ways one call ends are one result
            names.set(s.kind === "call" ? s.id : x.event, s.id);
      const tells = (e.outputs ?? results.map((c) => c.name)).some(
        (c) => cellOf(p, c)?.schema?.enum?.length > 1,
      );
      if (names.size >= 3 && !tells && !isChild)
        add(
          "end-merges",
          "ask",
          `${p.name}.ends.${e.event}`,
          srcOf(e),
          `${names.size} different results all end ${p.name} as ${e.event} ("${e.description}"): ${[...names].map(([ev, s]) => `${ev} (${s})`).join(", ")}. Does whoever started it do something else after some of them, so that they need ends of their own?`,
          names.size,
        );
    }

    // cells: a read with no writer at all
    const writers = new Map<string, string[]>();
    for (const s of p.steps)
      for (const w of writesOf(p, s)) writers.set(w, [...(writers.get(w) ?? []), s.id]);
    for (const s of p.steps)
      for (const r of s.reads ?? []) {
        const n = bare(r);
        if (paramOf(p, n) || !cellOf(p, n)) continue;
        if (!writers.has(n))
          add(
            "read-unwritten",
            "ask",
            `${at(s.id)}.reads.${n}`,
            srcOf(s),
            `${s.id} reads ${n}, which no step of ${p.name} writes: who provides ${n}?`,
          );
      }

    // ends: every output written on every route into each end. Declared outputs (`ends[].outputs`) are checked
    // strictly; without them, a result cell the outcome or the end names, written on some routes into the end and
    // not on others, is a finding (a result never written into an end is taken as not given by it)
    const routes = endRoutes(p, into);
    const may = maybeWritten(p);
    const mentions = (c: string, e?: { description?: string }) =>
      new RegExp(`\\b${c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(
        `${p.outcome} ${e?.description ?? ""}`,
      );
    for (const [end, rs] of routes) {
      const e = endOf(p, end);
      if (!e) continue; // an engine end (failed, checkFailed, …): see agent-failure
      const declared = (e as any).outputs as string[] | undefined;
      const wanted = declared ?? results.map((c) => c.name).filter((c) => mentions(c, e));
      for (const c of wanted) {
        const missing = rs.filter((r) => !r.written.has(c));
        const some = rs.some((r) => r.written.has(c) || (may.get(r.e.step)?.has(c) ?? false));
        if (!missing.length || (!declared && !some)) continue;
        add(
          "end-output",
          "fix",
          `${p.name}.ends.${end}${declared ? ".outputs" : ""}.${c}`,
          srcOf(e),
          `${c} is not written on ${missing.length} of ${rs.length} routes into ${end} (${missing
            .slice(0, 3)
            .map((r) => `${r.e.step}:${r.e.event}`)
            .join(
              ", ",
            )}), though ${declared ? "the end declares it" : "the outcome names it"}: write it there, or say the end does not give it`,
          missing.length,
        );
      }
    }

    // the process outcome claims "else nothing ..." while an effect can be followed by a failure
    if (
      /\b(else|otherwise)\b[^.]*\bnothing\b|\bnothing (is|was) (changed|published|posted|sent)/i.test(
        p.outcome,
      )
    ) {
      const effects = p.steps.filter((s) => (s.uses ?? []).length && s.kind === "agent");
      const lost = effects.filter(
        (s) => s.next.failed === undefined || s.next.checkFailed === undefined,
      );
      if (lost.length)
        add(
          "outcome-false-on-failure",
          "fix",
          `${p.name}.outcome`,
          p.outcome.slice(0, 160),
          `the outcome says nothing changes on the other ends, but ${lost
            .slice(0, 5)
            .map((s) => s.id)
            .join(
              ", ",
            )}${lost.length > 5 ? ", …" : ""} act on an outside system and can still fail after acting: say what those ends leave behind`,
          lost.length,
        );
    }

    for (const g of gapsOf(m, p)) add(g.rule, "fix", g.field, g.src ?? "", g.text);

    // a process that writes something down before it ends short of its goal hands its work on to somebody
    const handsOver =
      p === m.processes[0] &&
      p.steps.some(
        (x) =>
          x.kind === "write" &&
          Object.values(x.next ?? {}).some((to) => endOf(p, to)?.success === false),
      );
    const failing: { s: Step; effect: boolean; lost: string[] }[] = [];
    const wordless: string[] = [];
    const staleOf: string[] = [];
    const mergedAt = new Map<string, string[]>();
    for (const s of p.steps) {
      const es = edgesOf(p, s);
      const field = at(s.id);
      const inn = into.get(s.id) ?? new Set();

      // outcomes stating a route, not a fact
      if (
        ROUTE_WORDS.test(s.outcome) ||
        p.steps.some((x) => x.id !== s.id && new RegExp(`\\b${x.id}\\b`).test(s.outcome))
      )
        add(
          "outcome-route",
          "fix",
          `${field}.outcome`,
          s.outcome.slice(0, 160),
          `${s.id}'s outcome states where the run goes, not a fact a rule can check in a cell`,
        );

      // a document anything at all would pass for
      if (s.kind === "agent")
        for (const w of s.writes ?? []) {
          const c = cellOf(p, w);
          if (c?.kind !== "file" || c.headings?.length) continue;
          if ((s.outcomes ?? []).some((o) => `${o.check ?? ""}${o.message ?? ""}`.includes(w)))
            continue;
          add(
            "file-unchecked",
            "fix",
            `${p.name}.cells.${w}.headings`,
            srcOf(s),
            `${s.id} writes ${w} with no headings and no check: any text passes. Give the cell a heading for each part the brief asks for, or check what it must say`,
          );
        }

      // a check nobody tried to break
      for (const o of s.outcomes ?? [])
        if (o === s.outcomes![0] && !o.counterExample && OVER_A_LIST.test(o.check ?? ""))
          add(
            "counter-example",
            "fix",
            `${field}.outcomes.${o.event}.counterExample`,
            srcOf(s),
            `${s.id}'s check on ${o.event} has no counterExample: give the likeliest mistake it must refuse (cell → value), which a generated path plays as the answer the run sends back`,
          );

      // a branch for a parameter left out, which its default fills
      for (const b of s.branches ?? [])
        for (const x of b.when.matchAll(
          /(?:(?:vars|params)\.(\w+)\s*==\s*""|size\((?:vars|params)\.(\w+)\)\s*==\s*0)/g,
        )) {
          const prm = (p.parameters ?? []).find((y) => y.name === (x[1] ?? x[2]));
          if (prm?.default?.length)
            add(
              "default-hides",
              "fix",
              `${field}.branches.${b.event}.when`,
              b.when.slice(0, 160),
              `${s.id} sends ${b.event} when ${prm.name} is empty, but its default is not: a run that leaves it out never goes there. Give an empty default (and the sample as \`example\`)`,
            );
        }

      // an outcome that holds whatever happens
      if (/\bknown\b.*\b(or|either)\b/i.test(s.outcome))
        add(
          "outcome-always",
          "fix",
          `${field}.outcome`,
          s.outcome.slice(0, 160),
          `${s.id}'s outcome holds whatever happens ("X or not X"): name the fact it settles, one that could be false`,
        );

      // a verdict the outcome names, kept in no cell on every answer
      const told = s.answers ?? [];
      const kept = told.map((a) => new Set(Object.keys(a.set ?? {})));
      if (
        s.kind === "form" &&
        VERDICT.test(s.outcome) &&
        new Set(told.filter((a) => !a.declined).map((a) => a.event)).size > 1 &&
        ![...(kept[0] ?? [])].some((c) => kept.every((k) => k.has(c)))
      )
        add(
          "verdict-unkept",
          "fix",
          `${field}.outcome`,
          s.outcome.slice(0, 160),
          `${s.id}'s outcome names what ${s.role} decided, but no cell holds it after every answer: \`set\` one (${s.id.charAt(0).toLowerCase()}${s.id.slice(1)}Verdict: "approved", "rejected", "declined") in each answer, the declined one too, and let the outcome name it`,
        );

      // one event, one fact
      const descs: { ev: string; d: string; how: string }[] = [
        ...(s.answers ?? []).map((a) => ({
          ev: a.event,
          d: a.description,
          how: a.declined ? "decline" : "answer",
        })),
        ...(s.outcomes ?? []).map((o) => ({ ev: o.event, d: o.description, how: "outcome" })),
        ...(s.branches ?? []).map((b) => ({ ev: b.event, d: b.description, how: "branch" })),
        ...(s.deadline
          ? [{ ev: s.deadline.event, d: s.deadline.description, how: "deadline" }]
          : []),
        ...(s.spawn
          ? [
              { ev: s.spawn.join.event, d: s.spawn.join.description, how: "join" },
              ...(s.spawn.missing
                ? [{ ev: s.spawn.missing.event, d: s.spawn.missing.description, how: "missing" }]
                : []),
            ]
          : []),
        ...(s.wait ? [{ ev: s.wait.event, d: s.wait.description, how: "wait" }] : []),
        ...(s.kind === "write"
          ? [{ ev: s.event ?? "written", d: s.eventDescription ?? "", how: "write" }]
          : []),
      ];
      for (const x of descs)
        if (TWO_FACTS.test(x.d))
          add(
            "two-facts",
            "fix",
            `${field}.${x.ev}.description`,
            x.d.slice(0, 160),
            `${s.id}'s event ${x.ev} joins two facts ("… or …"): two events, or the one fact they share`,
          );
      for (const x of descs)
        if (AND_ITS_EFFECT.test(x.d))
          add(
            "fact-and-effect",
            "fix",
            `${field}.${x.ev}.description`,
            x.d.slice(0, 160),
            `${s.id}'s event ${x.ev} says what happened and what follows from it: say the fact alone ("The manager gave no request."), where it leads is the step's \`next\``,
          );
      const byEv = new Map<string, Set<string>>();
      for (const x of descs) byEv.set(x.ev, new Set([...(byEv.get(x.ev) ?? []), x.how]));
      for (const [ev, hows] of byEv)
        if (
          hows.size > 1 &&
          [...hows].some((h) => ["deadline", "join", "missing", "outcome", "branch"].includes(h)) &&
          !(hows.size === 2 && hows.has("answer") && hows.has("decline"))
        )
          add(
            "merged-event",
            "fix",
            `${field}.${ev}`,
            srcOf(s),
            `${s.id} sends ${ev} for ${[...hows].join(" and ")}: different facts under one name; the paths and the map cannot tell them apart`,
          );
      // two facts reaching one end from one step under different events (a deadline and a decline both escalate)
      const toEnd = new Map<string, Set<string>>();
      for (const x of descs) {
        const t = s.next[x.ev];
        if (t && endOf(p, t)) toEnd.set(t, new Set([...(toEnd.get(t) ?? []), x.how]));
      }
      for (const [t, hows] of toEnd)
        if (hows.has("deadline") && hows.size > 1 && !byEv.has(t))
          mergedAt.set(t, [...(mergedAt.get(t) ?? []), s.id]);
      for (const e of es)
        if (
          e.to &&
          p.ends.some((x) => x.event === e.event) &&
          e.how !== "revise" &&
          !ENGINE_EVENTS.includes(e.event)
        )
          add(
            "event-is-end-name",
            "fix",
            `${field}.next.${e.event}`,
            srcOf(s),
            `${s.id} sends ${e.event}, the name of an end of ${p.name}, to ${e.to}: rename the event`,
          );

      // a decline that records the value another answer gives: a verdict nobody gave
      for (const d of (s.answers ?? []).filter((a) => a.declined))
        for (const [c, x] of Object.entries(d.set ?? {})) {
          if (!cellOf(p, c)?.schema?.enum) continue;
          const like = (s.answers ?? []).find((a) => {
            if (a.declined) return false;
            const theirs = a.set?.[c]?.trim();
            const f = /^answer\.(\w+)$/.exec(theirs ?? "")?.[1];
            const v = f && typeof a.when === "object" ? a.when[f] : undefined;
            return theirs === x.trim() || (v !== undefined && JSON.stringify(v) === x.trim());
          });
          if (like && s.next[like.event] !== s.next[d.event])
            add(
              "decline-verdict",
              "fix",
              `${field}.answers.${d.event}.set.${c}`,
              srcOf(s),
              `when ${s.role} declines ${s.id}, ${c} is set to ${x}, as if they had answered ${like.event}: give the decline a value of its own ("declined", "unanswered")`,
            );
        }

      // a deadline that leaves what every answer records unset, or as an earlier round left it
      if (s.kind === "form" && s.deadline) {
        const [first, ...rest] = (s.answers ?? []).map((a) => Object.keys(a.set ?? {}));
        const unset = (first ?? []).filter(
          (c) => rest.every((x) => x.includes(c)) && !(c in (s.deadline?.set ?? {})),
        );
        if (unset.length)
          add(
            "deadline-unset",
            "fix",
            `${field}.deadline.set`,
            srcOf(s),
            `${s.id}'s deadline passes without setting ${unset.join(", ")}, which every answer sets: a later step reads nothing, or what an earlier round left. Give the deadline its \`set\` (what holds when nobody answered)`,
          );
      }

      if (s.kind === "form") {
        if (s.form?.kind === "choice" || s.form?.kind === "approval")
          for (const x of s.answers ?? [])
            if (!x.declined && !/\banswer\.comment\b/.test(JSON.stringify(x.set ?? {})))
              wordless.push(`${s.id}:${x.event}`);
        const decl = (s.answers ?? []).filter((a) => a.declined);
        if (!decl.length)
          add(
            "form-decline",
            "ask",
            `${field}.answers`,
            srcOf(s),
            `what happens when ${s.role} declines ${s.id}?`,
          );
        // a boolean answer that cannot be given alone
        const f = s.form;
        if (f?.kind === "questions") {
          const req = (f.fields ?? []).filter((x) => x.required !== false && x.type !== "boolean");
          for (const a of s.answers ?? []) {
            const tested =
              typeof a.when === "object" && a.when
                ? Object.keys(a.when)
                : typeof a.when === "string"
                  ? [...a.when.matchAll(/answer\.(\w+)/g)].map((x) => x[1])
                  : [];
            const bools = [...new Set(tested)].filter(
              (t) => (f.fields ?? []).find((x) => x.name === t)?.type === "boolean",
            );
            if (
              bools.length &&
              bools.length === new Set(tested).size &&
              req.length &&
              !(a.require ?? []).length
            )
              add(
                "answer-alone",
                "fix",
                `${field}.answers.${a.event}`,
                srcOf(s),
                `${a.event} is chosen by ${bools.join(", ")} alone, but ${req.map((x) => x.name).join(", ")} stay required: the person cannot give that answer without filling them (make them required: false and require them in the other answers)`,
              );
          }
        }
        // a wait the source asks for, with no timer; the step before it may be that wait
        const time = s.src.match(WAIT)?.[0].toLowerCase();
        const timedBy = p.steps.some(
          (x) => (x.wait || x.deadline) && time && x.src.toLowerCase().includes(time),
        );
        if (time && !s.deadline && !timedBy)
          add(
            "wait-untimed",
            "ask",
            `${field}.deadline`,
            srcOf(s),
            `the source asks ${s.id} to wait ("${(s.src.match(WAIT) ?? [""])[0]}"): until when, and what happens then? The model has no timer here`,
          );
      }

      if (s.kind === "agent") {
        if (!s.tier && !p.tier && !roleOf(s.role)?.tier)
          add("agent-tier", "fix", `${field}.tier`, srcOf(s), `${s.id} has no tier`);
        // a failure with nowhere to go, where work or an effect is lost: gathered per process below
        const unrouted = ["failed", "checkFailed"].filter((x) => sendsTo(s, x) === undefined);
        const effect = (s.uses ?? []).length > 0;
        const lostResults = results.filter((c) => inn.has(c.name)).map((c) => c.name);
        // the root's end is all the person who started it sees: `checkFailed` alone tells them nothing
        if (unrouted.length && (effect || lostResults.length || handsOver || !isChild))
          failing.push({ s, effect, lost: lostResults });
        if (effect && (s.outcomes ?? []).length < 2 && s.next.failed === undefined)
          for (const u of s.uses ?? [])
            sysSteps.set(u, [...(sysSteps.get(u) ?? []), `${p.name}/${s.id}`]);
        // told to write files that no cell names, with no tool to do it
        const writer = ["Write", "Edit", "Bash"].some((x) => (s.tools ?? []).includes(x));
        if (
          !writer &&
          !(s.writes ?? []).some((w) => cellOf(p, w)?.kind === "file") &&
          WRITES_FILES.test(`${s.description} ${s.brief ?? ""}`)
        )
          add(
            "agent-tools",
            "fix",
            `${field}.tools`,
            srcOf(s),
            `${s.id} is told to write files, but writes no file cell and has no tool for it: give it \`tools: ["Read", "Write"]\``,
          );
        // a value the decision after it turns on, which the check lets it leave out
        for (const o of s.outcomes ?? []) {
          const d = stepOf(p, entryStep(p, s.next[o.event] ?? "") ?? "");
          if (d?.kind !== "decision") continue;
          const text = JSON.stringify((d.branches ?? []).map((b) => b.when));
          for (const w of s.writes ?? []) {
            if (cellOf(p, w)?.kind !== "var" || !new RegExp(`\\bvars\\.${w}\\b`).test(text))
              continue;
            const holds = (y: typeof o) =>
              (y.requires ?? []).includes(w) ||
              w in (y.set ?? {}) ||
              new RegExp(`\\boutputs\\.${w}\\b`).test(y.check ?? "");
            // where another outcome gives it and leads there too, its absence says which it was
            const other = (s.outcomes ?? []).some(
              (y) => y !== o && holds(y) && entryStep(p, s.next[y.event] ?? "") === d.id,
            );
            if (!holds(o) && !other)
              add(
                "decides-on-absent",
                "fix",
                `${field}.outcomes.${o.event}.check`,
                srcOf(s),
                `${d.id} decides on ${w}, which ${s.id} may leave out of ${o.event} unnoticed: require it, or where it may be empty check \`has(outputs.${w})\``,
              );
          }
        }
        // a value an agent returns says nothing of whether it stopped: a refused answer leaves one, and one put back
        // after it is there too (`keepAccepted`)
        const byAbsence = movesOf(p, s)
          .filter((e) => ["checkFailed", "failed", "timedOut"].includes(e.how) && e.to)
          .flatMap((e) =>
            (s.writes ?? [])
              .filter((w) => cellOf(p, w)?.kind === "var")
              .flatMap((w) => readersAfter(p, s, e, w).map((r) => ({ ev: e.event, w, r }))),
          )
          .find(({ w, r }) => {
            const text = JSON.stringify(stepOf(p, r)).replaceAll('\\"', '"');
            return [...text.matchAll(new RegExp(`\\bhas\\(vars\\.${w}\\)`, "g"))].some(
              (x) => !text.slice(x.index + x[0].length, x.index + 160).includes(`vars.${w}`),
            );
          });
        if (byAbsence)
          add(
            "tells-by-absence",
            "fix",
            `${field}.failures`,
            srcOf(s),
            `${byAbsence.r} tells by has(vars.${byAbsence.w}) how far the run came, but ${byAbsence.w} is there after ${s.id}'s ${byAbsence.ev} too: say which step stopped with \`"failures": { "${byAbsence.ev}": { "set": { … } } }\` on ${s.id} and read that`,
          );
        // a check that only counts
        for (const o of s.outcomes ?? [])
          if (o.check) {
            const conj = o.check
              .split(/&&|\|\|/)
              .map((x) => x.trim())
              .filter(Boolean);
            const counts = conj.filter(
              (x) =>
                /\bsize\s*\(/.test(x) &&
                !/\.(all|exists|exists_one|filter|map)\s*\(|contains|startsWith|matches/.test(x) &&
                !/(==|>|!=)\s*0\b|>=\s*1\b/.test(x),
            );
            const presence = conj.filter(
              (x) =>
                /^!?\s*has\s*\(/.test(x) || /\bsize\s*\([^)]*\)\s*(==|>|!=)\s*0\b|>=\s*1\b/.test(x),
            );
            if (counts.length && counts.length + presence.length === conj.length)
              add(
                "check-counts",
                "fix",
                `${field}.outcomes.${o.event}.check`,
                o.check.slice(0, 160),
                `${s.id}'s check for ${o.event} only counts (${counts.join("; ").slice(0, 80)}): any list of that size passes; check what the outcome says of the items`,
              );
            const pairs = [...o.check.matchAll(/size\(([\w.]+)\)\s*==\s*size\(([\w.]+)\)/g)];
            for (const pr of pairs)
              add(
                "check-counts",
                "fix",
                `${field}.outcomes.${o.event}.check`,
                pr[0],
                `${s.id}'s check for ${o.event} compares only the sizes of ${pr[1]} and ${pr[2]}, not their items: check that each item matches`,
              );
          }
        // a revisit whose evidence is still there from the previous visit
        if (reach(p, s.id).has(s.id))
          for (const o of s.outcomes ?? []) {
            if (evidenceOf(p, s, o).length) continue;
            const stale = (o.requires ?? []).filter(
              (r) => inn.has(r) || cellOf(p, r)?.kind === "file",
            );
            if (stale.length) staleOf.push(`${s.id}:${o.event} (${stale.join(", ")})`);
          }
      }

      const childAgents = (name: string, d = 0): boolean => {
        const c = m.processes.find((x) => x.name === name);
        return (
          !!c &&
          d < 4 &&
          c.steps.some(
            (x) =>
              x.kind === "agent" ||
              (x.kind === "spawn" && !!x.spawn && childAgents(x.spawn.process, d + 1)),
          )
        );
      };
      if (
        s.kind === "spawn" &&
        s.spawn &&
        s.next.childFailed === undefined &&
        childAgents(s.spawn.process)
      )
        add(
          "child-failure",
          "ask",
          `${field}.next.childFailed`,
          srcOf(s),
          `when one ${s.spawn.process} child fails, what happens to the others and to ${p.name}? Today the whole run fails`,
        );
    }

    // two items that read alike: their children write one shared file
    for (const s of p.steps) {
      const path = alikeItems(m, p, s)?.path;
      if (path)
        add(
          "items-alike",
          "fix",
          `${p.name}/${s.id}.spawn.itemKey`,
          srcOf(s),
          `two items of ${s.id} that read alike ("Scratched door!" and "scratched door", two people of one name) would both write ${path}, so the run stops there: refuse them where the list is made (a check that each item's name occurs once, \`vars.items.filter(x, slug(x.name) == slug(i.name)).size() == 1\`, with a message that asks to tell them apart), or give each child its place as a parameter (\`"id": "string(index + 1)"\`) and name the file by it`,
        );
    }

    // a value read back that every other step compares with what was decided
    const compared = new Map<string, Set<string>>();
    for (const s of p.steps)
      for (const o of s.outcomes ?? [])
        for (const x of (o.check ?? "").matchAll(/\boutputs\.(\w+)\s*==\s*vars\.(\w+)/g)) {
          const pair = `${x[1]} ${x[2]}`;
          compared.set(pair, new Set([...(compared.get(pair) ?? []), s.id]));
        }
    for (const [pair, by] of compared) {
      const [read, decided] = pair.split(" ");
      if (by.size < 2) continue;
      for (const s of p.steps)
        for (const o of s.outcomes ?? [])
          if (!by.has(s.id) && (o.requires ?? []).includes(read))
            add(
              "readback-unchecked",
              "fix",
              `${p.name}/${s.id}.outcomes.${o.event}.check`,
              srcOf(s),
              `${s.id} reads back ${read} and nothing compares it with ${decided}, as ${[...by].join(", ")} do: add \`outputs.${read} == vars.${decided}\` to the check of ${o.event}, or do not return it`,
            );
    }

    if (wordless.length)
      add(
        "words-unkept",
        "fix",
        `${p.name}.steps[${[...new Set(wordless.map((x) => x.split(":")[0]))].join(",")}].answers`,
        "",
        `a person may write beside what they choose ("mitigate: the EU hosts are done already"), and nothing keeps it at ${wordless.slice(0, 8).join(", ")}${wordless.length > 8 ? ", …" : ""}: \`set\` a cell from \`answer.comment\` in each, and let the steps read it that act on the answer or record what happened`,
        wordless.length,
      );
    if (failing.length) {
      failing.sort((a, b) => b.lost.length - a.lost.length);
      const childNote =
        isChild && spawnedBy(p.name).some(({ s: sp }) => sp.next.childFailed === undefined)
          ? `, and the parent's spawn fails with it`
          : "";
      add(
        "agent-failure",
        "ask",
        `${p.name}.steps[${failing.map((x) => x.s.id).join(",")}].next.failed`,
        srcOf(failing[0].s),
        `when an agent step of ${p.name} fails or cannot give a valid answer, the whole run ends failed${childNote}: who is told what stopped it and what was done so far, and is that right for each, or does one keep what was done (a report, a hand-off)? ${failing
          .slice(0, 6)
          .map(
            (x) =>
              `${x.s.id}${x.effect ? ` (after acting on ${(x.s.uses ?? []).join(", ")})` : ""}${x.lost.length ? ` (losing ${x.lost.slice(0, 3).join(", ")})` : ""}`,
          )
          .join("; ")}${failing.length > 6 ? "; …" : ""}`,
        failing.length,
      );
    }

    for (const [t, ss] of mergedAt)
      add(
        "merged-event",
        "fix",
        `${p.name}.ends.${t}`,
        srcOf(endOf(p, t)),
        `${ss.join(", ")} end ${t} both when the deadline passes and when the person declines: the end cannot tell them apart; give each its own end or record which in a cell`,
        ss.length,
      );
    if (staleOf.length)
      add(
        "stale-evidence",
        "fix",
        `${p.name}.steps[${[...new Set(staleOf.map((x) => x.split(":")[0]))].join(",")}].outcomes.requires`,
        "",
        `these agent steps are visited again, and what their previous visit wrote already satisfies the outcome's requires, so an answer that changes nothing passes: ${staleOf.slice(0, 5).join("; ")}${staleOf.length > 5 ? "; …" : ""}. Check that the evidence changed, or clear it before the visit`,
        staleOf.length,
      );

    // forms re-entered: does the second visit show what changed?
    for (const f of p.steps.filter((x) => x.kind === "form")) {
      const r = reach(p, f.id);
      if (!r.has(f.id)) continue;
      const shown = `${f.form?.message ?? ""} ${f.form?.display ?? ""} ${JSON.stringify(f.form?.defaults ?? {})}`;
      for (const s of p.steps) {
        if (!r.has(s.id) && s.id !== f.id) continue;
        for (const e of edgesOf(p, s)) {
          if (!e.to || entryStep(p, e.to) !== f.id) continue;
          if (e.how === "revise") continue;
          const reason =
            (s.answers ?? []).find((a) => a.event === e.event)?.reason ??
            (s.branches ?? []).find((b) => b.event === e.event)?.reason ??
            (s.outcomes ?? []).find((o) => o.event === e.event)?.reason;
          // the cells written in the loop by other steps, which the form could show
          const loopWrites = new Set(
            p.steps
              .filter((x) => x.id !== f.id && r.has(x.id) && reach(p, x.id).has(f.id))
              .flatMap((x) => writesOf(p, x)),
          );
          // a message that reads the shared facts shows them as they are now
          const showsLoop =
            shown.includes("facts/") ||
            [...loopWrites].some((c) => new RegExp(`\\b${c}\\b`).test(shown));
          if (!reason && !showsLoop && loopWrites.size)
            add(
              "reopen-why",
              "fix",
              `${at(f.id)}.form.message`,
              srcOf(f),
              `${f.id} is asked again after ${s.id}:${e.event}, but its message shows none of what the loop wrote (${[...loopWrites].slice(0, 4).join(", ")}) and the event carries no reason`,
            );
        }
      }
    }

    // cycles with no person and no bound
    for (const s of p.steps) {
      if (!reach(p, s.id).has(s.id)) continue;
      const cyc = p.steps.filter((x) => reach(p, s.id).has(x.id) && reach(p, x.id).has(s.id));
      if (cyc[0]?.id !== s.id) continue; // once per cycle, at its first step in model order
      const hasPerson = cyc.some((x) => x.kind === "form");
      const bounded = (p.loops ?? []).some((l) => cyc.some((x) => x.id === l.step));
      const spawnBound = cyc.some((x) => x.kind === "spawn");
      if (!hasPerson && !bounded && !spawnBound)
        add(
          "cycle-unbounded",
          "ask",
          `${p.name}.loops`,
          srcOf(s),
          `${cyc.map((x) => x.id).join(" → ")} can repeat with no person in it and no bound: how many times, and what then?`,
          cyc.length,
        );
    }

    // loops: the end their last failure takes, when the source is silent about it
    for (const l of p.loops ?? []) {
      const s = stepOf(p, l.step);
      const to = s?.next[l.exhausted.event];
      const ex = l.exhausted.src;
      // the owner has answered it already
      if (ex && /^\(assumed\).*\b(owner|answer)/i.test(ex) && m.answers?.length) continue;
      if ((ex && /^\(assumed\)/.test(ex)) || (!ex && !AFTER_WORDS.test(l.src)))
        add(
          "loop-exhausted",
          "ask",
          `${p.name}.loops.${l.id}.exhausted`,
          l.src.slice(0, 160),
          `after ${l.bound} rounds of ${l.step}:${l.event}, the model sends ${l.exhausted.event} to ${to}; the source does not say: is that right?`,
        );
    }

    // extended model (REDESIGN.md): entities and their states, imports and exports
    for (const ent of p.entities ?? [])
      for (const [i, st] of ent.states.entries()) {
        if (i === 0) continue;
        const by = p.steps.filter((s) =>
          Object.values(s.enters ?? {}).includes(`${ent.id}.${st.id}`),
        );
        if (!by.length)
          add(
            "entity-state",
            "ask",
            `${p.name}.entities.${ent.id}.${st.id}`,
            st.src ?? ent.src,
            `which step puts ${ent.id} in ${st.id} (${st.fact})? No step's event enters it`,
          );
      }
    for (const imp of p.imports ?? []) {
      if (!imp.process) continue;
      const q = m.processes.find((x) => x.name === imp.process);
      if (!q)
        add(
          "import-unexported",
          "fix",
          `${p.name}.imports.${imp.name}`,
          imp.src ?? "",
          `${p.name} imports ${imp.name} from ${imp.process}, which is no process`,
        );
      else if (
        !(q.exports ?? []).some((x) => x.name === imp.name) &&
        !(q.cells ?? []).some((c) => c.name === imp.name && c.result)
      )
        add(
          "import-unexported",
          "fix",
          `${p.name}.imports.${imp.name}`,
          imp.src ?? "",
          `${p.name} imports ${imp.name} from ${imp.process}, which does not export it`,
        );
    }
  }

  // a system role's declared failure: every step reaching it routes that failure
  for (const r of m.roles.filter((x) => x.kind === "system" && x.failure))
    for (const { p, s } of allSteps.filter(
      ({ s }) => (s.uses ?? []).includes(r.id) && s.kind === "agent",
    )) {
      const ev = r.failure!.event;
      const ok = ev
        ? (s.outcomes ?? []).some((o) => o.event === ev) && s.next[ev] !== undefined
        : s.next.failed !== undefined;
      if (!ok)
        add(
          "system-failure-route",
          "fix",
          `${p.name}/${s.id}.${ev ? `outcomes.${ev}` : "next.failed"}`,
          srcOf(s),
          `${s.id} reaches ${r.id}, whose failure is declared (${r.failure!.description.slice(0, 80)}), but ${ev ? `has no outcome ${ev} routed` : "does not route failed"}`,
        );
    }

  // outside systems: a refusal or an outage is no state of the chart
  for (const [u, ss] of sysSteps)
    if (!roleOf(u)?.failure)
      add(
        "system-failure",
        "ask",
        `roles.${u}`,
        srcOf(roleOf(u)),
        `what does the process do when ${u} refuses or is down? ${ss.length} steps reach it with one outcome and no failure route: ${ss.slice(0, 5).join(", ")}${ss.length > 5 ? ", …" : ""}`,
        ss.length,
      );

  // "at any point": a cancel the source allows anywhere, against the waiting steps that cannot take it
  const anywhere = [
    ...m.roles,
    ...allSteps.map(({ s }) => s),
    ...m.processes.flatMap((p) => p.ends),
    ...(m.departures ?? []),
    ...(m.assumptions ?? []),
    ...(m.answers ?? []),
  ]
    .map((x: any) => `${x.src ?? ""} ${x.answer ?? ""}`)
    .find((t) => ANYTIME.test(t));
  if (anywhere && !m.processes[0].cancel) {
    const root = m.processes[0];
    const declineEnds = new Map<string, number>();
    for (const { p, s } of allSteps)
      if (p === root)
        for (const a of s.answers ?? [])
          if (a.declined) {
            const t = s.next[a.event];
            if (endOf(root, t) && endOf(root, t)!.success === false)
              declineEnds.set(t, (declineEnds.get(t) ?? 0) + 1);
          }
    const cancel = [...declineEnds].sort((a, b) => b[1] - a[1])[0]?.[0];
    const cannot = allSteps.filter(
      ({ p, s }) =>
        (s.kind === "form" || s.kind === "spawn") &&
        !(p === root && Object.values(s.next).includes(cancel ?? "\0")),
    );
    if (cannot.length)
      add(
        "cancel-anytime",
        "ask",
        `${root.name}.ends.${cancel ?? "?"}`,
        (anywhere.match(new RegExp(`.{0,60}${ANYTIME.source}.{0,60}`, "i")) ?? [
          anywhere,
        ])[0].trim(),
        `the source allows ${cancel ?? "a cancel"} at any point, but ${cannot.length} waiting steps cannot end the run there (${cannot
          .slice(0, 6)
          .map(({ p, s }) => `${p.name}/${s.id}`)
          .join(
            ", ",
          )}${cannot.length > 6 ? ", …" : ""}): may it happen while they wait, and what happens to the work in progress?`,
        cannot.length,
      );
  }

  // a departure is no question: asking the owner whether the process must do what the model cannot say only makes the
  // writer imitate it; RESULT.md lists them

  // rank: most steps affected first, then model order (stable)
  return items
    .map((x, i) => ({ x, i }))
    .sort((a, b) => b.x.affects - a.x.affects || a.i - b.i)
    .map(({ x }) => x);
}

/** One line per item: what, which model field, why. */
export const line = (x: Item) => `${x.kind.toUpperCase()} ${x.rule} ${x.field}: ${x.text}`;

if (process.argv[1]?.endsWith("completeness.ts")) {
  const file = process.argv[2];
  if (!file) {
    console.error("usage: completeness.ts <model.json> [--json]");
    process.exit(2);
  }
  const m = JSON.parse(readFileSync(file, "utf8")) as Model;
  const items = completeness(m);
  if (process.argv.includes("--json")) console.log(JSON.stringify(items, null, 1));
  else {
    for (const x of items) console.log(line(x));
    console.log(
      `completeness: ${items.filter((x) => x.kind === "ask").length} questions, ${items.filter((x) => x.kind === "fix").length} findings`,
    );
  }
}
