#!/usr/bin/env node
// alone.ts <block id> [<check-model.sh>]: one block as a process of its own (alone/<id>/model.json), checked when the script is
// given; run from the folder that holds contracts.json, source.md and blocks/. What the block needs comes from a first step that stands for all that went before; its exits are the ends;
// the processes it starts are black boxes that send each of their ends. The compiler and its paths then judge the block
// before anything is joined.
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { merged } from "./merged.ts";

// biome-ignore lint/suspicious/noExplicitAny: JSON
type Json = any;
const list = <T>(x: T[] | undefined): T[] => x ?? [];
/** The step that stands for what went before. */
export const GIVEN = "Given";

/** Every other value a cell that decides may arrive with, one at a time. */
function situations(cells: Json[]): Record<string, Json>[] {
  const first = Object.fromEntries(cells.map((c) => [c.name, c.example]));
  const more = cells.flatMap((c) => {
    const s = c.schema ?? {};
    const all = s.enum ?? (s.type === "boolean" ? [true, false] : []);
    return all.filter((v: Json) => v !== c.example).map((v: Json) => ({ ...first, [c.name]: v }));
  });
  return [first, ...more];
}

export function alone(given: Json, id: string, file: (p: string) => Json | undefined): Json {
  const contracts = structuredClone(given);
  const home = contracts.processes.find((p: Json) => p.blocks.some((b: Json) => b.id === id));
  if (!home) throw new Error(`no block ${id}`);
  const block = home.blocks.find((b: Json) => b.id === id);
  const params = new Set(list(home.parameters).map((p: Json) => p.name));
  const needs = block.needs.map((n: string) => ({
    name: n.replace(/\?$/, ""),
    late: n.endsWith("?"),
  }));
  const cell = new Map<string, Json>(list(home.cells).map((c: Json) => [c.name, c]));
  const come = needs.filter((n: Json) => !params.has(n.name) && cell.has(n.name));
  const without = come
    .filter((n: Json) => cell.get(n.name).example === undefined)
    .map((n: Json) => n.name);
  if (without.length)
    throw new Error(`${without.join(", ")}: no example in contracts.json: give the cell one`);
  const used = new Set([
    ...come.map((n: Json) => n.name),
    ...block.exits.flatMap((e: Json) => list(e.gives)),
  ]);
  const starts = new Set(list(block.starts));
  const m = merged(
    {
      ...contracts,
      questions: [],
      processes: [
        {
          // the block keeps its name: its criteria say it proves them
          name: `${id}Alone`,
          description: block.description,
          outcome: block.outcome,
          goal: block.goal,
          acceptance: block.acceptance,
          src: block.src,
          parameters: home.parameters,
          entities: home.entities,
          cells: list(home.cells).filter((c: Json) => used.has(c.name)),
          ends: block.exits.map((e: Json) => ({
            event: e.event,
            description: e.description,
            src: "(assumed) an exit of the scene",
          })),
          start: id,
          blocks: [{ ...block, exits: block.exits.map((e: Json) => ({ ...e, to: e.event })) }],
        },
      ],
    },
    file,
  );
  const p = m.processes[0];
  if (come.length) {
    const all = situations(come.map((n: Json) => cell.get(n.name)));
    const late = come.filter((n: Json) => n.late).map((n: Json) => n.name);
    const firm = come.filter((n: Json) => !n.late).map((n: Json) => n.name);
    const outcomes = all.map((example, i) => ({
      event: `given${i + 1}`,
      description: `The steps before handed over situation ${i + 1}.`,
      requires: Object.keys(example),
      example,
    }));
    if (late.length)
      outcomes.push({
        event: "givenLess",
        description: "The steps before handed over only what is always there.",
        requires: firm,
        example: Object.fromEntries(firm.map((n: string) => [n, cell.get(n).example])),
      });
    m.roles.push({
      id: "before",
      kind: "agent",
      description: "All that went before this scene.",
      tier: "small",
      effort: "low",
      src: "(assumed) stands for the scenes before",
    });
    p.steps.unshift({
      id: GIVEN,
      kind: "agent",
      role: "before",
      description: "Hand over what went before.",
      brief: "Hand over what the scenes before made.",
      outcome: "The cells this scene needs are written.",
      goal: "The scene can start.",
      acceptance: [{ says: "The cells are written.", by: GIVEN, src: "(assumed) \u2026" }],
      src: block.src,
      reads: [],
      writes: come.map((n: Json) => n.name),
      outcomes,
      next: Object.fromEntries([
        ...outcomes.map((o) => [o.event, p.start]),
        ["failed", "beforeStopped"],
      ]),
    });
    p.start = GIVEN;
    p.ends.push({
      event: "beforeStopped",
      description: "The steps before stopped.",
      src: "(assumed) stands for the scenes before",
    });
  }
  // a process it starts is a black box: one step that sends each of its ends
  for (const c of contracts.processes.filter((x: Json) => starts.has(x.name))) {
    const { blocks: _, start: __, ...rest } = c;
    m.processes.push({ ...rest, steps: [box(c)] });
  }
  return m;
}

function box(c: Json): Json {
  const gives = new Map<string, Json>(list(c.cells).map((x: Json) => [x.name, x]));
  const back = [...gives.keys()].filter((n) => gives.get(n).example !== undefined);
  return {
    id: `${c.name}Box`,
    kind: "agent",
    role: "before",
    description: c.description,
    brief: "Do the work this process promises.",
    outcome: c.outcome,
    src: c.src,
    reads: [],
    writes: back,
    outcomes: c.ends.map((e: Json) => ({
      event: e.event,
      description: e.description,
      requires: back,
      example: Object.fromEntries(back.map((n) => [n, gives.get(n).example])),
    })),
    next: Object.fromEntries(c.ends.map((e: Json) => [e.event, e.event])),
  };
}

/** What the stand-ins or the rest of the process answer for is none of the block's. */
export const own = (lines: string[]): string[] =>
  lines.filter(
    (l) =>
      l.startsWith("[") &&
      !/^\[(role-unused|fake-unread|acceptance-source|entity-\w+)\b/.test(l) &&
      !new RegExp(`^\\[[^\\]]*(/${GIVEN}\\b|Box\\b)`).test(l) &&
      !l.includes("beforeStopped"),
  );

if (import.meta.main) {
  const [id, check] = process.argv.slice(2);
  const read = (p: string) => JSON.parse(readFileSync(p, "utf8"));
  const at = join("alone", id);
  mkdirSync(at, { recursive: true });
  const m = alone(read("contracts.json"), id, (p) => (existsSync(p) ? read(p) : undefined));
  writeFileSync(join(at, "model.json"), `${JSON.stringify(m, null, 1)}\n`);
  copyFileSync("source.md", join(at, "source.md"));
  if (check) {
    const r = spawnSync("bash", [check, "model.json", "out"], { cwd: at, encoding: "utf8" });
    const lines = r.stdout.split("\n").filter(Boolean);
    const stopped = !lines.some((l) => /^model: (ok|\d+ finding)/.test(l));
    const found = stopped ? lines.filter((l) => !/^\[/.test(l)) : own(lines);
    console.log(found.length ? found.join("\n") : `scene ${id}: ok`);
    process.exit(found.length ? 1 : 0);
  }
}
