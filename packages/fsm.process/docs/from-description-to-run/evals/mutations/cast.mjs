#!/usr/bin/env node
// cast.mjs: cast.json, the roles of the play and what passes between them, proven before any step is written.
//   { roles, exchanges, start, ends }  the main roles; `inside` of an exchange or a role's work is another such layer
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const list = (x) => x ?? [];
const bare = (x) => x.replace(/\?$/, "");

/** `given`: what the one who opens the layer holds; `leaves`: where the layer may end, and what each end hands on. */
export function castProblems(at, layer, known, given, leaves) {
  const out = [];
  const say = (id, text) => out.push(`${at}${id ? `/${id}` : ""}: ${text}`);
  const roles = new Map([...known, ...list(layer.roles).map((r) => [r.id, r])]);
  for (const r of list(layer.roles)) {
    for (const f of ["kind", "goal", "behaviour"]) if (!r[f]) say(r.id, `the role lacks ${f}`);
    if (known.has(r.id)) say(r.id, "the role is in an outer layer already");
  }
  const by = new Map(list(layer.exchanges).map((x) => [x.id, x]));
  if (!by.size) return [...out, `${at}: no exchanges`];
  const ends = new Set(leaves.keys());
  for (const x of by.values()) {
    for (const f of ["from", "to"])
      if (!roles.has(x[f])) say(x.id, `${f} ${x[f]} is no role of this layer or an outer one`);
    if (!x.says) say(x.id, "lacks says: the fact it tells");
    if (!list(x.then).length) say(x.id, "lacks then: what may follow");
    for (const t of list(x.then)) {
      if (!by.has(t) && !ends.has(t)) say(x.id, `then ${t}: no exchange of this layer, and no end`);
      // the one who was told acts next: anything else is a turn nobody was given
      const y = by.get(t);
      if (y && y.from !== x.to)
        say(
          x.id,
          `is told to ${x.to}, but ${t}, which follows, comes from ${y.from}: who tells ${y.from}?`,
        );
    }
  }
  const start = layer.start ?? list(layer.exchanges)[0].id;
  if (!by.has(start)) say("", `start ${start} is no exchange`);
  if (out.length) return out;
  // what each role holds before each exchange, on every route
  const copy = (h) => new Map([...h].map(([r, s]) => [r, new Set(s)]));
  const before = new Map([[start, new Map([[by.get(start).from, new Set(given)]])]]);
  const reached = new Set();
  for (let moved = true; moved; ) {
    moved = false;
    for (const x of by.values()) {
      const h = before.get(x.id);
      if (!h) continue;
      const after = copy(h);
      const mine = after.get(x.from) ?? new Set();
      for (const m of list(x.makes)) mine.add(m);
      after.set(x.from, mine);
      after.set(x.to, new Set([...(after.get(x.to) ?? []), ...list(x.carries).map(bare)]));
      for (const t of x.then) {
        if (!by.has(t)) {
          reached.add(t);
          continue;
        }
        const was = before.get(t);
        if (!was) {
          before.set(t, after);
          moved = true;
          continue;
        }
        for (const [r, s] of was)
          for (const m of [...s])
            if (!after.get(r)?.has(m)) {
              s.delete(m);
              moved = true;
            }
      }
    }
  }
  for (const x of by.values()) {
    const h = before.get(x.id);
    if (!h) {
      say(x.id, "nothing leads to it");
      continue;
    }
    const has = new Set([...(h.get(x.from) ?? []), ...list(x.makes)]);
    for (const c of list(x.carries))
      if (!c.endsWith("?") && !has.has(c))
        say(
          x.id,
          `${x.from} hands on ${c}, which on some route it neither made nor was given (put it in makes, hand it over before, or write "${c}?")`,
        );
    // the next layer: inside an exchange, between its two roles
    if (x.inside) {
      const own = new Map(x.then.map((t) => [t, list(x.carries)]));
      out.push(...castProblems(`${at}/${x.id}`, x.inside, roles, has, own));
      for (const i of list(x.inside.exchanges).slice(0, 1))
        if (i.from !== x.from) say(x.id, `its inside opens with ${i.from}, not with ${x.from}`);
    }
  }
  for (const r of list(layer.roles))
    if (![...by.values()].some((x) => x.from === r.id || x.to === r.id))
      say(r.id, "the role takes part in no exchange");
  for (const e of ends) if (!reached.has(e)) say("", `no exchange leads to the end ${e}`);
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let said;
  try {
    const c = JSON.parse(readFileSync("cast.json", "utf8"));
    said = castProblems(
      "cast",
      c,
      new Map(),
      list(c.given),
      new Map(list(c.ends).map((e) => [e.event ?? e, []])),
    );
  } catch (e) {
    said = [e.message];
  }
  console.log(said.length ? `${said.join("\n")}\ncast: ${said.length} problem(s)` : "cast: ok");
  process.exit(said.length ? 1 : 0);
}
