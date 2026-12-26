// Part's triggers: the part's draft against its contract (code: partProblems, and the harness's validator output),
// its routes (a proposal to the parent, a question to the owner, sub-parts to refine), and the joins.
import { observe } from "@statewalker/fsm.process/triggers";
import { partProblems, placeholdersOf, parse, list } from "../lib/f1.ts";

const text = (v: unknown): string => (typeof v === "string" ? v : v && typeof v === "object" && "content" in (v as any) ? String((v as any).content) : "");
const brief = (ps: string[]) => (ps.length > 8 ? [...ps.slice(0, 8), `and ${ps.length - 8} more`] : ps);
function bounded(problems: string[], tries: unknown, counter: string, ok: string) {
  if (!problems.length) return { event: ok, assign: { [counter]: 0 } };
  const n = Number(tries ?? 0) + 1;
  if (n >= 3 && problems.every((p) => p.startsWith("advisory:"))) return { event: ok, assign: { [counter]: 0 } };
  const reason = `Check: ${brief(problems).join("; ")}.`;
  return n >= 3 ? { event: "checkFailed", facts: { reason }, assign: { draftFailed: true } } : { event: "revise", facts: { reason }, assign: { [counter]: n } };
}
/** The draft's problems: its contract (code), the harness's validator errors, the files it lists. */
function draftProblems(d: any): string[] {
  const ctx = parse(d.get("file:/context.json")) ?? {};
  const frag = parse(d.get("file:/phase.json"));
  const subs = parse(d.get("file:/subparts.json")) ?? { parts: [] };
  const params = [...list(ctx.parameters).map((p: any) => String(p?.name)), ...Object.keys(frag?.parameters ?? {})];
  const v = text(d.get("file:/logs/validate.txt"));
  return [
    ...partProblems(frag, ctx.part ?? {}, subs, { depth: Number(ctx.depth ?? 1), maxDepth: Number(ctx.maxDepth ?? 3), params }),
    ...(v.trim() ? v.split("\n").filter((l) => /^error\s/.test(l)).map((l) => `logs/validate.txt: ${l}`) : ["logs/validate.txt is missing: run node tools/harness.mjs <fsmCli>"]),
    ...(list(d.get("var:written")).length ? [] : ["written lists no file"]),
  ];
}
const proposal = (d: any) => {
  const p = parse(d.get("file:/proposal.json"));
  return p && list(p.changes).length ? p : undefined;
};

export const Prepare = observe({ watch: ["var:given"] }, (d) => (Array.isArray(d.get("var:given")) ? "prepared" : undefined));
export const Draft = observe(
  { watch: ["file:/phase.json", "file:/subparts.json", "file:/proposal.json", "file:/questions.json", "file:/logs/validate.txt", "file:/context.json", "var:written", "var:triesDraft", "var:asked"] },
  (d) => {
    if (proposal(d) && parse(d.get("file:/phase.json"))?.state) return "proposes";
    const q = parse(d.get("file:/questions.json"));
    if (q && list(q.questions).length && !d.get("var:asked")) return { event: "asks", assign: { asked: true } };
    return bounded(draftProblems(d), d.get("var:triesDraft"), "triesDraft", "drafted");
  },
);
export const Assemble = observe({ watch: ["var:fragment"] }, (d) => (d.get("var:fragment") ? "assembled" : undefined));
export const Publish = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") === "proposed" ? "proposed" : d.get("var:published") === "refined" ? "refined" : undefined));
