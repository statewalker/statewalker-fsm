#!/usr/bin/env node
// The seams between blocks, proven before any block has an inside.
//   seams.mjs contracts            contracts.json: the processes, their blocks and what passes between them
//   seams.mjs split <Block>        blocks/<Block>.split.json: the inner blocks of a block, against its contract
//   seams.mjs block <Block>        blocks/<Block>.json: the block's steps, against its contract
import { existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const bare = (x) => x.replace(/\?$/, "");
const list = (x) => x ?? [];

/** One layer: blocks with their contracts, what comes in (`given`), where it may leave to (`ends`). */
export function seamProblems(at, layer) {
  const { blocks, given, ends, cells } = layer;
  const out = [];
  const say = (id, text) => out.push(`${at}${id ? `/${id}` : ""}: ${text}`);
  if (!blocks?.length) return [`${at}: no blocks`];
  const by = new Map(blocks.map((b) => [b.id, b]));
  if (by.size < blocks.length) say("", "a block id is used twice");
  const known = new Set([...given, ...cells]);
  for (const b of blocks) {
    for (const f of ["id", "description", "outcome", "goal", "src"])
      if (!b[f]) say(b.id, `lacks ${f}`);
    if (!list(b.acceptance).length)
      say(b.id, "lacks acceptance: the facts that hold when it is done");
    if (!list(b.exits).length) say(b.id, "lacks exits");
    for (const n of list(b.needs))
      if (!known.has(bare(n))) say(b.id, `needs ${bare(n)}, which is no cell or parameter`);
    const names = new Set();
    for (const e of list(b.exits)) {
      if (names.has(e.event)) say(b.id, `two exits are named ${e.event}`);
      names.add(e.event);
      if (!e.description) say(b.id, `exit ${e.event} lacks a description (the fact that holds)`);
      if (!by.has(e.to) && !ends.has(e.to))
        say(b.id, `exit ${e.event} leads to ${e.to}, which is no block or end`);
      for (const g of list(e.gives))
        if (!cells.has(g)) say(b.id, `exit ${e.event} gives ${g}, which is no cell`);
    }
  }
  if (out.length) return out;
  // what every route into a block has given: the blocks around it are black boxes
  const start = layer.start ?? blocks[0].id;
  if (!by.has(start)) return [`${at}: start ${start} is no block`];
  const all = new Set([...given, ...cells]);
  const inn = new Map([[start, new Set(given)]]);
  for (let moved = true; moved; ) {
    moved = false;
    for (const b of blocks) {
      const has = inn.get(b.id);
      if (!has) continue;
      for (const e of b.exits) {
        if (!by.has(e.to)) continue;
        const next = new Set([...has, ...list(e.gives)]);
        const was = inn.get(e.to);
        const now = new Set([...(was ?? all)].filter((x) => next.has(x)));
        if (!was || now.size < was.size) {
          inn.set(e.to, now);
          moved = true;
        }
      }
    }
  }
  const reached = new Set();
  for (const b of blocks) {
    const has = inn.get(b.id);
    if (!has) {
      say(b.id, "no route reaches it");
      continue;
    }
    for (const n of list(b.needs))
      if (!n.endsWith("?") && !has.has(n))
        say(
          b.id,
          `needs ${n}, which some route into it has not given (give it before, or write "${n}?")`,
        );
    for (const e of b.exits) reached.add(e.to);
  }
  for (const e of ends.keys()) if (!reached.has(e)) say("", `no exit leads to the end ${e}`);
  const used = new Set([
    ...blocks.flatMap((b) => list(b.needs).map(bare)),
    ...[...ends.values()].flat(),
    ...(layer.wanted ?? []),
  ]);
  for (const b of blocks)
    for (const g of new Set(b.exits.flatMap((e) => list(e.gives))))
      if (!used.has(g))
        say(
          b.id,
          `gives ${g}, which no block needs and no end hands back: drop it from the contract (the block may keep it inside)`,
        );
  return out;
}

export const layerOf = (p) => ({
  blocks: p.blocks,
  start: p.start,
  given: new Set(list(p.parameters).map((x) => x.name)),
  cells: new Set(list(p.cells).map((c) => c.name)),
  ends: new Map(list(p.ends).map((e) => [e.event, list(e.outputs)])),
  wanted: list(p.exports).flatMap((x) => [x.name, x]),
});

export function contractProblems(c) {
  const out = [];
  if (!list(c.processes).length) return ["contracts: no processes"];
  const started = new Set();
  const ids = new Set();
  for (const p of c.processes) {
    if (!p.goal || !list(p.acceptance).length) out.push(`${p.name}: lacks goal or acceptance`);
    out.push(...seamProblems(p.name, layerOf(p)));
    for (const b of list(p.blocks)) {
      if (ids.has(b.id))
        out.push(
          `${p.name}/${b.id}: two blocks have this id (ids are unique over all processes here)`,
        );
      ids.add(b.id);
      for (const s of list(b.starts)) {
        started.add(s);
        if (!c.processes.some((x) => x.name === s))
          out.push(`${p.name}/${b.id}: starts ${s}, which is no process`);
      }
    }
  }
  for (const p of c.processes.slice(1))
    if (!started.has(p.name)) out.push(`${p.name}: no block starts it`);
  return out;
}

/** The contract a block's inside is held to, with what it may see of the rest. */
export const outerOf = (b, cells) => ({
  given: new Set(list(b.needs).map(bare)),
  gives: new Set(b.exits.flatMap((e) => list(e.gives))),
  exits: b.exits,
  cells,
});

export function splitProblems(b, split) {
  const o = outerOf(b);
  const ends = new Map(b.exits.map((e) => [e.event, list(e.gives)]));
  return seamProblems(b.id, {
    blocks: split.blocks,
    start: split.start,
    given: o.given,
    cells: new Set([...o.gives, ...o.given, ...list(split.cells).map((c) => c.name)]),
    ends,
  });
}

export function blockProblems(b, f) {
  const out = [];
  const say = (id, text) => out.push(`${b.id}${id ? `/${id}` : ""}: ${text}`);
  const o = outerOf(b);
  if (!list(f.steps).length) return [`${b.id}: no steps`];
  const own = new Set(list(f.cells).map((c) => c.name));
  const ids = new Set([...f.steps, ...list(f.phases)].map((s) => s.id));
  const exits = new Map(b.exits.map((e) => [e.event, e]));
  const left = new Set();
  for (const s of f.steps) {
    for (const r of list(s.reads))
      if (!o.given.has(bare(r)) && !o.gives.has(bare(r)) && !own.has(bare(r)))
        say(
          s.id,
          `reads ${bare(r)}, which the contract does not list as needed or given, and is no cell of the block`,
        );
    for (const w of list(s.writes))
      if (!o.gives.has(w) && !own.has(w))
        say(s.id, `writes ${w}, which the contract does not give and is no cell of the block`);
    for (const [event, to] of Object.entries(s.next ?? {})) {
      if (ids.has(to)) continue;
      const x = String(to).startsWith("exit:") ? exits.get(to.slice(5)) : undefined;
      if (!x)
        say(
          s.id,
          `${event} leads to ${to}: a step or phase of the block, or "exit:<event>" with an exit of the contract (${[...exits.keys()].join(", ")})`,
        );
      else left.add(x.event);
    }
  }
  for (const r of list(f.stops)) if (String(r.next).startsWith("exit:")) left.add(r.next.slice(5));
  for (const x of exits.keys()) if (!left.has(x)) say("", `no step takes the exit ${x}`);
  for (const c of own)
    if (o.gives.has(c) || o.given.has(c))
      say("", `declares ${c}, which the contract already holds: leave it out of cells`);
  return out;
}

const json = (p) => JSON.parse(readFileSync(p, "utf8"));
export function find(id) {
  for (const p of json("contracts.json").processes)
    for (const b of list(p.blocks)) if (b.id === id) return b;
  const seen = [];
  const { readdirSync } = process.getBuiltinModule("node:fs");
  for (const f of existsSync("blocks") ? readdirSync("blocks") : [])
    if (f.endsWith(".split.json")) seen.push(...list(json(`blocks/${f}`).blocks));
  return seen.find((b) => b.id === id);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what, id] = process.argv.slice(2);
  let said;
  try {
    if (what === "contracts") said = contractProblems(json("contracts.json"));
    else {
      const b = find(id);
      if (!b) throw new Error(`no block ${id}`);
      said =
        what === "split"
          ? splitProblems(b, json(`blocks/${id}.split.json`))
          : blockProblems(b, json(`blocks/${id}.json`));
    }
  } catch (e) {
    said = [e.message];
  }
  console.log(said.length ? `${said.join("\n")}\nseams: ${said.length} problem(s)` : "seams: ok");
  process.exit(said.length ? 1 : 0);
}
