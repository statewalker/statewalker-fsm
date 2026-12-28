// fz8: the checks the Detail child runs on its phase and Formalize's Merge and Validate run on the library: the
// events' lint (one fact per event, senders, ways out, ends; ported from the skill's scripts/mapping.mjs) and the
// validator's output. Moved here from triggers/formalize.ts so both processes' triggers share them.
export const REVISE = "revise";
export const CHECK_FAILED = "checkFailed";
/** v1.2: the mark of a data-scope warning (validate --strict's D or X warning) among the advisory problems. */
export const DATA_SCOPE = "data scope: ";
export const ENGINE_SENDERS = ["(check)", "(decision)", "(handler)", "(join)", "(clock)"];
export const ENGINE_EVENTS = ["failed", "childFailed", "timedOut"];
const OBSERVED_ON = ["entity", "clock", "measure", "actor", "system"];
const norm = (s: unknown) =>
  String(s ?? "")
    .replace(/\s+/g, " ")
    .trim();
const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);

export const unquoted = (t: string) => t.replace(/"[^"]*"|“[^”]*”/g, '""');
export const VERB =
  "(?:\\w+ed|left|gave|found|kept|wrote|said|made|took|chose|put|got|ran|told|saw|knew|built)";
// "or less", "or more", "or above", "or below" compare one value with a bound: one fact (fz7/s1: "1000 euros or less").
export const TWO_FACTS = new RegExp(
  `\\bor\\b(?! (?:less|more|above|below)\\b)|\\band (?!sent\\b)(?:(?:the|its|their|a|an|no) \\w+ )?${VERB}\\b`,
);
export const squash = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, "");
export const roleNames = (roles: any[]) =>
  new Set(
    roles
      .flatMap((r) => String(r?.name ?? "").split(/\s*[/,]\s*/))
      .map(squash)
      .filter(Boolean),
  );

/** "The <role> …" (not "The <role>'s …"): a role as the subject. */
export function roleSubject(fact: string, roles: Set<string>): boolean {
  const words =
    fact
      .match(/^The ((?:[A-Za-z-]+ ?){1,3})/)?.[1]
      ?.trim()
      .split(" ") ?? [];
  return words.some((_, i) => {
    const name = words.slice(0, i + 1).join(" ");
    return roles.has(squash(name)) && !fact.slice(4).startsWith(`${name}'`);
  });
}

// fz8: `chartStates`, the keys of the states the phase's chart holds beyond the model (a decision leaf, a stage's
// composite): events of theirs and routes to them are no fault.
export function eventProblems(model: any, events: any, chartStates: string[] = []): string[] {
  if (!events || !Array.isArray(events.events))
    return ["model/events.json is not { events: [{ state, event, fact, sender, to }] }"];
  const problems: string[] = [];
  const states = list(model?.states?.states);
  const ends = list(model?.states?.ends).map((e) => String(e?.name));
  const roles = list(model?.cast?.roles);
  const names = roleNames(roles);
  const ids = new Set([...states.map((s) => String(s.id)), ...chartStates.map(String)]);
  // fz8: a phase's slice of the model names the states of the other phases (elsewhere) and its exits: targets too.
  const beyond = new Set(
    [...list(model?.states?.elsewhere), ...list(model?.states?.exits)].map(String),
  );
  const evs = list(events.events);
  for (const e of evs) {
    const where = `${e?.state}.${e?.event}`;
    const fact = String(e?.fact ?? "");
    if (!ids.has(String(e?.state)))
      problems.push(`${where}: state ${e?.state} is not in the model`);
    if (!/^[a-z][A-Za-z0-9]*$/.test(String(e?.event ?? "")))
      problems.push(`${where}: an event name is camelCase`);
    if (!norm(fact)) {
      problems.push(`${where}: no fact`);
      continue;
    }
    const m = unquoted(fact).match(TWO_FACTS);
    // v1.1: wording heuristics are advisory (a stage may contest them; at its bound they go on to Verify).
    if (m)
      problems.push(
        `advisory: ${where} "${fact}" joins two facts ("${m[0]}"): one event per fact, or the fact they share`,
      );
    const sender = String(e?.sender ?? "");
    const isEngine = ENGINE_SENDERS.includes(sender);
    if (!isEngine && !names.has(squash(sender)))
      problems.push(
        `${where}: sender "${sender}" is neither a Cast role nor one of ${ENGINE_SENDERS.join(" ")}`,
      );
    if (isEngine && roleSubject(fact, names))
      problems.push(
        `advisory: ${where} "${fact}": sent by ${sender}, so its subject is not a role ("The check found …")`,
      );
    if (ENGINE_EVENTS.includes(String(e?.event)) && roleSubject(fact, names))
      problems.push(`${where}: an engine failure carries no domain wording`);
    const to = String(e?.to ?? "");
    if (
      !ids.has(to) &&
      !beyond.has(to) &&
      !ends.includes(to) &&
      !ENGINE_EVENTS.includes(to) &&
      to !== CHECK_FAILED
    )
      problems.push(`${where}: to "${to}" is neither a state nor an end of the model`);
  }
  for (const s of states) {
    const own = evs.filter((e) => String(e?.state) === String(s.id));
    if (!own.length) problems.push(`state ${s.id} has no way out`);
    if (
      s.kind === "person" &&
      !own.some(
        (e) =>
          /declin/i.test(String(e?.event)) ||
          /\.status\s*==\s*"declined"/.test(String(e?.when ?? "")),
      )
    )
      problems.push(`person's state ${s.id} has no decline event`);
    if (s.kind === "agent") {
      if (!own.some((e) => e?.event === REVISE))
        problems.push(`agent state ${s.id} has no revise event`);
      if (!own.some((e) => e?.event === "failed"))
        problems.push(`agent state ${s.id} has no failed event`);
    }
  }
  for (const end of ends)
    if (!evs.some((e) => String(e?.to) === end)) problems.push(`end ${end} is reached by no event`);
  // Each event's rule drafted for Chart: when (CEL) and set, except the engine's own events, a send-back's (rounds) and a clock's (a timer).
  for (const e of evs) {
    const where = `${e?.state}.${e?.event}`;
    const engine =
      [...ENGINE_EVENTS, REVISE, CHECK_FAILED].includes(String(e?.event)) ||
      e?.observedOn === "clock";
    if (!engine && !norm(e?.when))
      problems.push(
        `${where}: no when: draft the event's rule as a CEL condition (forms.<id>.value.<field>, outputs.<name>, vars.<name>, params.<name>)`,
      );
    if (
      e?.set !== undefined &&
      (typeof e.set !== "object" ||
        Array.isArray(e.set) ||
        Object.values(e.set).some((v) => typeof v !== "string"))
    )
      problems.push(`${where}: set is { "<variable>": "<CEL expression>" }`);
  }
  // An event is an observable fact of its own: where it is observed; a clock or a measure names what it measures and its threshold.
  for (const e of evs) {
    const where = `${e?.state}.${e?.event}`;
    if (!OBSERVED_ON.includes(e?.observedOn))
      problems.push(
        `${where}: observedOn is "${e?.observedOn ?? ""}", not one of ${OBSERVED_ON.join(", ")}`,
      );
    if (e?.observedOn === "clock" || e?.observedOn === "measure") {
      if (!norm(e?.measure?.of) || !norm(e?.measure?.threshold))
        problems.push(
          `${where}: a ${e.observedOn} event names what it measures and its threshold (measure: { of, threshold })`,
        );
      if (!["(clock)", "(check)"].includes(String(e?.sender)))
        problems.push(
          `${where}: a ${e.observedOn} event is sent by (clock) or (check), not "${e?.sender}"`,
        );
    }
  }
  return problems;
}

// v1 final (tables only): the library has no code, so the validator reports nothing at all: every leaf has its events
// table (P1 is a leaf without one), and an E1 (an expression that does not type-check) is the chart's own error. What
// the source says that the tables do not express is a departure in out/logs/residue.json, never a leaf left untabled.
export function chartProblems(validate: string, processes: unknown, residue: any): string[] {
  const problems: string[] = [];
  if (!validate.trim())
    return ["out/logs/validate.txt is empty: keep the validator's whole output there"];
  const names = list(processes).map(String);
  if (!names.length) problems.push("processes lists no process name");
  // v1.2 (v1/s4: "does not mention process X" on every round): the validator names the processes only on its valid:
  // line, which --strict leaves out when it warns; so the names are checked only where that line is.
  const validLine = /^valid:.*$/m.exec(validate)?.[0];
  for (const n of names) {
    if (!/^[A-Z][A-Za-z0-9]*$/.test(n)) problems.push(`process name ${n} is not PascalCase`);
    else if (validLine !== undefined && !new RegExp(`(^| |, )${n}([ ,/:]|$)`).test(validLine))
      problems.push(
        `out/logs/validate.txt does not mention process ${n}: validate out/processes after writing it`,
      );
  }
  if (!residue)
    problems.push(
      'out/logs/residue.json is missing or not JSON: write { "states": [] } when the tables express the whole source',
    );
  for (const line of validate.split("\n")) {
    if (/^error:/.test(line)) problems.push(`the validator stopped: ${line.slice(0, 160)}`);
    const m = /^(error|warning) (\S+)/.exec(line);
    if (!m) continue;
    // v1 final (data scopes): the validator runs --strict, one line each, kept whole enough to name every cell
    // (docs/data-scopes.md). v1.2 (ANALYSIS.md's first improvement; v1/s4 failed three rounds on them): a D or X
    // *warning* is advisory (DATA_SCOPE marks it for Validate's routing); a D or X error stays hard.
    if (/^[DX]\d/.test(m[2])) {
      const p = `${line.slice(0, 500)} (data scopes: group by shared data, declare each state's reads and writes, each child's imports and exports)`;
      problems.push(m[1] === "warning" ? `advisory: ${DATA_SCOPE}${p}` : p);
    } else
      problems.push(
        m[2] === "P1"
          ? `${line.slice(0, 200)}: give it an events table (no leaf is left to code); what a table cannot express is a departure in out/logs/residue.json, the leaf keeping its table`
          : line.slice(0, 200),
      );
  }
  return problems;
}

// v1.3 (v12/s3: ResolveItem was offered five events, of which its rules accepted two as claims): an agent state's
// event list is exactly what its rules accept from claims. The engine makes the `event` output's enum the table's
// events, so every claim a rule accepts (`outputs.event == "x"`) is an event of the table, every table event a rule
// reads the claim for is claimed by some rule, and a declared enum lists exactly the claims.
const claimsOf = (when: unknown): string[] => {
  const w = String(when ?? "");
  const out = [...w.matchAll(/outputs\.event\s*==\s*["']([^"']+)["']/g)].map((m) => m[1]);
  for (const m of w.matchAll(/outputs\.event\s+in\s*\[([^\]]*)\]/g))
    out.push(...[...m[1].matchAll(/["']([^"']+)["']/g)].map((x) => x[1]));
  return out;
};
export type AgentLeaf = {
  proc?: string;
  state: string;
  agent: boolean;
  table: { event?: string; when?: unknown }[] | null;
  eventEnum?: string[];
};
export function agentEventProblems(leaves: AgentLeaf[]): string[] {
  const problems: string[] = [];
  for (const l of leaves) {
    if (!l?.agent || !Array.isArray(l.table)) continue;
    const where = `${l.proc ? `processes/${l.proc}/process.fsm.json: ` : ""}agent state ${l.state}`;
    const events = [...new Set(l.table.map((r) => String(r?.event ?? "")).filter(Boolean))];
    const claims = [...new Set(l.table.flatMap((r) => claimsOf(r?.when)))];
    if (!claims.length) continue;
    for (const c of claims.filter((c) => !events.includes(c)))
      problems.push(
        `${where}: a rule accepts the claim "${c}", which is no event of its table, so the agent is never offered it (the engine's enum is the table's events): claim an event of the table`,
      );
    const unclaimed = events.filter(
      (e) =>
        !claims.includes(e) &&
        l.table!.filter((r) => r?.event === e).every((r) => claimsOf(r?.when).length > 0),
    );
    if (unclaimed.length)
      problems.push(
        `advisory: ${where}: its event list offers ${unclaimed.map((e) => `"${e}"`).join(", ")}, which no rule accepts as a claim (claims: ${claims.join(", ")}): the agent may return it and be sent back; make the list exactly the claims: claim each in its own rule (outputs.event == "<event>"), or decide it from data with a rule that reads no claim (an event fired on another claim, as acceptedAsIs on sendBack, may stand: contest it with that reason)`,
      );
    if (
      Array.isArray(l.eventEnum) &&
      JSON.stringify([...l.eventEnum].map(String).sort()) !== JSON.stringify([...claims].sort())
    )
      problems.push(
        `${where}: its \`event\` enum (${l.eventEnum.join(", ")}) is not the events its rules accept from claims (${claims.join(", ")}): list exactly those`,
      );
  }
  return problems;
}
