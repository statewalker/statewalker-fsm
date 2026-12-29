#!/usr/bin/env node
// plots.mjs: plots.json, the storylines of a process and the scenes that move them, played in every order.
//   { roles, plots: [{ id, about, starts, moves: [{ event, from, to, by }], rests }],
//     scenes: [{ id, on, says, outcomes: [{ event, says, moves: ["plot.event"], then }] }], start, ends }
// Storylines side by side: no outcome says `then` (but for the ends), each plot names the process it is the `life` of,
// each meeting the `fact` it writes. The first move of an outcome is its writer's; a move with "?" is made only if its
// plot stands where it has it.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { seamProblems } from "./seams.mjs";

const list = (x) => x ?? [];
const sure = (m) => m.replace(/\?$/, "");
/** Whether the scenes follow no order: each happens whenever its plots are ready for it. */
export const sideBySide = (p) =>
  list(p.plots).some((x) => x.life) || list(p.scenes).some((s) => s.fact);
export function plotProblems(p) {
  const free = sideBySide(p);
  const out = [];
  const roles = new Set(list(p.roles).map((r) => r.id));
  const plots = new Map(list(p.plots).map((x) => [x.id, x]));
  const scenes = new Map(list(p.scenes).map((x) => [x.id, x]));
  const ends = new Set(list(p.ends).map((e) => e.event));
  for (const r of list(p.roles))
    for (const f of ["kind", "goal", "behaviour"]) if (!r[f]) out.push(`role ${r.id}: lacks ${f}`);
  const move = new Map();
  for (const x of plots.values()) {
    if (!x.about || !x.starts) out.push(`plot ${x.id}: lacks about or starts (its first state)`);
    if (!list(x.rests).length)
      out.push(`plot ${x.id}: lacks rests, the states it may be left in when the process ends`);
    const states = new Set([x.starts, ...list(x.moves).flatMap((m) => [m.from, m.to].flat())]);
    for (const s of list(x.rests))
      if (!states.has(s)) out.push(`plot ${x.id}: rests names ${s}, which no move reaches`);
    for (const m of list(x.moves)) {
      if (!roles.has(m.by)) out.push(`plot ${x.id}: ${m.event} is made by ${m.by}, no role`);
      const at = move.get(`${x.id}.${m.event}`) ?? new Map();
      for (const f of [m.from].flat()) at.set(f, m);
      move.set(`${x.id}.${m.event}`, at);
    }
  }
  for (const s of scenes.values()) {
    for (const r of list(s.on))
      if (!roles.has(r)) out.push(`scene ${s.id}: ${r} on stage is no role`);
    if (!list(s.outcomes).length) out.push(`scene ${s.id}: lacks outcomes`);
    for (const o of list(s.outcomes)) {
      if (free && o.then && !ends.has(o.then))
        out.push(
          `scene ${s.id}: ${o.event} leads to ${o.then}: side by side a scene follows none, so leave \`then\` out (or name an end)`,
        );
      if (!free && !scenes.has(o.then) && !ends.has(o.then))
        out.push(`scene ${s.id}: ${o.event} leads to ${o.then}, no scene or end`);
      if (!o.says) out.push(`scene ${s.id}: ${o.event} lacks says (the fact that holds)`);
      for (const m of list(o.moves).map(sure)) {
        const at = move.get(m);
        if (!at) out.push(`scene ${s.id}: ${o.event} makes the move ${m}, which no plot has`);
        else
          for (const by of new Set([...at.values()].map((x) => x.by)))
            if (!list(s.on).includes(by))
              out.push(`scene ${s.id}: ${m} is made by ${by}, who is not on stage`);
      }
    }
  }
  if (free) return out.length ? out : anyOrder(p, plots, move, ends);
  const start = p.start ?? list(p.scenes)[0]?.id;
  if (!scenes.has(start)) out.push(`start ${start} is no scene`);
  if (out.length) return out;
  // every order of scenes, each with where every plot stands
  const first = Object.fromEntries([...plots.values()].map((x) => [x.id, x.starts]));
  const seen = new Set();
  const queue = [[start, first, []]];
  const said = new Set();
  const say = (key, text) => !said.has(key) && said.add(key) && out.push(text);
  const made = new Set();
  const met = new Set();
  const reached = new Set();
  while (queue.length && seen.size < 20000) {
    const [id, at, way] = queue.shift();
    const key = `${id}|${JSON.stringify(at)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    met.add(id);
    for (const o of scenes.get(id).outcomes) {
      const now = { ...at };
      let held = false;
      for (const m of list(o.moves)) {
        const plot = m.slice(0, m.indexOf("."));
        const to = move.get(m).get(now[plot]);
        if (!to) {
          say(
            `${id}.${o.event}.${m}.${now[plot]}`,
            `scene ${id}: ${o.event} makes ${m} while ${plot} is ${now[plot]}, from where it has no such move (on the way ${[...way, id].slice(-6).join(" → ")})`,
          );
          held = true;
          break;
        }
        now[plot] = to.to;
        made.add(m);
      }
      if (held) continue;
      if (scenes.has(o.then)) queue.push([o.then, now, [...way, id]]);
      else {
        reached.add(o.then);
        for (const x of plots.values())
          if (!x.rests.includes(now[x.id]))
            say(
              `${o.then}.${x.id}.${now[x.id]}`,
              `the end ${o.then} (from ${id}, ${o.event}) leaves the plot ${x.id} at ${now[x.id]}: is that where it may rest?`,
            );
      }
    }
  }
  for (const m of move.keys())
    if (!made.has(m)) out.push(`the move ${m} is made in no scene that is played`);
  for (const s of scenes.keys()) if (!met.has(s)) out.push(`the scene ${s} is never played`);
  for (const e of ends) if (!reached.has(e)) out.push(`no scene leads to the end ${e}`);
  return out;
}
/** Every order in which the plots can move side by side: whoever writes a fact moves, the others hear it where they stand. */
function anyOrder(p, plots, move, ends) {
  const out = [];
  const said = new Set();
  const say = (key, text) => !said.has(key) && said.add(key) && out.push(text);
  const made = new Set();
  const played = new Set();
  const reached = new Set();
  const seen = new Set();
  const queue = [Object.fromEntries([...plots.values()].map((x) => [x.id, x.starts]))];
  while (queue.length && seen.size < 20000) {
    const at = queue.shift();
    const key = JSON.stringify(at);
    if (seen.has(key)) continue;
    seen.add(key);
    for (const s of list(p.scenes))
      for (const o of s.outcomes) {
        const now = { ...at };
        const [first, ...others] = list(o.moves);
        const step = (m) => {
          const plot = m.slice(0, m.indexOf("."));
          const to = move.get(sure(m)).get(at[plot]);
          if (to) now[plot] = to.to;
          return to;
        };
        if (first && !step(first)) continue;
        // an end nobody moves to is where it may come to at any time: it is not told apart
        for (const m of others)
          if (!step(m) && !m.endsWith("?")) {
            const plot = m.slice(0, m.indexOf("."));
            say(
              `${s.id}.${o.event}.${m}.${at[plot]}`,
              `scene ${s.id}: ${o.event} can happen while ${plot} is ${at[plot]}, from where it has no ${m.slice(plot.length + 1)}: give it that move (what does it change there?), or write "${m}?" when it changes nothing for it there`,
            );
          }
        for (const m of list(o.moves))
          if (move.get(sure(m)).get(at[m.slice(0, m.indexOf("."))])) made.add(sure(m));
        played.add(`${s.id}.${o.event}`);
        if (o.then) {
          reached.add(o.then);
          for (const x of plots.values())
            if (!x.rests.includes(now[x.id]))
              say(
                `${o.then}.${x.id}.${now[x.id]}`,
                `the end ${o.then} (from ${s.id}, ${o.event}) leaves the plot ${x.id} at ${now[x.id]}: does it hear that all is over (a move of its own), or may it rest there?`,
              );
        } else queue.push(now);
      }
  }
  for (const m of move.keys())
    if (!made.has(m))
      out.push(
        `the move ${m} can never be made: no scene makes it, or never while its plot is there`,
      );
  for (const s of list(p.scenes))
    for (const o of s.outcomes)
      if (!played.has(`${s.id}.${o.event}`)) out.push(`scene ${s.id}: ${o.event} can never happen`);
  for (const e of ends) if (!reached.has(e)) out.push(`no scene leads to the end ${e}`);
  for (const x of plots.values())
    if (!x.life) out.push(`plot ${x.id}: lacks life, the process that lives it`);
  for (const s of list(p.scenes)) {
    const lives = new Set(
      s.outcomes.flatMap((o) =>
        list(o.moves).map((m) => plots.get(m.slice(0, m.indexOf(".")))?.life),
      ),
    );
    if (lives.size > 1 && !s.fact)
      out.push(
        `scene ${s.id}: storylines of ${[...lives].join(", ")} meet in it: name the fact that is written`,
      );
  }
  return out;
}
/** `plots.mjs contracts`: each scene is also a block: it needs data, its outcomes give data, and it says when it is done. */
export const sceneSeams = (p) =>
  seamProblems("scenes", {
    blocks: list(p.scenes).map((s) => ({
      ...s,
      description: s.says,
      outcome: s.says,
      src: "scene",
      exits: list(s.outcomes).map((o) => ({
        event: o.event,
        description: o.says,
        to: o.then,
        gives: o.gives,
      })),
    })),
    given: new Set(list(p.given)),
    cells: new Set(list(p.data)),
    ends: new Set(list(p.ends).map((e) => e.event)),
    start: p.start,
  });
/** `plots.mjs blocks`: the scenes are the blocks of the main process in contracts.json, by the same names and ways out. */
export function sceneBlocks(p, c) {
  const out = [];
  const main = list(c.processes)[0];
  const blocks = new Map(list(main?.blocks).map((b) => [b.id, b]));
  for (const s of list(p.scenes)) {
    const b = blocks.get(s.id);
    if (!b) {
      out.push(`the scene ${s.id} is no block of ${main?.name}`);
      continue;
    }
    blocks.delete(s.id);
    const exits = new Map(list(b.exits).map((e) => [e.event, e.to]));
    for (const o of list(s.outcomes)) {
      if (!exits.has(o.event)) out.push(`the block ${s.id} lacks the scene's outcome ${o.event}`);
      else if (exits.get(o.event) !== o.then)
        out.push(
          `${s.id}.${o.event} leads to ${o.then} in the scene and ${exits.get(o.event)} in the block`,
        );
      exits.delete(o.event);
    }
    for (const e of exits.keys()) out.push(`the scene ${s.id} lacks the block's exit ${e}`);
  }
  for (const b of blocks.keys()) out.push(`the block ${b} is no scene`);
  return out;
}
/** One storyline alone: `plots.mjs plot <id>`. Every state is reached and leads to a rest. */
export function plotAlone(x, roles) {
  const out = [];
  for (const f of ["id", "about", "starts"]) if (!x[f]) out.push(`lacks ${f}`);
  if (!list(x.moves).length || !list(x.rests).length) return [...out, "lacks moves or rests"];
  const to = new Map();
  for (const m of x.moves) {
    if (!roles.has(m.by)) out.push(`${m.event} is made by ${m.by}, no role`);
    if (!m.says) out.push(`${m.event} lacks says: when it is made and what holds then`);
    for (const f of [m.from].flat()) to.set(f, [...(to.get(f) ?? []), m.to]);
  }
  const from = (s, seen = new Set()) => {
    if (seen.has(s)) return seen;
    seen.add(s);
    for (const n of to.get(s) ?? []) from(n, seen);
    return seen;
  };
  const reached = from(x.starts);
  for (const s of new Set([...to.keys(), ...x.moves.map((m) => m.to)])) {
    if (!reached.has(s)) out.push(`no move leads to ${s}`);
    if (![...from(s)].some((r) => x.rests.includes(r))) out.push(`${s} never comes to rest`);
  }
  return out;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let said;
  try {
    const read = (f) => JSON.parse(readFileSync(f, "utf8"));
    const [what, id] = process.argv.slice(2);
    const p = read("plots.json");
    said =
      what === "plot"
        ? plotAlone(read(`plots/${id}.json`), new Set(p.roles.map((r) => r.id)))
        : [
            ...plotProblems(p),
            ...(what === "contracts" && !sideBySide(p) ? sceneSeams(p) : []),
            ...(what === "blocks" ? sceneBlocks(p, read("contracts.json")) : []),
          ];
  } catch (e) {
    said = [e.message];
  }
  console.log(
    said.length ? `${said.slice(0, 40).join("\n")}\nplots: ${said.length} problem(s)` : "plots: ok",
  );
  process.exit(said.length ? 1 : 0);
}
