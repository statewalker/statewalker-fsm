#!/usr/bin/env node
// check.mjs [play.json] [events.json]: the checks of design C, before any run. Every order of the scenes is played on
// one of each storyline: any outside event at any time, each clock while its state lasts, each cue a scene gives.
import { existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { allowed, inState, moveOf } from "./stage.mjs";

const list = (x) => (x === undefined ? [] : [x].flat());
export function check(p, events, code) {
  const out = [];
  const notes = [];
  const roles = new Set(list(p.roles).map((r) => r.id));
  for (const r of list(p.roles))
    for (const f of ["kind", "goal", "behaviour"]) if (!r[f]) out.push(`role ${r.id}: lacks ${f}`);
  const lines = Object.entries(p.storylines ?? {});
  const clocks = [];
  for (const [id, l] of lines) {
    for (const f of ["about", "key", "states", "moves"])
      if (!l[f]) out.push(`storyline ${id}: lacks ${f}`);
    if (!list(l.rests).length)
      out.push(`storyline ${id}: lacks rests, the states it may be left in for ever`);
    const known = (s) => s === "-" || Object.keys(l.states ?? {}).some((k) => inState(k, s));
    for (const s of list(l.rests))
      if (!known(s)) out.push(`storyline ${id}: rests names ${s}, no state`);
    for (const [e, m] of Object.entries(l.moves ?? {})) {
      for (const s of list(m.from)) if (!known(s)) out.push(`${id}.${e}: from ${s}, no state`);
      if (!l.states?.[m.to]) out.push(`${id}.${e}: to ${m.to}, no state`);
      if (!m.from) out.push(`${id}.${e}: lacks from ("-" where the storyline begins)`);
    }
    for (const c of list(l.clocks)) {
      for (const s of list(c.in)) if (!known(s)) out.push(`${id}: a clock runs in ${s}, no state`);
      if (!c.cue || (!c.after && !c.at)) out.push(`${id}: a clock needs in, cue, and after or at`);
      if (c.at && !l.keeps?.[c.at])
        out.push(`${id}: the clock ${c.cue} is set by ${c.at}, not in keeps`);
      clocks.push({ line: id, ...c });
    }
  }
  const scenes = Object.entries(p.scenes ?? {});
  const given = new Set(clocks.map((c) => c.cue));
  for (const [, s] of scenes)
    for (const o of list(s.outcomes)) for (const c of list(o.cues)) given.add(c);
  const outside = new Set(events);
  const heard = new Set();
  for (const [id, s] of scenes) {
    for (const f of ["cue", "on", "says", "goal", "outcomes"])
      if (!s[f]) out.push(`scene ${id}: lacks ${f}`);
    if (!list(s.acceptance).length) out.push(`scene ${id}: lacks acceptance`);
    for (const c of list(s.cue)) {
      heard.add(c);
      if (!outside.has(c) && !given.has(c)) out.push(`scene ${id}: nobody gives its cue ${c}`);
    }
    for (const r of list(s.roles)) if (!roles.has(r)) out.push(`scene ${id}: ${r} is no role`);
    for (const l of list(s.on))
      if (!p.storylines?.[l]) out.push(`scene ${id}: ${l} on stage is no storyline`);
    if (code && !code[id]?.cast) out.push(`scene ${id}: scenes.mjs exports no ${id} with a cast`);
    const names = new Set();
    for (const o of list(s.outcomes)) {
      const at = `scene ${id}, ${o.event}`;
      if (names.has(o.event)) out.push(`${at}: two outcomes have this name`);
      names.add(o.event);
      if (!o.says) out.push(`${at}: lacks says (the fact that holds)`);
      for (const [l, v] of Object.entries(o.when ?? {})) {
        if (!list(s.on).includes(l)) out.push(`${at}: when names ${l}, not on stage`);
        else
          for (const n of list(v))
            if (n !== "-" && !Object.keys(p.storylines[l]?.states ?? {}).some((k) => inState(k, n)))
              out.push(`${at}: when ${l} is ${n}, no state`);
      }
      for (const m of list(o.moves)) {
        const { line, move } = moveOf(p, m);
        if (!move) out.push(`${at}: the move ${m} is in no storyline`);
        if (!list(s.on).includes(line))
          out.push(`${at}: moves ${line}, which is not on stage (or put it in crowd)`);
      }
      for (const m of list(o.crowd))
        if (!moveOf(p, m).move) out.push(`${at}: the crowd's move ${m} is in no storyline`);
    }
  }
  for (const e of outside) if (!heard.has(e)) out.push(`the event ${e} has no scene`);
  for (const c of given) if (!heard.has(c)) out.push(`the cue ${c} has no scene`);
  if (out.length) return { problems: out, notes };

  const order = lines.map(([l]) => l);
  const first = Object.fromEntries(order.map((l) => [l, "-"]));
  const seen = new Map(); // key → { at, waits, way, next: [] }
  const keyOf = (at, waits) => `${order.map((l) => at[l]).join("|")}#${waits.join(",")}`;
  const queue = [];
  const add = (at, waits, way) => {
    const k = keyOf(at, waits);
    if (!seen.has(k)) {
      seen.set(k, { at, waits, way, next: [] });
      queue.push(k);
    }
    return k;
  };
  const said = new Set();
  const say = (k, text, way) => {
    if (said.has(k)) return;
    said.add(k);
    out.push(`${text}${way.length ? ` (on the way ${way.slice(-7).join(" → ")})` : ""}`);
  };
  const played = new Set();
  const moved = new Set();
  const swallowed = new Map();
  const crowd = new Map(); // moves a scene makes on others of a storyline: they can happen to ours at that moment too
  add(first, [], []);
  const LIMIT = 60_000;
  while (queue.length && seen.size < LIMIT) {
    const k = queue.shift();
    const { at, waits, way, next } = seen.get(k);
    const text = (s) =>
      list(s.on)
        .map((l) => `${l} is ${at[l]}`)
        .join(", ");
    const cues = waits.length
      ? [waits[0]]
      : [...outside, ...clocks.filter((c) => inState(at[c.line], c.in)).map((c) => c.cue)];
    for (const cue of new Set(cues))
      for (const [id, s] of scenes) {
        if (!list(s.cue).includes(cue)) continue;
        const may = allowed(s, at);
        if (!may.length) say(`${id}|${text(s)}`, `scene ${id}: no outcome when ${text(s)}`, way);
        // tried afterwards (plant-facts.mjs); no maker was told of it: what the event says as a value, not only in the text of `if`
        for (const [f, values] of Object.entries(may.length ? (s.facts ?? {}) : {}))
          for (const v of values)
            if (!may.some((o) => !o.given?.[f] || o.given[f].includes(v)))
              say(
                `${id}|${text(s)}|${v}`,
                `scene ${id}: no outcome when ${f} is ${v} and ${text(s)}`,
                way,
              );
        if (may.length > 1)
          for (const o of may)
            if (!o.if)
              say(
                `${id}|${o.event}|if`,
                `scene ${id}: ${may.map((x) => x.event).join(" and ")} are both possible when ${text(s)}: give each an \`if\` (what tells them apart), or a narrower \`when\``,
                way,
              );
        for (const o of may) {
          played.add(`${id}.${o.event}`);
          if (o.else) {
            const w = swallowed.get(id) ?? new Set();
            w.add(text(s));
            swallowed.set(id, w);
          }
          const now = { ...at };
          let held = false;
          for (const m of list(o.moves)) {
            const { line, move } = moveOf(p, m);
            if (!inState(now[line], move.from)) {
              say(
                `${id}|${o.event}|${m}|${now[line]}`,
                `scene ${id}: ${o.event} makes ${m} while ${line} is ${now[line]}, from where it has no such move`,
                way,
              );
              held = true;
              break;
            }
            now[line] = move.to;
            moved.add(m);
          }
          if (held) continue;
          const ways = [now];
          for (const m of list(o.crowd)) {
            const { line, move } = moveOf(p, m);
            moved.add(m);
            crowd.set(m, id);
            for (const w of [...ways])
              if (inState(w[line], move.from)) ways.push({ ...w, [line]: move.to });
          }
          const rest = waits.length ? waits.slice(1) : [];
          // a cue an outcome names may be given or not
          for (const w of ways)
            for (const c of [[], ...(list(o.cues).length ? [list(o.cues)] : [])]) {
              const waiting = [...c, ...rest].slice(0, 4);
              next.push(add(w, waiting, [...way, `${id}.${o.event}`]));
            }
        }
      }
  }
  const full = seen.size >= LIMIT;
  if (full) notes.push(`more than ${LIMIT} situations: the rest was not played`);
  for (const n of list(p.never))
    for (const { at, waits, way } of seen.values())
      if (!waits.length && Object.entries(n.states).every(([l, v]) => inState(at[l] ?? "-", v)))
        say(`never|${n.says}`, `never "${n.says}", but it happens`, way);
  // from everywhere all storylines can come to rest
  if (!full) {
    const back = new Map();
    for (const [k, v] of seen)
      for (const n of v.next) (back.get(n) ?? back.set(n, []).get(n)).push(k);
    const good = new Set();
    const q = [...seen]
      .filter(
        ([, v]) =>
          !v.waits.length &&
          order.every((l) => v.at[l] === "-" || inState(v.at[l], list(p.storylines[l].rests))),
      )
      .map(([k]) => k);
    while (q.length) {
      const k = q.pop();
      if (good.has(k)) continue;
      good.add(k);
      q.push(...(back.get(k) ?? []));
    }
    for (const [k, v] of seen)
      if (!good.has(k))
        say(
          `rest|${order.map((l) => v.at[l])}`,
          `no way to rest from ${order.map((l) => `${l} ${v.at[l]}`).join(", ")}`,
          v.way,
        );
    // a state nobody may rest in, and that only an outside event ends, waits for ever when the event does not come
    for (const [id, l] of lines)
      for (const s of Object.keys(l.states))
        if (!inState(s, list(l.rests)) && !list(l.clocks).some((c) => inState(s, c.in)))
          notes.push(`${id} ${s}: no clock runs here, and it is no rest: what if nothing comes?`);
  }
  for (const [id, s] of scenes)
    for (const o of s.outcomes)
      if (!played.has(`${id}.${o.event}`)) out.push(`scene ${id}: ${o.event} never happens`);
  for (const [id, l] of lines)
    for (const m of Object.keys(l.moves))
      if (!moved.has(`${id}.${m}`))
        out.push(`the move ${id}.${m} is made in no scene that is played`);
  for (const [id, w] of swallowed)
    notes.push(
      `scene ${id}: its \`else\` also takes: ${[...w].slice(0, 6).join("; ")}${w.size > 6 ? `; and ${w.size - 6} more` : ""}`,
    );
  return { problems: out, notes, situations: seen.size };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const read = (f) => JSON.parse(readFileSync(f, "utf8"));
  let r;
  try {
    const code = existsSync("scenes.mjs")
      ? await import(pathToFileURL("scenes.mjs").href)
      : undefined;
    r = check(
      read(process.argv[2] ?? "play.json"),
      Object.keys(read(process.argv[3] ?? "events.json")),
      code,
    );
  } catch (e) {
    r = { problems: [e.message], notes: [] };
  }
  for (const x of r.problems.slice(0, 40)) console.log(x);
  for (const x of r.notes) console.log(`note: ${x}`);
  console.log(
    r.problems.length
      ? `play: ${r.problems.length} problem(s)`
      : `play: ok (${r.situations} situations played)`,
  );
  process.exit(r.problems.length ? 1 : 0);
}
