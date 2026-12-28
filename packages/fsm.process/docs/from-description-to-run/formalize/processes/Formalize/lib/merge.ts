// fz8 (top-down): the plan's check, the phases' slices and the merge of the phases' fragments, as pure functions.
// The handlers (Slice, Merge) and the triggers (Plan, Merge, Validate) import them; so does the hand trial's script
// (node strips the types). Ported from the study's tools (scratchpad hier/q2/tools: merge.mjs, slice.mjs, lib.mjs).
// No I/O here: every function takes texts and objects and returns texts and objects.

export type Seam = { kind: string; phase: string; detail: string };
export type Files = Record<string, string>;

const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const norm = (v: unknown) =>
  String(v ?? "")
    .replace(/\s+/g, " ")
    .trim();
const parse = (t: string | undefined): any => {
  if (!t?.trim()) return undefined;
  try {
    return JSON.parse(t);
  } catch {
    return undefined;
  }
};
export const ENGINE_EXITS = ["failed", "checkFailed", "timedOut", "childFailed"];
const PASCAL = /^[A-Z][A-Za-z0-9]*$/;
const CAMEL = /^[a-z][A-Za-z0-9]*$/;

// --- the plan

/** The phases of a plan, `id` (or the study's `key`) as their name. */
export const phasesOf = (plan: any): any[] =>
  list(plan?.phases).map((p) => ({ ...p, id: String(p?.id ?? p?.key ?? "") }));
const variablesOf = (plan: any): any[] => list(plan?.contracts?.variables ?? plan?.variables);
const parametersOf = (plan: any): any[] => list(plan?.contracts?.parameters ?? plan?.parameters);
const typeOf = (schema: any) =>
  schema && typeof schema === "object"
    ? (schema.type ?? (schema.enum ? "enum" : schema.properties ? "object" : undefined))
    : undefined;

/**
 * The plan's check (Plan's trigger): every workflow has a purpose and a driver; every lifecycle has a driver (a
 * workflow or phase that drives it) or is marked data (`becomes: "data"`), and each transition of a driven one names
 * the phase that drives it or `outside`; every phase has a purpose, an outcome, exits and its contracts (inputs and
 * outputs, each a parameter or a variable with a type); every model state is in exactly one phase; every exit is
 * routed; one phase is allowed (the library is that phase).
 */
export function planProblems(plan: any, model: any): string[] {
  if (!plan || typeof plan !== "object") return ["model/plan.json is missing or not JSON"];
  const problems: string[] = [];
  if (!PASCAL.test(String(plan.process ?? "")))
    problems.push(`process "${plan.process ?? ""}" is not a PascalCase name`);
  for (const k of ["description", "outcome"])
    if (!norm(plan[k])) problems.push(`the plan has no ${k}`);
  const phases = phasesOf(plan);
  if (!phases.length)
    problems.push("phases is empty: one phase at least (one phase when the library is small)");
  const ids = new Set<string>();
  for (const p of phases) {
    if (!PASCAL.test(p.id)) problems.push(`phase id "${p.id}" is not PascalCase`);
    if (ids.has(p.id)) problems.push(`phase ${p.id} is listed twice`);
    ids.add(p.id);
  }
  // Workflows and lifecycles: what drives what.
  const drivers = new Set([
    ...list(plan.workflows).map((w) => String(w?.key ?? w?.name ?? "")),
    ...ids,
  ]);
  for (const w of list(plan.workflows)) {
    const k = String(w?.key ?? w?.name ?? "");
    if (!norm(w?.purpose)) problems.push(`workflow ${k} has no purpose`);
    if (!norm(w?.driver)) problems.push(`workflow ${k} has no driver (the role that moves it on)`);
    if (!list(w?.ends).length) problems.push(`workflow ${k} has no ends`);
  }
  for (const l of list(plan.lifecycles)) {
    const k = String(l?.key ?? l?.name ?? "");
    const data = l?.becomes === "data";
    if (!list(l?.states).length) problems.push(`lifecycle ${k} lists no states`);
    if (!data && !norm(l?.driver))
      problems.push(
        `lifecycle ${k} has no driver: name the workflow or phase whose steps make its transitions, or mark it data ("becomes": "data": the run only reads and writes it)`,
      );
    else if (!data && !drivers.has(String(l.driver)))
      problems.push(
        `lifecycle ${k}'s driver ${l.driver} is neither a workflow nor a phase of the plan`,
      );
    if (l?.becomes === "tracked" && !norm(l?.variable))
      problems.push(
        `lifecycle ${k} becomes tracked but names no variable: give it "variable", the variable its driving steps write (or, when its transitions are the workflow's own route, drop it: that workflow is the lifecycle)`,
      );
    if (!data)
      for (const t of list(l?.transitions))
        if (!norm(t?.drivenBy?.phase) && !norm(t?.outside))
          problems.push(
            `lifecycle ${k}'s transition ${t?.from} → ${t?.to} names no phase that drives it (drivenBy.phase) and is not outside`,
          );
        else if (norm(t?.drivenBy?.phase) && !ids.has(String(t.drivenBy.phase)))
          problems.push(
            `lifecycle ${k}'s transition ${t?.from} → ${t?.to} is driven by ${t.drivenBy.phase}, not a phase`,
          );
  }
  // Phases: purpose, outcome, exits, contracts.
  const params = new Set(parametersOf(plan).map((x) => String(x?.name)));
  const vars = new Map(variablesOf(plan).map((v) => [String(v?.name), v]));
  const ends = new Set(list(plan.ends).map((e) => String(e?.name)));
  const outputsBy = new Map<string, string[]>();
  for (const p of phases)
    for (const o of list(p.outputs))
      outputsBy.set(String(o), [...(outputsBy.get(String(o)) ?? []), p.id]);
  for (const p of phases) {
    if (!norm(p.purpose)) problems.push(`phase ${p.id} has no purpose`);
    if (!norm(p.outcome)) problems.push(`phase ${p.id} has no outcome`);
    if (!list(p.exits).length) problems.push(`phase ${p.id} has no exits`);
    if (!Array.isArray(p.inputs) || !Array.isArray(p.outputs))
      problems.push(
        `phase ${p.id} has no contracts: inputs and outputs are lists of names ([] when none)`,
      );
    for (const e of list(p.exits)) {
      if (!CAMEL.test(String(e?.event ?? "")))
        problems.push(`phase ${p.id}'s exit "${e?.event}" is not a camelCase event`);
      if (ENGINE_EXITS.includes(String(e?.event)))
        problems.push(`phase ${p.id}'s exit ${e?.event} is the engine's: leave it out`);
      const routed = list(plan.transitions).some((t) => t?.[0] === p.id && t?.[1] === e?.event);
      if (!routed) problems.push(`phase ${p.id}'s exit ${e?.event} is routed by no transition`);
    }
    for (const name of list(p.inputs).map(String)) {
      if (params.has(name)) continue;
      const v = vars.get(name);
      if (!v)
        problems.push(
          `phase ${p.id} reads ${name}, which is neither a parameter nor a variable of the contracts`,
        );
      else if (!typeOf(v.schema)) problems.push(`variable ${name} has no type (schema.type)`);
      if (!(outputsBy.get(name) ?? []).some((x) => x !== p.id))
        problems.push(`phase ${p.id} reads ${name}, which no other phase hands on (outputs)`);
    }
    for (const name of list(p.outputs).map(String)) {
      const v = vars.get(name);
      if (!v)
        problems.push(`phase ${p.id} hands on ${name}, which is not a variable of the contracts`);
      else if (!typeOf(v.schema)) problems.push(`variable ${name} has no type (schema.type)`);
    }
  }
  // Transitions: the entry, every target a phase or an end.
  if (!list(plan.transitions).some((t) => t?.[0] === "" && ids.has(String(t?.[2]))))
    problems.push('transitions has no entry ["", "*", "<first phase>"]');
  for (const t of list(plan.transitions)) {
    if (!Array.isArray(t) || t.length !== 3) {
      problems.push(`transition ${JSON.stringify(t)} is not [from, event, to]`);
      continue;
    }
    if (t[0] !== "" && !ids.has(String(t[0])))
      problems.push(`transition ${JSON.stringify(t)} leaves ${t[0]}, not a phase`);
    if (t[2] !== "" && !ids.has(String(t[2])))
      problems.push(`transition ${JSON.stringify(t)} enters ${t[2]}, not a phase`);
    if (
      t[2] === "" &&
      t[0] !== "" &&
      !ends.has(String(t[1])) &&
      !ENGINE_EXITS.includes(String(t[1]))
    )
      problems.push(
        `transition ${JSON.stringify(t)} ends the run on ${t[1]}, which ends does not list`,
      );
  }
  // Every model state in exactly one phase (the slices are cut by them).
  const states = list(model?.states?.states).map((s) => String(s?.id));
  for (const s of states) {
    const n = phases.filter((p) => list(p.states).map(String).includes(s)).length;
    if (n !== 1)
      problems.push(
        n
          ? `state ${s} is in ${n} phases: give it to one`
          : `state ${s} of the model is in no phase's states`,
      );
  }
  for (const p of phases)
    for (const s of list(p.states).map(String))
      if (states.length && !states.includes(s))
        problems.push(`phase ${p.id} lists ${s}, not a state of the model`);
  for (const s of list(plan.seams)) {
    const touches = [s?.from, s?.to].filter((x) => x !== undefined).map(String);
    if (!norm(s?.what)) problems.push(`a seam has no what: ${JSON.stringify(s).slice(0, 80)}`);
    for (const t of touches)
      if (!ids.has(t) && !list(plan.lifecycles).some((l) => String(l?.key) === t))
        problems.push(
          `seam ${norm(s?.what).slice(0, 40)} names ${t}, neither a phase nor a lifecycle`,
        );
  }
  return problems;
}

// --- the slices

/** The source lines (`<n>| text` in source.lines.md) a phase's ranges cover, numbered as in the whole. */
export function excerpt(sourceLines: string, ranges: any[]): string {
  const keep = (n: number) =>
    list(ranges).some((r) => Array.isArray(r) && n >= Number(r[0]) && n <= Number(r[1] ?? r[0]));
  const out = sourceLines.split("\n").filter((l) => {
    const m = /^\s*(\d+)[|:]/.exec(l);
    return m && keep(Number(m[1]));
  });
  return `${out.join("\n")}\n`;
}

/** The model cut down to one phase: its states, the ends its exits reach, the loops inside it; roles, data, outside and answers whole (small). */
export function modelSlice(model: any, plan: any, phaseId: string): any {
  const p = phasesOf(plan).find((x) => x.id === phaseId);
  const ids = new Set(list(p?.states).map(String));
  const one = phasesOf(plan).length === 1;
  const st = model?.states ?? {};
  const states = list(st.states).filter((s) => one || ids.has(String(s?.id)));
  const ends = list(st.ends).filter(
    (e) =>
      one ||
      states.some((s) => list(s?.next).some((n) => String(n?.to) === String(e?.name))) ||
      list(p?.exits).some((x) => String(x?.event) === String(e?.name)),
  );
  const loops = list(st.loops).filter(
    (l) => one || (ids.has(String(l?.from)) && ids.has(String(l?.back))),
  );
  const elsewhere = one
    ? []
    : list(st.states)
        .map((s) => String(s?.id))
        .filter((id) => !ids.has(id));
  const exits = one ? [] : list(p?.exits).map((x) => String(x?.event));
  return { ...model, states: { ...st, states, ends, loops, ...(one ? {} : { elsewhere, exits }) } };
}

/** What the phase's detail call is told of the plan beyond its own entry: its contract variables with their types, the parameters, the roles, the seams touching it, its siblings' purposes and exits. */
export function contextOf(plan: any, phaseId: string): any {
  const p = phasesOf(plan).find((x) => x.id === phaseId);
  const names = new Set([...list(p?.inputs), ...list(p?.outputs)].map(String));
  return {
    phase: p,
    onePhase: phasesOf(plan).length === 1,
    variables: variablesOf(plan).filter((v) => names.has(String(v?.name))),
    parameters: parametersOf(plan),
    roles: list(plan?.roles),
    lifecycles: list(plan?.lifecycles).filter(
      (l) =>
        l?.becomes === "data" ||
        list(l?.transitions).some((t) => String(t?.drivenBy?.phase) === phaseId) ||
        String(l?.driver) === phaseId,
    ),
    seams: list(plan?.seams).filter(
      (s) => String(s?.from) === phaseId || String(s?.to) === phaseId,
    ),
    entries: list(plan?.transitions)
      .filter((t) => t?.[2] === phaseId)
      .map((t) => ({ from: t[0] || "(start)", event: t[1] })),
    siblings: phasesOf(plan)
      .filter((o) => o.id !== phaseId)
      .map((o) => ({ id: o.id, purpose: o.purpose, exits: o.exits })),
  };
}

/**
 * A decline row per person's state of the slice with none (fz7's Events seeding, now per phase): where the state's
 * declined next goes, else where the model's other declines go.
 */
export function seededDeclines(model: any): any[] {
  const states = list(model?.states?.states);
  const ends = list(model?.states?.ends).map((e: any) => String(e?.name));
  const declining = (when: unknown) => /declin/i.test(String(when ?? ""));
  const anywhere = states
    .flatMap((s: any) => list(s?.next))
    .find((n: any) => declining(n?.when))?.to;
  const rows: any[] = [];
  for (const s of states) {
    if (s?.kind !== "person") continue;
    const to = list(s?.next).find((n: any) => declining(n?.when))?.to ?? anywhere;
    if (
      !to ||
      (!ends.includes(String(to)) && !states.some((x: any) => String(x?.id) === String(to)))
    )
      continue;
    const ask = String(s.id).charAt(0).toLowerCase() + String(s.id).slice(1);
    rows.push({
      state: String(s.id),
      event: "declined",
      fact: `The ${String(s?.role ?? "person")} declined the form.`,
      sender: String(s?.role ?? ""),
      observedOn: "actor",
      to: String(to),
      when: `forms.${ask}.status == "declined"`,
      seeded: true,
    });
  }
  return rows;
}

// --- the fragments and the merge

const allStates = (s: any, out: any[] = []): any[] => {
  if (!s || typeof s !== "object") return out;
  out.push(s);
  for (const x of list(s.states)) allStates(x, out);
  return out;
};
/** Exits of a composite: the events its children send to "". */
export const exitsOf = (c: any): string[] => [
  ...new Set(
    list(c?.transitions)
      .filter((t) => t?.[2] === "" && t?.[0] !== "")
      .map((t) => String(t[1])),
  ),
];
/** What a composite reads from outside (vars.<name> not written inside it) and what it writes. */
export function contractOf(c: any): { reads: string[]; writes: string[] } {
  const written = new Set<string>();
  const read = new Set<string>();
  for (const s of allStates(c)) {
    for (const v of list(s?.outputs?.variables)) written.add(String(v?.name));
    if (Array.isArray(s?.events))
      for (const r of s.events) for (const k of Object.keys(r?.set ?? {})) written.add(k);
    if (s?.spawn?.into) written.add(String(s.spawn.into));
    for (const v of list(s?.inputs?.variables)) read.add(String(v?.name));
  }
  for (const m of JSON.stringify(c ?? {}).matchAll(/vars\.([A-Za-z_][A-Za-z0-9_]*)/g))
    read.add(m[1]);
  written.delete("event");
  return { reads: [...read].filter((v) => !written.has(v) && v !== "event"), writes: [...written] };
}

export type Fragment = { files: Files; round?: number };
export type Merged = {
  files: Files; // out/processes/**, out/logs/residue.json, model/events.json
  processes: string[];
  seams: Seam[];
  stateToPhase: Record<string, string>;
  notes: Record<string, string>;
  /** v1.2: the cells the merge declared, `<composite path>: <variable>`. */
  declaredCells?: string[];
};

/**
 * The library from the plan and the phases' fragments. Each fragment's files (its Detail child's): `phase.json`
 * (`{ constants?, parameters?, state }`, the phase as one composite), `events.json` (`{ events }`), `residue.json`
 * (`{ states }`), `prompts/<State>.md`, `children/<Name>/{process.fsm.json, process.json, prompts/…}` (child processes
 * the phase spawns), `notes.md`. With one phase the phase is the library: its composite becomes the root.
 * The seams: keys, constants, roles, schemas, exits and entries against the plan, the contracts (every input a phase
 * reads produced on every route that reaches it), the plan's event seams, and every end reached by some event.
 */
export function mergeLibrary(
  plan: any,
  fragments: Record<string, Fragment | undefined>,
  model?: any,
): Merged {
  const seams: Seam[] = [];
  const seam = (kind: string, phase: string, detail: string) => seams.push({ kind, phase, detail });
  const phases = phasesOf(plan);
  const one = phases.length === 1;
  const name = String(plan?.process ?? "Process");
  const files: Files = {};
  const stateToPhase: Record<string, string> = {};
  const notes: Record<string, string> = {};
  const constants: Record<string, unknown> = { ...(plan?.constants ?? {}) };
  const parameters: Record<string, any> = {};
  for (const x of parametersOf(plan))
    parameters[String(x.name)] = {
      ...(x.schema ?? {}),
      description: x.description ?? String(x.name),
      ...(x.default !== undefined ? { default: x.default } : {}),
    };
  const roles = new Set<string>(list(plan?.roles).map(String));
  const schemas: Record<string, { t: string; phase: string }> = {};
  const residue: any[] = [];
  const events: any[] = [];
  const states: any[] = [];
  const writes: Record<string, Set<string>> = {};
  const childNames: Record<string, string> = {};
  for (const p of phases) {
    const f = fragments[p.id]?.files;
    if (!f) {
      seam("missing", p.id, "the phase has no fragment");
      continue;
    }
    const frag = parse(f["phase.json"]);
    const c = frag?.state;
    if (!c || typeof c !== "object") {
      seam("missing", p.id, "phase.json has no state");
      continue;
    }
    if (!one && c.key !== p.id)
      seam("key", p.id, `the composite's key is ${c.key}, not the phase id ${p.id}`);
    if (norm(f["notes.md"])) notes[p.id] = String(f["notes.md"]);
    for (const [k, v] of Object.entries(frag.constants ?? {})) {
      if (k in constants && JSON.stringify(constants[k]) !== JSON.stringify(v))
        seam("constant", p.id, `constant ${k} differs from another phase's`);
      constants[k] = v;
    }
    for (const [k, v] of Object.entries(frag.parameters ?? {})) parameters[k] ??= v;
    for (const s of allStates(c)) {
      const key = String(s.key);
      if (s !== c || !one) {
        if (stateToPhase[key])
          seam(
            "duplicateKey",
            p.id,
            stateToPhase[key] !== p.id
              ? `state ${key} is also in phase ${stateToPhase[key]}`
              : `state key ${key} appears twice in the phase`,
          );
        stateToPhase[key] ??= p.id;
      }
      for (const r of list(s.roles).map(String)) {
        if (list(plan?.roles).length && !list(plan.roles).map(String).includes(r))
          seam("role", p.id, `${key}: role ${r} is not one of the plan's roles`);
        roles.add(r);
      }
      for (const v of list(s?.outputs?.variables)) {
        const t = v?.schema ? JSON.stringify(typeOf(v.schema) ?? "") : "";
        if (!t || v?.name === "event") continue;
        const was = schemas[String(v.name)];
        if (was && was.t !== t && was.phase !== p.id)
          seam("schema", p.id, `${v.name} is ${t} here, ${was.t} in ${was.phase}`);
        schemas[String(v.name)] ??= { t, phase: p.id };
      }
    }
    writes[p.id] = new Set(contractOf(c).writes);
    states.push(c);
    // Prompts, child processes, residue, events.
    for (const [path, text] of Object.entries(f)) {
      const pr = /^prompts\/([^/]+\.md)$/.exec(path);
      if (pr) files[`out/processes/${name}/prompts/${pr[1]}`] = text;
      const ch = /^children\/([A-Z][A-Za-z0-9]*)\/(.+)$/.exec(path);
      if (ch && !ch[2].includes("..")) {
        if (childNames[ch[1]] && childNames[ch[1]] !== p.id)
          seam(
            "duplicateProcess",
            p.id,
            `child process ${ch[1]} is also written by ${childNames[ch[1]]}`,
          );
        childNames[ch[1]] ??= p.id;
        files[`out/processes/${ch[1]}/${ch[2]}`] = text;
        if (/^process\.fsm\.json$/.test(ch[2]))
          for (const s of allStates(parse(text))) stateToPhase[`${ch[1]}/${s?.key}`] ??= p.id;
      }
    }
    for (const r of list(parse(f["residue.json"])?.states))
      residue.push({ process: r?.process ?? name, ...r });
    for (const e of list(parse(f["events.json"])?.events)) events.push({ ...e, phase: p.id });
    if (!one) {
      // Exits and entries against the plan.
      const ex = exitsOf(c);
      const planned = list(p.exits).map((e) => String(e?.event));
      for (const e of planned)
        if (!ex.includes(e))
          seam("exitMissing", p.id, `the plan's exit ${e} leaves no state of the phase`);
      for (const e of ex)
        if (!planned.includes(e) && !ENGINE_EXITS.includes(e))
          seam(
            "exitExtra",
            p.id,
            `exit ${e} is not one of the plan's exits (${planned.join(", ")})`,
          );
      const entries = list(c.transitions)
        .filter((t) => t?.[0] === "")
        .map((t) => String(t[1]));
      if (!entries.length) seam("entry", p.id, 'the composite has no entry ["", "*", "<first>"]');
      for (const t of list(plan?.transitions).filter((t) => t?.[2] === p.id && t?.[0] !== ""))
        if (!entries.includes("*") && !entries.includes(String(t[1])))
          seam("entry", p.id, `the plan enters it on ${t[1]} from ${t[0]}, which no entry takes`);
    }
  }
  // v1 final (fz8/s1): a tracked lifecycle is a variable its driving steps write (its `variable`); one no driving
  // phase writes is tracked by nothing.
  for (const l of list(plan?.lifecycles).filter((x) => x?.becomes === "tracked")) {
    const v = String(l?.variable ?? "");
    const driving = [
      ...new Set([
        ...list(l?.transitions).map((x) => String(x?.drivenBy?.phase ?? "")),
        String(l?.driver ?? ""),
      ]),
    ].filter((id) => writes[id]);
    const at = driving[0] ?? phases[0]?.id ?? "";
    if (!v) continue; // planProblems refuses a tracked lifecycle without its variable
    if (!driving.some((id) => writes[id].has(v)))
      seam(
        "lifecycleUnwritten",
        at,
        `lifecycle ${l?.key ?? l?.entity} is tracked in ${v}, which no state of its driving phases (${driving.join(", ") || "none"}) writes: set ${v} on the rule of each step that moves it`,
      );
  }
  // Contracts: what each phase reads from outside it, against its plan inputs and against every route reaching it.
  if (!one) {
    const params = new Set(Object.keys(parameters));
    for (const p of phases) {
      const c = states.find((s) => s.key === p.id);
      if (!c) continue;
      const reads = contractOf(c).reads.filter((v) => !params.has(v));
      for (const v of reads) {
        const by = Object.entries(writes)
          .filter(([id, w]) => id !== p.id && w.has(v))
          .map(([id]) => id);
        if (!list(p.inputs).map(String).includes(v))
          seam(
            "inputUnplanned",
            p.id,
            `reads ${v}, not among its inputs${by.length ? ` (${by.join(", ")} write it)` : ""}`,
          );
        if (!by.length) seam("inputUnproduced", p.id, `reads ${v}, which no other phase writes`);
      }
      for (const v of list(p.outputs).map(String))
        if (!writes[p.id]?.has(v))
          seam("outputMissing", p.id, `hands on ${v}, which no state of the phase writes`);
    }
    for (const s of routeSeams(plan, writes, params)) seams.push(s);
    // The plan's event seams: the exit exists and is routed to that phase.
    for (const s of list(plan?.seams).filter(
      (x) => norm(x?.event) && phases.some((p) => p.id === String(x?.from)),
    )) {
      const from = String(s.from);
      if (!writes[from]) continue;
      const c = states.find((x) => x.key === from);
      if (!exitsOf(c).includes(String(s.event)))
        seam(
          "eventSeam",
          from,
          `the seam "${norm(s.what).slice(0, 60)}" needs exit ${s.event}, which the phase does not send`,
        );
    }
  }
  // Every end of the model reached by some event of some phase.
  for (const end of list(model?.states?.ends).map((e: any) => String(e?.name)))
    if (events.length && !events.some((e) => String(e?.to) === end)) {
      const at = phases.filter(
        (p) =>
          list(p.exits).some((x) => String(x?.event) === end) ||
          list(plan?.transitions).some((t) => t?.[0] === p.id && t?.[1] === end),
      );
      for (const p of at.length ? at : phases)
        seam("endUnreached", p.id, `end ${end} is reached by no event of the phase's events.json`);
    }
  // The root.
  let root: any;
  if (one) {
    const c = states[0] ?? { key: name, transitions: [], states: [] };
    root = {
      ...c,
      key: name,
      description: c.description ?? plan?.description,
      outcome: c.outcome ?? plan?.outcome,
      roles: [...new Set([...list(c.roles).map(String), ...roles])],
      ...(c.agent || plan?.agent ? { agent: { ...(plan?.agent ?? {}), ...(c.agent ?? {}) } } : {}),
      ...(Object.keys(constants).length ? { constants } : {}),
    };
  } else {
    const transitions = list(plan?.transitions).map((t) => [...t]);
    for (const c of states)
      for (const e of exitsOf(c))
        if (ENGINE_EXITS.includes(e) && !transitions.some((t) => t[0] === c.key && t[1] === e))
          transitions.push([c.key, e, ""]);
    root = {
      key: name,
      description: plan?.description,
      outcome: plan?.outcome,
      roles: [...roles],
      ...(plan?.agent ? { agent: plan.agent } : {}),
      ...(rootOutputs(plan, states, transitions)
        ? { outputs: rootOutputs(plan, states, transitions) }
        : {}),
      ...(Object.keys(constants).length ? { constants } : {}),
      transitions,
      states,
    };
  }
  // v1.2 (v1/s4: D1 on the root, which no Detail child writes): every cell two or more states share is declared at
  // their nearest common parent: the plan's crossing variables at the root (with their schemas and descriptions), a
  // composite's own shared cells in its cells. Only where nothing on the way up declares it already.
  const described = new Map<string, any>(variablesOf(plan).map((v) => [String(v?.name), v]));
  const declaredCells = declareSharedCells(root, new Set(Object.keys(parameters)), described);
  files[`out/processes/${name}/process.fsm.json`] = `${JSON.stringify(root, null, 2)}\n`;
  files[`out/processes/${name}/process.json`] =
    `${JSON.stringify({ name, version: 1, description: root.description, parameters: { type: "object", properties: parameters } }, null, 2)}\n`;
  files["out/logs/residue.json"] = `${JSON.stringify({ states: residue }, null, 2)}\n`;
  files["model/events.json"] = `${JSON.stringify({ events }, null, 2)}\n`;
  // A model state a phase holds in the plan but its fragment does not name (a lifecycle's rest state) still belongs
  // to that phase: a fault naming it goes there, not to every phase.
  for (const p of phases) for (const s of list(p.states)) stateToPhase[String(s)] ??= p.id;
  return {
    files,
    processes: [name, ...Object.keys(childNames)],
    seams,
    stateToPhase,
    notes,
    declaredCells,
  };
}

// --- v1.2: data scopes as the validator reads them (src/definitions/scopes.ts), enough for D1 and D5 on variables.

const EXPRESSION_FREE = new Set([
  "description",
  "outcome",
  "states",
  "transitions",
  "inputs",
  "outputs",
  "cells",
  "agent",
  "roles",
  "key",
]);
/** The variables one leaf reads and writes: declared inputs and outputs, a rule's `set`, a spawn's `into`, and every
 * `vars.<name>` its expressions and form texts name (descriptions and outcomes left out, as the analysis leaves them). */
export function leafAccess(s: any): {
  reads: Set<string>;
  writes: Set<string>;
  declared: Set<string>;
} {
  const reads = new Set<string>();
  const writes = new Set<string>();
  // A parameter a leaf declares among its inputs is a cell of its own to the validator (an import, counted in D5).
  const declared = new Set<string>(
    [...list(s?.inputs?.variables), ...list(s?.outputs?.variables)].map((v: any) =>
      String(v?.name),
    ),
  );
  for (const v of list(s?.inputs?.variables)) reads.add(String(v?.name));
  for (const v of list(s?.outputs?.variables)) writes.add(String(v?.name));
  for (const r of Array.isArray(s?.events) ? s.events : [])
    for (const k of Object.keys(r?.set ?? {})) writes.add(k);
  if (s?.spawn?.into) writes.add(String(s.spawn.into));
  const exprs = Object.fromEntries(
    Object.entries(s ?? {}).filter(([k]) => !EXPRESSION_FREE.has(k)),
  );
  for (const m of JSON.stringify(exprs).matchAll(/vars\.([A-Za-z_][A-Za-z0-9_]*)/g))
    reads.add(m[1]);
  for (const set of [reads, writes]) set.delete("event");
  return { reads, writes, declared };
}
type LeafAt = { path: string[]; reads: Set<string>; writes: Set<string>; declared: Set<string> };
function leavesWithPaths(s: any, path: string[] = [], out: LeafAt[] = []): LeafAt[] {
  const here = [...path, String(s?.key)];
  if (list(s?.states).length) for (const c of list(s.states)) leavesWithPaths(c, here, out);
  else out.push({ path: here, ...leafAccess(s) });
  return out;
}
const declares = (s: any, v: string) =>
  ["cells", "inputs", "outputs"].some((side) =>
    list(s?.[side]?.variables).some((x: any) => String(x?.name) === v),
  );
/** Each variable's users (leaf paths) and the path of their nearest common parent (the validator's scope). */
function variableScopes(
  root: any,
  params: Set<string>,
): Map<string, { users: string[][]; scope: string[] }> {
  const users = new Map<string, string[][]>();
  for (const l of leavesWithPaths(root))
    for (const v of new Set([...l.reads, ...l.writes]))
      if (!params.has(v)) users.set(v, [...(users.get(v) ?? []), l.path]);
  const out = new Map<string, { users: string[][]; scope: string[] }>();
  for (const [v, ps] of users) {
    if (ps.length < 2) continue;
    const parents = ps.map((p) => p.slice(0, -1));
    const scope: string[] = [];
    for (let i = 0; parents.every((p) => p[i] !== undefined && p[i] === parents[0][i]); i++)
      scope.push(parents[0][i]);
    out.set(v, { users: ps, scope: scope.length ? scope : [String(root?.key)] });
  }
  return out;
}
/**
 * Declares in a composite's `cells` every variable two or more of its leaves share and nothing on its path up declares
 * (D1): at the root, the plan's crossing variables with their schemas and descriptions. Changes `root` in place;
 * returns what it declared (`<path>: <variable>`).
 */
export function declareSharedCells(
  root: any,
  params: Set<string>,
  described: Map<string, any> = new Map(),
): string[] {
  const added: string[] = [];
  const byPath = (path: string[]) => {
    let s = root;
    for (const k of path.slice(1)) s = list(s?.states).find((x: any) => String(x?.key) === k);
    return s;
  };
  const writerSpec = (v: string) => {
    for (const l of allStates(root))
      for (const o of list(l?.outputs?.variables))
        if (String(o?.name) === v && (o?.description || o?.schema)) return o;
    return undefined;
  };
  for (const [v, { users, scope }] of [...variableScopes(root, params)].sort(([a], [b]) =>
    a < b ? -1 : 1,
  )) {
    const chain = scope.map((_, i) => byPath(scope.slice(0, i + 1)));
    const at = chain[chain.length - 1];
    if (!at || !list(at.states).length || chain.some((s) => declares(s, v))) continue;
    const given = described.get(v) ?? writerSpec(v);
    const leaves = [...new Set(users.map((p) => p[p.length - 1]))];
    const spec = {
      name: v,
      description: norm(given?.description) || `Shared by ${leaves.join(", ")}.`,
      ...(given?.schema ? { schema: given.schema } : {}),
    };
    at.cells = { ...(at.cells ?? {}), variables: [...list(at.cells?.variables), spec] };
    added.push(`${scope.join("/")}: ${v}`);
  }
  return added;
}
/**
 * Whether a composite holding exactly these leaves would fail D5 (validator: it shares no cell and some cross it, or
 * at least 4 cross it and more than twice what it shares). `all` is every leaf of the library.
 */
export function wouldFailD5(
  inside: LeafAt[],
  all: LeafAt[],
  params: Set<string>,
): { fails: boolean; shared: string[]; crossing: string[] } {
  const ids = new Set(inside.map((l) => l.path.join("/")));
  const counted = (l: LeafAt, v: string) =>
    (l.reads.has(v) || l.writes.has(v)) && (!params.has(v) || l.declared.has(v));
  const vars = new Set(
    inside.flatMap((l) => [...l.reads, ...l.writes].filter((v) => counted(l, v))),
  );
  const shared: string[] = [];
  const crossing: string[] = [];
  for (const v of vars) {
    const users = all.filter((l) => counted(l, v));
    const outside = users.some((l) => !ids.has(l.path.join("/")));
    if (outside) crossing.push(v);
    else if (users.length >= 2) shared.push(v);
  }
  const fails =
    (!shared.length && crossing.length > 0) ||
    (crossing.length >= 4 && crossing.length > 2 * shared.length);
  return { fails, shared, crossing };
}

/**
 * Inputs produced on every route: a forward data flow over the plan's top-level transitions. IN(P) is what every
 * route into P has produced (the intersection over P's predecessors of their OUT), OUT(P) = IN(P) ∪ writes(P). A
 * phase reading a variable outside IN(P) (and not a parameter) gets a seam naming a route that skips the producer.
 */
export function routeSeams(
  plan: any,
  writes: Record<string, Set<string>>,
  params: Set<string>,
): Seam[] {
  const phases = phasesOf(plan);
  const ids = phases.map((p) => p.id);
  const all = new Set(Object.values(writes).flatMap((w) => [...w]));
  const preds: Record<string, string[]> = Object.fromEntries(ids.map((i) => [i, [] as string[]]));
  for (const t of list(plan?.transitions))
    if (ids.includes(String(t?.[2]))) preds[String(t[2])].push(String(t[0]));
  const IN: Record<string, Set<string>> = Object.fromEntries(ids.map((i) => [i, new Set(all)]));
  const OUT = (i: string) => new Set([...(IN[i] ?? []), ...(writes[i] ?? [])]);
  for (let changed = true, n = 0; changed && n < 50; n++) {
    changed = false;
    for (const i of ids) {
      const ps = preds[i];
      const sets = ps.map((p) => (p === "" ? new Set<string>() : OUT(p)));
      const next = sets.length
        ? new Set([...sets[0]].filter((v) => sets.every((s) => s.has(v))))
        : new Set<string>();
      if (next.size !== IN[i].size || [...next].some((v) => !IN[i].has(v))) {
        IN[i] = next;
        changed = true;
      }
    }
  }
  const out: Seam[] = [];
  for (const p of phases)
    for (const v of list(p.inputs).map(String)) {
      if (params.has(v) || IN[p.id]?.has(v)) continue;
      const skip = preds[p.id].filter((q) => q === "" || !OUT(q).has(v));
      out.push({
        kind: "route",
        phase: p.id,
        detail: `reads ${v}, which the route from ${skip.map((q) => q || "the start").join(", ")} reaches without producing`,
      });
    }
  return out;
}

/** The phases a text names, by the states it names (`<State>` as a word, or `<Process>/<State>`); none named: []. */
export function phasesNamed(text: string, stateToPhase: Record<string, string>): string[] {
  const out = new Set<string>();
  for (const [key, phase] of Object.entries(stateToPhase)) {
    const k = key.split("/").pop() ?? key;
    if (new RegExp(`(^|[^A-Za-z0-9])${k.replace(/[^A-Za-z0-9_]/g, "")}([^A-Za-z0-9]|$)`).test(text))
      out.add(phase);
  }
  return [...out];
}

/** Faults by phase: each problem goes to the phases it names, the unnamed ones to every phase. */
export function faultsByPhase(
  problems: string[],
  stateToPhase: Record<string, string>,
  phaseIds: string[],
): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const pr of problems) {
    const named = phasesNamed(pr, stateToPhase).filter((p) => phaseIds.includes(p));
    for (const p of named.length ? named : phaseIds) (out[p] ??= []).push(pr);
  }
  return out;
}

/**
 * The root's outputs (fz6/s5: a root declaring none): the plan's `outputs` when it gives them, else what the phases
 * ending the run hand up (their composites' outputs), each optional, since an end may leave it unwritten.
 */
function rootOutputs(plan: any, states: any[], transitions: any[][]): any {
  const given = plan?.outputs;
  if (given && (list(given.variables).length || list(given.files).length)) return given;
  const ending = new Set(
    transitions
      .filter((t) => t[2] === "" && !ENGINE_EXITS.includes(String(t[1])))
      .map((t) => String(t[0])),
  );
  const variables = new Map<string, any>();
  const files = new Map<string, any>();
  for (const c of states) {
    if (!ending.has(String(c?.key))) continue;
    for (const v of list(c?.outputs?.variables))
      if (v?.name) variables.set(String(v.name), { ...v, required: false });
    for (const f of list(c?.outputs?.files))
      if (f?.path) files.set(String(f.path), { ...f, required: false });
  }
  if (!variables.size && !files.size) return undefined;
  return {
    ...(variables.size ? { variables: [...variables.values()] } : {}),
    ...(files.size ? { files: [...files.values()] } : {}),
  };
}

/**
 * fz8 (fz6/s5: eight leaves, no composite, the root declaring no outputs); v1 final (data scopes): a stage of two or
 * more states that share cells (the plan's `shares`) is a composite; a stage sharing none stays flat. Each phase's `stages` (`{ name, states }`) with two or more states must
 * sit inside one composite of the phase's fragment that holds no state of another stage, the phase's own composite
 * counting when the stage is the whole phase (with one phase: the root, when the stage is the whole library).
 */
export function stageSeams(plan: any, fragments: Record<string, Fragment | undefined>): Seam[] {
  const out: Seam[] = [];
  const phases = phasesOf(plan);
  // v1.2 (v1/s4: stageFlat demanded the composite D5 then refused, three rounds): a stage whose composite would fail
  // D5 (what crosses it outweighs what it shares) is no fault when flat; it is not asked for.
  const params = new Set([
    ...parametersOf(plan).map((x) => String(x?.name)),
    ...phases.flatMap((p) =>
      Object.keys(parse(fragments[p.id]?.files?.["phase.json"])?.parameters ?? {}),
    ),
  ]);
  const all = phases.flatMap((p) => {
    const c = parse(fragments[p.id]?.files?.["phase.json"])?.state;
    return c ? leavesWithPaths(c) : [];
  });
  for (const p of phases) {
    const c = parse(fragments[p.id]?.files?.["phase.json"])?.state;
    if (!c) continue;
    const stages = list(p.stages).filter(
      (s) => list(s?.states).length >= 2 && list(s?.shares).length > 0,
    );
    const leavesOf = (s: any): string[] =>
      list(s?.states).length ? list(s.states).flatMap(leavesOf) : [String(s?.key)];
    const composites = allStates(c).filter((s) => list(s?.states).length);
    for (const st of stages) {
      const want = list(st.states).map(String);
      const others = new Set(
        stages.filter((x) => x !== st).flatMap((x) => list(x.states).map(String)),
      );
      const fits = composites.some((k) => {
        const leaves = leavesOf(k);
        if (k === c && !leaves.every((l) => want.includes(l))) return false; // the phase itself: only a stage that is the whole phase
        return want.every((w) => leaves.includes(w)) && !leaves.some((l) => others.has(l));
      });
      const inside = all.filter((l) => want.some((w) => l.path.includes(w)));
      if (!fits && wouldFailD5(inside, all, params).fails) continue;
      if (!fits)
        out.push({
          kind: "stageFlat",
          phase: p.id,
          detail: `the source's stage "${norm(st.name)}" maps to ${want.join(", ")}, which share ${list(st.shares).join(", ")} and no composite of the phase groups alone: make the stage a composite declaring them in its cells, with a description, an outcome and the outputs its leaves write`,
        });
    }
  }
  return out;
}
