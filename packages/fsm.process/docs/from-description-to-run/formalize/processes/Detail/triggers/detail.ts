// Detail's triggers: the phase's check (its events' lint over its slice of the model, its contract against the plan,
// the harness's validator output against its residue), bounded like every agent stage.
import { observe } from "@statewalker/fsm.process/triggers";
import {
  agentEventProblems,
  chartProblems,
  DATA_SCOPE,
  ENGINE_EVENTS,
  eventProblems,
} from "../lib/checks.ts";

const ENGINE_EXITS = [...ENGINE_EVENTS, "checkFailed"];
const exitsOf = (c: any): string[] => [
  ...new Set(
    list(c?.transitions)
      .filter((t) => t?.[2] === "" && t?.[0] !== "")
      .map((t) => String(t[1])),
  ),
];

const text = (v: unknown): string =>
  typeof v === "string"
    ? v
    : v && typeof v === "object" && "content" in (v as any)
      ? String((v as any).content)
      : "";
const json = (v: unknown): any => {
  if (v && typeof v === "object" && !("content" in (v as any))) return v;
  const t = text(v).trim();
  if (!t) return undefined;
  try {
    return JSON.parse(t);
  } catch {
    return undefined;
  }
};
const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const brief = (problems: string[]) =>
  problems.length > 8 ? [...problems.slice(0, 8), `and ${problems.length - 8} more`] : problems;
function bounded(problems: string[], tries: unknown, ok: string) {
  if (!problems.length) return { event: ok, assign: { tries: 0 } };
  const n = Number(tries ?? 0) + 1;
  // v1.1: advisory problems alone at the bound go on (the parent's Validate records them for Verify and RESULT.md).
  if (n >= 3 && problems.every((p) => p.startsWith("advisory: ")))
    return { event: ok, assign: { tries: 0 } };
  const reason = `Check: ${brief(problems).join("; ")}.`;
  return n >= 3
    ? { event: "checkFailed", facts: { reason } }
    : { event: "revise", facts: { reason }, assign: { tries: n } };
}

export const Prepare = observe({ watch: ["var:given"] }, (d) =>
  Array.isArray(d.get("var:given")) ? "prepared" : undefined,
);

// Every state key of the phase's fragment (its composites and leaves).
function keysOf(fragment: any): string[] {
  const out: string[] = [];
  const walk = (s: any) => {
    if (s?.key) out.push(String(s.key));
    for (const k of Array.isArray(s?.states) ? s.states : []) walk(k);
  };
  walk(fragment?.state ?? fragment);
  return out;
}
/** The phase against its contract: one composite keyed by the phase (the root's state with one phase), its exits the plan's. */
function phaseProblems(frag: any, context: any): string[] {
  const c = frag?.state;
  if (!c || typeof c !== "object")
    return ['phase.json has no state: write { "state": <the phase as one composite> }'];
  const problems: string[] = [];
  const p = context?.phase ?? {};
  if (!list(c.states).length)
    problems.push(
      `phase.json's state ${c.key} has no states: the phase is a composite of its stages`,
    );
  if (!list(c.transitions).some((t) => t?.[0] === ""))
    problems.push(`phase.json's state ${c.key} has no entry ["", "*", "<first>"]`);
  if (!context?.onePhase) {
    if (c.key !== p.id)
      problems.push(`phase.json's state is keyed ${c.key}, not the phase's id ${p.id}`);
    const exits = exitsOf(c);
    const planned = list(p.exits).map((e) => String(e?.event));
    for (const e of planned)
      if (!exits.includes(e))
        problems.push(`the plan's exit ${e} leaves no state of ${p.id}: add [<leaf>, "${e}", ""]`);
    for (const e of exits)
      if (!planned.includes(e) && !ENGINE_EXITS.includes(e))
        problems.push(
          `${p.id} leaves on ${e}, which is not one of the plan's exits (${planned.join(", ")}): keep to them, and say in notes.md where the source needs another`,
        );
  }
  return problems;
}

// v1.3 (v12/s3: ResolveItem offered five events, two claimable): the phase's agent leaves, for agentEventProblems.
function agentLeaves(fragment: any) {
  const out: { state: string; agent: boolean; table: any[] | null; eventEnum?: string[] }[] = [];
  const walk = (s: any) => {
    const kids = list(s?.states);
    if (!kids.length && s?.agent) {
      const ev = list(s?.outputs?.variables).find((v: any) => v?.name === "event");
      out.push({
        state: String(s.key),
        agent: true,
        table: Array.isArray(s?.events) ? s.events : null,
        ...(Array.isArray(ev?.schema?.enum) ? { eventEnum: ev.schema.enum.map(String) } : {}),
      });
    }
    kids.forEach(walk);
  };
  walk(fragment?.state ?? fragment);
  return out;
}
// v1.3 (v12/s4: SpecSource, a composite hiding nothing, left as an advisory): a D5 on a composite inside the phase
// is this phase's to fix before it is published, with the fix named; a D5 on the phase itself is the plan's.
function innerD5(validate: string, harness: string, onePhase: boolean): string[] {
  const out: string[] = [];
  for (const line of validate.split("\n")) {
    const m = /^warning D5 (\S+) (\S+):/.exec(line);
    if (!m) continue;
    const depth = m[2].split("/").length;
    if (m[1] !== harness || depth < (onePhase ? 2 : 3)) continue;
    const composite = m[2].split("/").pop();
    out.push(
      `${line.slice(0, 400)}: flatten ${composite} into its parent (its states take its place), or declare in ${composite}'s cells the cells its children share; draw a composite only where what its states share inside outweighs what crosses it`,
    );
  }
  return out;
}
export const WritePhase = observe(
  {
    watch: [
      "file:/phase.json",
      "file:/events.json",
      "file:/residue.json",
      "file:/logs/validate.txt",
      "file:/model/model.json",
      "file:/context.json",
      "file:/plan.json",
      "var:written",
      "var:tries",
    ],
  },
  (d) => {
    const context = json(d.get("file:/context.json"));
    const plan = json(d.get("file:/plan.json"));
    const frag = json(d.get("file:/phase.json"));
    const residue = json(d.get("file:/residue.json"));
    const harness = context?.onePhase
      ? String(plan?.process ?? "")
      : `${context?.phase?.id ?? ""}Alone`;
    // The residue names the library's process; the harness validates it under its own name.
    const local = residue
      ? {
          states: list(residue.states).map((r) => ({
            ...r,
            process: r?.process === plan?.process ? harness : r?.process,
          })),
        }
      : residue;
    const children = list(d.get("var:written"))
      .map(String)
      .flatMap((p) => /^\/?children\/([A-Z][A-Za-z0-9]*)\/process\.fsm\.json$/.exec(p)?.[1] ?? []);
    const problems = [
      ...phaseProblems(frag, context),
      ...eventProblems(
        json(d.get("file:/model/model.json")),
        json(d.get("file:/events.json")),
        keysOf(json(d.get("file:/phase.json"))),
      ).map((p) => p.replace(/^model\/events\.json/, "events.json")),
      // v1.2: a data-scope warning is advisory, and the harness's root is no composite of the library: the merged
      // library's Validate routes them (Merge declares the crossing cells, Plan regroups a phase).
      ...chartProblems(text(d.get("file:/logs/validate.txt")), [harness, ...children], local)
        .filter((p) => !p.startsWith(`advisory: ${DATA_SCOPE}`))
        .map((p) =>
          p
            .replace(/out\/logs\/validate\.txt/g, "logs/validate.txt")
            .replace(/out\/logs\/residue\.json/g, "residue.json")
            .replace(
              /validate out\/processes after writing it/,
              "run node tools/harness.mjs <fsmCli> after writing it",
            ),
        ),
      ...innerD5(text(d.get("file:/logs/validate.txt")), harness, !!context?.onePhase),
      ...agentEventProblems(agentLeaves(frag)),
      ...(list(d.get("var:written")).length ? [] : ["written lists no file"]),
    ];
    return bounded(problems, d.get("var:tries"), "listed");
  },
);
export const Publish = observe({ watch: ["var:published"] }, (d) =>
  d.get("var:published") ? "published" : undefined,
);
export const Stopped = observe({ watch: ["var:stopped"] }, (d) =>
  d.get("var:stopped") !== undefined ? "checkFailed" : undefined,
);
export const TimedOut = observe({ watch: ["state:visit"] }, () => "failed");
