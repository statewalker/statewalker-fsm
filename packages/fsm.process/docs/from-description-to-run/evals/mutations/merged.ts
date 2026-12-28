// biome-ignore lint/suspicious/noExplicitAny: JSON
type Json = any;

/** The model the contracts and the blocks' insides make: a block of several steps is a phase, of one step that step. */
export function merged(contracts: Json, file: (p: string) => Json | undefined): Json {
  const roles = new Map<string, Json>(contracts.roles.map((r: Json) => [r.id, r]));
  const more: Json[] = [];
  // a criterion says a block proves it: the step that takes the block's exit does
  const proofs = new Map<string, Map<string, string>>();
  const processes = contracts.processes.map((p: Json) => {
    const { blocks, start, ...rest } = p;
    const cells = [...(p.cells ?? [])];
    const steps: Json[] = [];
    const phases: Json[] = [];
    const loops: Json[] = [];
    const stops: Json[] = [];
    // where a block is entered: the block itself, or its only step
    const entry = new Map<string, string>();
    /** Puts the block's inside in; `out` tells where each of its exits leads. Returns the id that stands for it. */
    const put = (b: Json, out: (event: string) => string): string => {
      const split = file(`blocks/${b.id}.split.json`);
      const f = file(`blocks/${b.id}.json`);
      const phase = {
        id: b.id,
        description: b.description,
        outcome: b.outcome,
        goal: b.goal,
        acceptance: b.acceptance,
        src: b.src,
      };
      if (!f && split) {
        cells.push(...(split.cells ?? []));
        const inner = new Set(split.blocks.map((x: Json) => x.id));
        const ids = split.blocks.map((x: Json) =>
          put(x, (event) => {
            const to = x.exits.find((e: Json) => e.event === event)?.to ?? event;
            return inner.has(to) ? to : out(to);
          }),
        );
        phases.push({ ...phase, steps: ids });
        entry.set(b.id, b.id);
        const mine = new Map<string, string>();
        for (const x of split.blocks)
          for (const e of x.exits) {
            const by = proofs.get(x.id)?.get(e.event);
            if (by && !inner.has(e.to)) mine.set(e.to, by);
          }
        proofs.set(b.id, mine);
        return b.id;
      }
      if (!f) throw new Error(`the block ${b.id} was not written`);
      cells.push(...(f.cells ?? []));
      for (const r of f.roles ?? []) if (!roles.has(r.id)) roles.set(r.id, r);
      more.push(...(f.assumptions ?? []));
      const mine = new Map<string, string>();
      for (const x of f.steps)
        for (const [event, at] of Object.entries<string>(x.next ?? {}))
          if (at.startsWith("exit:") && !mine.has(at.slice(5)))
            mine.set(at.slice(5), `${x.id}.${event}`);
      proofs.set(b.id, mine);
      const to = (x: string) => (x.startsWith("exit:") ? out(x.slice(5)) : x);
      for (const s of f.steps)
        steps.push({
          ...s,
          next: Object.fromEntries(
            Object.entries<string>(s.next ?? {}).map(([e, x]) => [e, to(x)]),
          ),
        });
      loops.push(...(f.loops ?? []));
      stops.push(
        ...(f.stops ?? []).map((r: Json) => ({
          ...r,
          steps: r.steps ?? f.steps.filter((s: Json) => s.kind === "agent").map((s: Json) => s.id),
          next: to(r.next),
        })),
      );
      const nested = new Set((f.phases ?? []).flatMap((x: Json) => x.steps));
      const top = [
        ...f.steps.map((s: Json) => s.id),
        ...(f.phases ?? []).map((x: Json) => x.id),
      ].filter((x) => !nested.has(x));
      phases.push(...(f.phases ?? []));
      if (f.steps.length === 1) {
        const s = steps.at(-1);
        s.goal ??= b.goal;
        s.acceptance ??= b.acceptance;
        entry.set(b.id, s.id);
        return s.id;
      }
      // the phase is entered at its first member: the one that holds the block's first step
      const holds = (id: string): boolean =>
        id === f.steps[0].id ||
        (f.phases ?? []).some((x: Json) => x.id === id && x.steps.some(holds));
      phases.push({ ...phase, steps: [...top.filter(holds), ...top.filter((x) => !holds(x))] });
      entry.set(b.id, b.id);
      return b.id;
    };
    for (const b of blocks)
      put(b, (event) => b.exits.find((e: Json) => e.event === event)?.to ?? event);
    const real = (x: string) => entry.get(x) ?? x;
    for (const s of steps)
      s.next = Object.fromEntries(Object.entries<string>(s.next).map(([e, x]) => [e, real(x)]));
    for (const r of stops) r.next = real(r.next);
    for (const ph of phases) ph.steps = ph.steps.map(real);
    const named = new Set<string>();
    return {
      ...rest,
      cells: cells.filter((c) => !named.has(c.name) && named.add(c.name)),
      start: real(start ?? blocks[0].id),
      steps,
      ...(phases.length ? { phases } : {}),
      ...(loops.length ? { loops } : {}),
      ...(stops.length ? { stops } : {}),
    };
  });
  const proven = (at: Json) => {
    for (const c of at.acceptance ?? []) {
      const [, before = "", name, , event] = /^(\w+\/)?(\w+)(\.(\w+))?$/.exec(c.by) ?? [];
      const exits = proofs.get(name);
      if (!exits?.size || processes.some((p: Json) => p.steps.some((x: Json) => x.id === name)))
        continue;
      const by = (event && exits.get(event)) || [...exits.values()][0];
      c.by = before + (event ? by : by.split(".")[0]);
    }
  };
  for (const p of processes) for (const at of [p, ...(p.phases ?? []), ...p.steps]) proven(at);
  return {
    ...contracts,
    assumptions: [...(contracts.assumptions ?? []), ...more],
    roles: [...roles.values()],
    processes,
  };
}
