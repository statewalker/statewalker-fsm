// Joins the scenes, each written by itself, into plots.json and contracts.json. A storyline runs through the scenes
// that move it: its pieces are put together by its name, and what does not meet is told by the checks that follow.
const list = (x) => x ?? [];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** `bill`: plots.json as begun (roles, plots with their first and last states, scenes, ends); `base`: contracts.json without the main process's blocks; `parts`: each scene's own file by its id. */
export function stitched(bill, base, parts) {
  const notes = [];
  const plots = new Map(bill.plots.map((p) => [p.id, { ...p, moves: [] }]));
  const cells = new Map();
  const roles = new Map(bill.roles.map((r) => [r.id, r]));
  const by = new Map();
  const scenes = [];
  const blocks = [];
  for (const s of bill.scenes) {
    const part = parts[s.id];
    if (!part) {
      notes.push(`the scene ${s.id} was not written`);
      scenes.push(s);
      continue;
    }
    for (const r of list(part.roles)) if (!roles.has(r.id)) roles.set(r.id, r);
    for (const p of list(part.plots)) {
      if (plots.has(p.id)) continue;
      plots.set(p.id, { ...p, moves: [] });
      notes.push(`the storyline ${p.id} was found in the scene ${s.id}: do others move it too?`);
    }
    const outcomes = part.outcomes ?? s.outcomes;
    for (const o of outcomes)
      for (const m of list(o.moves)) {
        const p = plots.get(m.plot);
        if (!p) {
          notes.push(`${s.id}.${o.event} moves ${m.plot}, which is no storyline`);
          continue;
        }
        for (const from of [m.from].flat()) {
          const key = `${m.plot}.${m.event}.${from}`;
          const was = by.get(key);
          if (was && was.to !== m.to)
            notes.push(
              `${m.plot}.${m.event} from ${from} leads to ${was.to} in ${was.scene} and to ${m.to} in ${s.id}`,
            );
          if (was) continue;
          by.set(key, { to: m.to, scene: s.id });
          p.moves.push({ event: m.event, from, to: m.to, by: m.by });
        }
      }
    scenes.push({
      ...s,
      on: [...new Set([...s.on, ...list(part.on)])],
      outcomes: outcomes.map((o) => ({
        event: o.event,
        says: o.says,
        // biome-ignore lint/suspicious/noThenProperty: the word the scenes use
        then: o.then,
        moves: [...new Set(list(o.moves).map((m) => `${m.plot}.${m.event}`))],
      })),
    });
    for (const c of list(part.cells)) {
      const was = cells.get(c.name);
      if (was && !same(was.cell.schema ?? was.cell.type, c.schema ?? c.type))
        notes.push(`${c.name} is declared differently in ${was.scene} and ${s.id}`);
      if (!was) cells.set(c.name, { cell: c, scene: s.id });
    }
    const { id: _, exits: __, ...block } = part.block ?? {};
    blocks.push({
      id: s.id,
      description: s.says,
      outcome: s.says,
      src: s.src,
      ...block,
      exits: outcomes.map((o) => ({
        event: o.event,
        description: o.says,
        to: o.then,
        gives: list(o.gives),
      })),
    });
  }
  for (const p of plots.values()) {
    const left = new Set([p.starts, ...p.moves.map((m) => m.to)]);
    for (const from of new Set(p.moves.map((m) => m.from)))
      if (!left.has(from)) {
        const at = [...by].find(([k]) => k.startsWith(`${p.id}.`) && k.endsWith(`.${from}`));
        notes.push(
          `${at?.[1].scene} finds ${p.id} ${from}, but no scene leaves it so (they leave it ${[...left].join(", ")})`,
        );
      }
  }
  const [main, ...rest] = base.processes;
  const had = new Set(list(main.cells).map((c) => c.name));
  return {
    notes,
    plots: { ...bill, roles: [...roles.values()], plots: [...plots.values()], scenes },
    contracts: {
      ...base,
      processes: [
        {
          ...main,
          start: bill.start,
          cells: [
            ...list(main.cells),
            ...[...cells.values()].map((x) => x.cell).filter((c) => !had.has(c.name)),
          ],
          blocks,
        },
        ...rest,
      ],
    },
  };
}
