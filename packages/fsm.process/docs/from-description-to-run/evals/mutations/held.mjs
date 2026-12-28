#!/usr/bin/env node
// held.mjs: model.json held to the scenes of plots.json. Each scene is a step or a phase of the main process under
// its own name, with its goal and criteria; routes leave it only where its outcomes lead; it reads from the others
// only what its contract needs; and nothing holds more than seven parts: a bigger scene has scenes inside.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const list = (x) => x ?? [];
const bare = (x) => x.replace(/\?$/, "");
export function heldProblems(p, m) {
  const out = [];
  const main = m.processes[0];
  const steps = new Map(main.steps.map((s) => [s.id, s]));
  const phases = new Map(list(main.phases).map((f) => [f.id, f]));
  const scenes = new Map(p.scenes.map((s) => [s.id, s]));
  const up = new Map();
  for (const f of phases.values()) for (const s of f.steps) up.set(s, f.id);
  const sceneOf = (id) => {
    for (let at = id; at; at = up.get(at)) if (scenes.has(at)) return at;
  };
  for (const s of scenes.values()) {
    const f = steps.get(s.id) ?? phases.get(s.id);
    if (!f)
      out.push(
        `the scene ${s.id} is no step or phase of ${main.name}: keep it, or change the scenes`,
      );
    else if (!f.goal || !list(f.acceptance).length)
      out.push(`${s.id}: lacks the scene's goal or acceptance`);
  }
  for (const id of steps.keys())
    if (!sceneOf(id))
      out.push(`the step ${id} plays in no scene: put it in one, or make it a scene`);
  for (const f of phases.values())
    if (f.steps.length > 7)
      out.push(
        `${f.id} holds ${f.steps.length} parts: split it into scenes inside, phases with a goal and criteria of their own`,
      );
  if (out.length) return out;
  const leads = new Map([...scenes.keys()].map((id) => [id, new Set()]));
  const wrote = new Map();
  for (const s of steps.values()) {
    const me = sceneOf(s.id);
    for (const w of list(s.writes)) wrote.set(w, (wrote.get(w) ?? new Set()).add(me));
    for (const [event, to] of Object.entries(s.next ?? {})) {
      const at = sceneOf(to) ?? to;
      if (at === me && to !== me) continue;
      if (at === me && steps.has(me)) continue;
      const allowed = list(scenes.get(me).outcomes).map((o) => o.then);
      if (!allowed.includes(at))
        out.push(
          `${s.id}: ${event} leaves ${me} for ${at}, where no outcome of the scene leads (${allowed.join(", ")})`,
        );
      leads.get(me).add(at);
    }
  }
  for (const r of list(main.stops))
    for (const s of list(r.steps))
      if (sceneOf(s)) leads.get(sceneOf(s)).add(sceneOf(r.next) ?? r.next);
  for (const s of scenes.values())
    for (const o of s.outcomes)
      if (o.then !== s.id && !leads.get(s.id).has(o.then))
        out.push(`${s.id}: no step takes the outcome ${o.event} to ${o.then}`);
  const seen = new Set();
  for (const s of steps.values()) {
    const me = sceneOf(s.id);
    const needs = new Set(list(scenes.get(me).needs).map(bare));
    for (const r of list(s.reads).map(bare)) {
      const from = [...(wrote.get(r) ?? [])].filter((x) => x !== me);
      if (from.length && !wrote.get(r).has(me) && !needs.has(r) && !seen.has(`${me}.${r}`)) {
        seen.add(`${me}.${r}`);
        out.push(
          `${me} reads ${r}, which ${from.join(" and ")} writes, and its contract does not need it: add it to the scene's needs (and to what ${from[0]} gives)`,
        );
      }
    }
  }
  return out;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let said;
  try {
    const read = (f) => JSON.parse(readFileSync(f, "utf8"));
    said = heldProblems(read("plots.json"), read("model.json"));
  } catch (e) {
    said = [e.message];
  }
  console.log(said.length ? `${said.join("\n")}\nheld: ${said.length} problem(s)` : "held: ok");
  process.exit(said.length ? 1 : 0);
}
