// Detail's check of the phase (code): its events' lint over its slice of the model, its contract against the plan, the
// harness's validator output against its residue. The problems land in `check`; the chart's table decides on them.
import { chartProblems, DATA_SCOPE, ENGINE_EVENTS, eventProblems } from "./checks.ts";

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

// The problems, and whether they are all advisory (at the bound those go on: the parent's Validate records them).
export function phaseCheck(d: { get(k: string): unknown }) {
  {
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
      ...(list(d.get("var:written")).length ? [] : ["written lists no file"]),
    ];
    const reason = problems.length ? `Check: ${brief(problems).join("; ")}.` : "";
    return {
      problems,
      reason,
      advisoryOnly: problems.length > 0 && problems.every((p) => p.startsWith("advisory: ")),
    };
  }
}
