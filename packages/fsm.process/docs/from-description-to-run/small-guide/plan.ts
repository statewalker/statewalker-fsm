// A plan: checked by code, and as a page people can read.
import { factOf, factsIn, ms } from "./shared/rules.ts";

// biome-ignore lint/suspicious/noExplicitAny: a plan is plain JSON
type Json = any;
const list = (x: Json): Json[] => (Array.isArray(x) ? x : []);
const flat = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** What is wrong with a plan, each in a sentence its writer can act on. `source`: the text it was made from. */
export function checkPlan(plan: Json, source?: string): string[] {
  const bad: string[] = [];
  for (const k of ["name", "goal"])
    if (typeof plan?.[k] !== "string") bad.push(`the plan has no ${k}`);
  for (const k of ["roles", "facts", "storylines", "ends"])
    if (!list(plan?.[k]).length) bad.push(`the plan has no ${k}`);
  if (bad.length) return bad;
  const unique = (what: string, xs: Json[]) => {
    const ids = xs.map((x) => x.id);
    for (const id of ids)
      if (!/^[A-Za-z][A-Za-z0-9]*$/.test(id ?? ""))
        bad.push(`${what} "${id}": an id is letters and digits, a letter first`);
    for (const id of new Set(ids.filter((x, i) => ids.indexOf(x) !== i)))
      bad.push(`two ${what}s are called "${id}"`);
  };
  unique("role", plan.roles);
  unique("fact", plan.facts);
  unique("storyline", plan.storylines);
  unique("end", plan.ends);
  const roles = new Set(plan.roles.map((r: Json) => r.id));
  const lines = new Map<string, Json>(plan.storylines.map((l: Json) => [l.id, l]));
  const role = (at: string, id: string) =>
    roles.has(id) || bad.push(`${at}: there is no role "${id}"`);
  const time = (at: string, s: Json) => {
    try {
      if (s !== undefined) ms(s);
    } catch {
      bad.push(`${at}: "${s}" is not a length of time such as 30m, 5h, 2d, 1w`);
    }
  };
  const stageIn = (at: string, line: string, id: string) =>
    id === "over" ||
    list(lines.get(line)?.stages).some((s) => s.id === id) ||
    bad.push(`${at}: the storyline "${line}" has no stage "${id}"`);

  const used = new Set<string>();
  const valued = new Set<string>();
  const cond = (at: string, c: Json): unknown => {
    if (typeof c === "string") {
      if (factOf(plan, c)) used.add(c);
      else bad.push(`${at}: there is no fact "${c}"`);
      return;
    }
    const keys = Object.keys(c ?? {});
    if (list(c?.all).length || list(c?.any).length)
      return list(c.all ?? c.any).map((x) => cond(at, x));
    if (c?.not) return cond(at, c.not);
    if (c?.over) return lines.has(c.over) || bad.push(`${at}: there is no storyline "${c.over}"`);
    if (c?.each) {
      cond(at, c.each);
      role(at, c.of);
      if (!factOf(plan, c.each)?.each)
        bad.push(`${at}: "${c.each}" is asked of each, so the fact needs "each": true`);
      return;
    }
    if (c?.is) {
      cond(at, c.is[0]);
      valued.add(c.is[0]);
      const f = factOf(plan, c.is[0]);
      if (f && !list(f.options).includes(c.is[1]))
        bad.push(`${at}: "${c.is[1]}" is no option of the fact "${f.id}"`);
      return;
    }
    if (c?.time) {
      cond(at, c.time);
      time(at, c.plus);
      time(at, c.minus);
      if (c.minus && factOf(plan, c.time)?.kind !== "date")
        bad.push(`${at}: "${c.time}" is no date, so nothing can be so long before it`);
      return;
    }
    bad.push(`${at}: not a condition: ${JSON.stringify(c)} (${keys.join(", ") || "empty"})`);
  };
  const quote = (at: string, x: Json) => {
    if (typeof x.src !== "string" || !x.src)
      bad.push(`${at}: "src" is missing: the words of the text, or "assumed"`);
    else if (
      source &&
      x.src !== "assumed" &&
      !x.src.startsWith("owner:") &&
      !flat(source).includes(flat(x.src))
    )
      bad.push(`${at}: these words do not stand in the text: "${x.src}"`);
  };

  const asked = new Set<string>();
  const heard = new Set<string>();
  for (const f of plan.facts) {
    const at = `fact "${f.id}"`;
    quote(at, f);
    if (!["yes", "date", "choice", "text"].includes(f.kind))
      bad.push(`${at}: "kind" is yes, date, choice or text`);
    if (f.kind === "choice" && list(f.options).length < 2)
      bad.push(`${at}: a choice needs two options or more`);
    if (!list(f.mayBeSaidBy).length) bad.push(`${at}: nobody may say it`);
    for (const r of list(f.mayBeSaidBy)) role(at, r) && heard.add(r);
    for (const r of list(f.tell)) role(at, r) && heard.add(r);
    if (!list(f.tell).length && !f.nobody)
      bad.push(`${at}: who must be told? If nobody, say why in "nobody"`);
    if (!Array.isArray(f.tell)) bad.push(`${at}: "tell" is a list of roles`);
    for (const n of list(f.not)) factOf(plan, n) || bad.push(`${at}: there is no fact "${n}"`);
    for (const [line, to] of Object.entries<Json>(f.moves ?? {})) {
      if (!lines.has(line)) bad.push(`${at}: there is no storyline "${line}"`);
      else
        for (const s of typeof to === "string" ? [to] : Object.values<string>(to))
          stageIn(at, line, s);
      if (typeof to === "object") {
        valued.add(f.id);
        for (const o of Object.keys(to))
          list(f.options).includes(o) || bad.push(`${at}: moves for "${o}", which is no option`);
      }
      used.add(f.id);
    }
  }
  let stages = 0;
  for (const l of plan.storylines) {
    unique("stage", list(l.stages));
    if (!list(l.stages).length) bad.push(`storyline "${l.id}" has no stages`);
    list(l.stages).forEach((s, i) => {
      stages++;
      const at = `stage "${l.id}/${s.id}"`;
      quote(at, s);
      if (!s.goal) bad.push(`${at}: "goal" is missing`);
      if (s.needs) cond(at, s.needs);
      if (s.until) cond(at, s.until);
      const ends = factsIn(s.until)
        .map((f) => factOf(plan, f))
        .filter(Boolean);
      if (s.asks) {
        if (role(at, s.asks)) heard.add(s.asks);
        for (const f of ends) asked.add(f.id);
        if (!s.ask) bad.push(`${at}: it asks ${s.asks}; say what in "ask"`);
        if (!s.until) bad.push(`${at}: it asks, so say in "until" which fact ends it`);
        if (!s.limit?.after && !s.limit?.before)
          bad.push(
            `${at}: it asks, so it needs a limit: {"after": "2d"} or {"before": a date fact, "by": "24h"}`,
          );
        if (ends.length && !ends.some((f) => list(f.mayBeSaidBy).includes(s.asks)))
          bad.push(
            `${at}: it asks ${s.asks}, who may say none of ${ends.map((f) => f.id).join(", ")}`,
          );
      } else if (!list(s.tells).length && !s.until)
        bad.push(`${at}: it asks nobody, tells nobody and waits for nothing`);
      time(at, s.limit?.after);
      time(at, s.limit?.by);
      if (s.limit?.before && factOf(plan, s.limit.before)?.kind !== "date")
        bad.push(`${at}: the limit counts back from "${s.limit.before}", which is no date fact`);
      if (s.limit?.before) used.add(s.limit.before);
      for (const t of list(s.tells)) {
        if (!t.what || !list(t.to).length)
          bad.push(`${at}: each of "tells" has "to", a list of roles, and "what"`);
        for (const r of list(t.to)) role(at, r) && heard.add(r);
      }
      if (list(s.tells).length && typeof s.final !== "boolean")
        bad.push(
          `${at}: say in "final" (true or false) whether what it tells can not be taken back`,
        );
      const open = new Set(s.until?.any ? factsIn(s.until) : []);
      for (const w of list(s.to)) {
        cond(at, w.when);
        for (const f of factsIn(w.when)) open.delete(f);
        if (stageIn(at, l.id, w.stage) !== true) continue;
        const back = l.stages.findIndex((x: Json) => x.id === w.stage);
        if (back < 0 || back > i) continue;
        for (const again of l.stages.slice(back, i + 1))
          for (const f of factsIn(again.until))
            if (factOf(plan, f) && !factOf(plan, f).again)
              bad.push(
                `${at}: it goes back to "${w.stage}", where "${f}" is asked anew; so that fact needs "again": true`,
              );
        if (!l.stages.slice(back, i + 1).some((x: Json) => x.rounds))
          bad.push(
            `${at}: it goes back to "${w.stage}", and nothing on the way says how often: give a stage "rounds"`,
          );
      }
      // One of several answers may lead simply on; the others must say where they lead.
      const loose = [...open].filter((f) => !factOf(plan, f)?.moves);
      if (loose.length > 1)
        bad.push(
          `${at}: ${loose.join(" and ")} both just lead on; say in "to" where each leads, or use one fact`,
        );
    });
  }
  if (stages > 30)
    bad.push(
      `${stages} stages are more than a page or two; join stages, or make several processes`,
    );
  for (const e of plan.ends)
    e.when ? cond(`end "${e.id}"`, e.when) : bad.push(`end "${e.id}": "when" is missing`);
  for (const f of plan.facts) {
    if (!used.has(f.id) && !list(f.tell).length)
      bad.push(`fact "${f.id}": nothing depends on it and nobody is told`);
    if (!asked.has(f.id) && !f.unasked)
      bad.push(
        `fact "${f.id}": no stage asks for it; if somebody may just say it, give it "unasked": true`,
      );
    if (f.kind === "choice" && !valued.has(f.id))
      bad.push(
        `fact "${f.id}": nothing depends on which option it is; use "is" in a condition, or moves by option, or kind text`,
      );
  }
  for (const r of plan.roles)
    heard.has(r.id) || bad.push(`role "${r.id}" is neither asked nor told anything`);
  for (const r of list(plan.rules)) quote(`rule "${String(r.says).slice(0, 40)}"`, r);
  return [...new Set(bad)];
}

export function condText(plan: Json, c: Json): string {
  if (typeof c === "string") return c;
  if (c.all) return c.all.map((x: Json) => condText(plan, x)).join(" and ");
  if (c.any) return `(${c.any.map((x: Json) => condText(plan, x)).join(" or ")})`;
  if (c.not) return `not ${condText(plan, c.not)}`;
  if (c.each) return `${c.each} from every ${c.of}`;
  if (c.is) return `${c.is[0]} is "${c.is[1]}"`;
  if (c.over) return `${c.over} is over`;
  return c.plus
    ? `${c.plus} after ${c.time}`
    : c.minus
      ? `${c.minus} before ${c.time}`
      : `the time of ${c.time}`;
}
/** The plan as a page: for its owner, and for the agents. */
export function planText(plan: Json): string {
  const c = (x: Json) => condText(plan, x);
  const out = [`# ${plan.name}`, "", plan.goal, "", "## Who takes part", ""];
  for (const r of plan.roles) out.push(`- **${r.id}** (${r.name}): ${r.does}`);
  for (const l of plan.storylines) {
    out.push("", `## Storyline ${l.id}: ${l.goal}`, "");
    l.stages.forEach((s: Json, i: number) => {
      const parts = [
        s.needs && `begins once ${c(s.needs)}`,
        s.asks && `asks ${s.asks}: "${s.ask}"`,
        ...(s.tells ?? []).map((t: Json) => `tells ${t.to.join(", ")}: ${t.what}`),
        s.until && `lasts until ${c(s.until)}`,
        s.limit &&
          `limit ${[s.limit.after && `${s.limit.after} after asking`, s.limit.before && `${s.limit.by ?? "0h"} before ${s.limit.before}`].filter(Boolean).join(", ")}, then ${s.limit.remind ?? 1} reminder(s), then the lead`,
        s.rounds && `at most ${s.rounds} round(s), then the lead`,
        ...(s.to ?? []).map((w: Json) => `if ${c(w.when)}: ${w.stage}`),
        s.final && "can not be taken back",
      ].filter(Boolean);
      out.push(
        `${i + 1}. **${s.id}**: ${s.goal} ${parts.map((p) => p[0].toUpperCase() + p.slice(1)).join(". ")}.`,
      );
    });
  }
  out.push("", "## What can be settled", "");
  for (const f of plan.facts)
    out.push(
      `- **${f.id}** (${f.kind === "choice" ? f.options.join(" / ") : f.kind}${f.each ? ", from each" : ""}${f.again ? ", may be said again" : ""}): ${f.says} Said by ${f.mayBeSaidBy.join(", ")}. ${f.tell.length ? `Told to ${f.tell.join(", ")}` : `Told to nobody: ${f.nobody}`}.${f.not?.length ? ` Excludes ${f.not.join(", ")}.` : ""}${
        f.moves
          ? ` Leads to ${Object.entries<Json>(f.moves)
              .map(
                ([l, s]) =>
                  `${l}: ${
                    typeof s === "string"
                      ? s
                      : Object.entries(s)
                          .map(([o, x]) => `${x} if ${o}`)
                          .join(", ")
                  }`,
              )
              .join("; ")}.`
          : ""
      }`,
    );
  if (plan.rules?.length)
    out.push("", "## Rules for every message", "", ...plan.rules.map((r: Json) => `- ${r.says}`));
  out.push(
    "",
    "## Ends",
    "",
    ...plan.ends.map((e: Json) => `- **${e.id}**: ${e.says} When ${c(e.when)}.`),
  );
  if (plan.open?.length)
    out.push(
      "",
      "## What the text left open",
      "",
      ...plan.open.map((o: Json) => `- ${o.question} ${o.answer}`),
    );
  return `${out.join("\n")}\n`;
}
