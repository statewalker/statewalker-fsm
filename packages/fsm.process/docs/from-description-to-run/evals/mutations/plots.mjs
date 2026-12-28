#!/usr/bin/env node
// plots.mjs: plots.json, the storylines of a process and the scenes that move them, played in every order.
//   { roles, plots: [{ id, about, starts, moves: [{ event, from, to, by }], rests }],
//     scenes: [{ id, on, says, outcomes: [{ event, says, moves: ["plot.event"], then }] }], start, ends }
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { seamProblems } from "./seams.mjs";

const list = (x) => x ?? [];
export function plotProblems(p) {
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
      if (!scenes.has(o.then) && !ends.has(o.then))
        out.push(`scene ${s.id}: ${o.event} leads to ${o.then}, no scene or end`);
      if (!o.says) out.push(`scene ${s.id}: ${o.event} lacks says (the fact that holds)`);
      for (const m of list(o.moves)) {
        const at = move.get(m);
        if (!at) out.push(`scene ${s.id}: ${o.event} makes the move ${m}, which no plot has`);
        else
          for (const by of new Set([...at.values()].map((x) => x.by)))
            if (!list(s.on).includes(by))
              out.push(`scene ${s.id}: ${m} is made by ${by}, who is not on stage`);
      }
    }
  }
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
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let said;
  try {
    const p = JSON.parse(readFileSync("plots.json", "utf8"));
    said = [...plotProblems(p), ...(process.argv[2] === "contracts" ? sceneSeams(p) : [])];
  } catch (e) {
    said = [e.message];
  }
  console.log(
    said.length ? `${said.slice(0, 40).join("\n")}\nplots: ${said.length} problem(s)` : "plots: ok",
  );
  process.exit(said.length ? 1 : 0);
}
