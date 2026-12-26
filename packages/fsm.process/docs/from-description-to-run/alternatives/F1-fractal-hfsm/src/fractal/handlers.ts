// Fractal's handlers (the root level of the fractal loop): set up the host tools, slice the rough plan into one item
// per part (with its contract as its fixed boundary), gather the refined parts and their contract proposals, merge
// the fragments into the library, and route the final check's faults back to the parts that own them.
import tools from "../../lib/tools.json";
import { mergeLibrary, contextOf, faultsByPhase } from "../../lib/merge.ts";
import { asPlan, partsOf, changedParts, parse, list, norm, flattenD5, tidyProcess, replacePlaceholders, stubPrompts, placeholdersOf, staticFindings } from "../../lib/f1.ts";

type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void>; remove(p: string): Promise<boolean> };
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
};
const pretty = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;

export async function Setup(ctx: Ctx) {
  for (const [p, t] of Object.entries(tools as Record<string, string>)) await ctx.files.write(p, t);
  ctx.variables.ready = true;
}

/**
 * One item per part. The first round refines every part; after Revise, the parts whose contracts changed and those
 * whose proposal was rejected; after Verify, the parts the final check's faults name. Each item carries its contract,
 * its context (the plan's view of it), the source, and its last fragment on a redo.
 */
export async function Slice(ctx: Ctx) {
  const v = ctx.variables;
  const rough = parse(await ctx.files.read("rough.json")) ?? {};
  const source = (await ctx.files.read("source.md")) ?? "";
  const plan = asPlan(rough);
  const round = Number(v.round ?? 0) + 1;
  const reasons: Record<string, string> = {};
  if (!v.lastRough) for (const p of partsOf(rough)) reasons[p.id] = "";
  else if (v.faultReasons && Object.keys(v.faultReasons).length) Object.assign(reasons, v.faultReasons);
  else {
    const changed = changedParts(v.lastRough, rough);
    const rev = parse(await ctx.files.read("revision.json")) ?? {};
    for (const id of changed) reasons[id] = `The parent changed your contract (round ${round}): ${norm(list(rev.decisions).filter((d: any) => list(d?.changed).includes(id) || d?.part === id).map((d: any) => d?.why).join("; ")) || "see context.json"}. Keep your last fragment (previous/) where it still fits.`;
    for (const d of list(rev.decisions)) if (d?.accepted === false && d?.part && !(d.part in reasons)) reasons[String(d.part)] = `The parent rejected your proposed contract change: ${norm(d.why)}. Keep to your contract as it is.`;
    v.restarts = [...list(v.restarts), { level: 0, owner: "root", round, revision: true, contractsChanged: changed, rerefined: Object.keys(reasons), decisions: list(rev.decisions) }];
  }
  const items = [];
  for (const p of partsOf(rough)) {
    const prev = parse((await ctx.shared.read(`parts/${p.id}.json`))?.content);
    const context = { ...contextOf(plan, p.id), part: p, depth: 1, maxDepth: Number(v.maxDepth ?? 3), root: { description: rough.description, outcome: rough.outcome }, constants: rough.constants };
    items.push({
      id: p.id,
      redo: p.id in reasons,
      reason: reasons[p.id] ?? "",
      contract: p,
      previous: prev?.files ? { files: prev.files } : {},
      files: { "source.md": source, "rough.json": pretty(rough), "context.json": pretty(context) },
    });
  }
  v.items = items;
  v.round = round;
  v.lastRough = rough;
  v.faultReasons = {};
}

/** The parts' fragments and proposals of this round; each proposal is a restart request, logged. */
export async function Gather(ctx: Ctx) {
  const v = ctx.variables;
  const proposals: any[] = [];
  const restarts = list(v.restarts);
  for (const it of list(v.items).filter((i: any) => i.redo)) {
    const p = parse((await ctx.shared.read(`proposals/${it.id}.json`))?.content);
    if (p && Number(p.round) === Number(v.round) && list(p.changes).length) proposals.push({ part: it.id, changes: p.changes, reason: p.reason ?? "" });
  }
  const change = proposals.length > 0 && Number(v.revisions ?? 0) < Number(v.maxRounds ?? 3);
  for (const p of proposals) restarts.push({ level: 0, owner: "root", askedBy: p.part, round: v.round, changes: p.changes, why: p.reason, outcome: change ? "to Revise" : "unresolved: round limit" });
  if (change) v.revisions = Number(v.revisions ?? 0) + 1;
  v.decision = change ? "change" : "converged";
  v.proposals = proposals;
  v.restarts = restarts;
  await ctx.files.write("proposals.json", pretty({ round: v.round, proposals }));
}

/**
 * The library: merge.ts's mergeLibrary over the parts' fragments (placeholders left unrefined become stubs), then
 * every composite that hides no data (D5) is flattened into its parent; logs the hierarchy and the restarts.
 */
export async function Merge(ctx: Ctx) {
  const v = ctx.variables;
  const rough = parse(await ctx.files.read("rough.json")) ?? {};
  const fragments: Record<string, any> = {};
  const levels: any[] = [];
  const restarts = [...list(v.restarts)];
  const unrefined: string[] = [];
  for (const p of partsOf(rough)) {
    const f = parse((await ctx.shared.read(`parts/${p.id}.json`))?.content);
    if (!f?.files) continue;
    const files = { ...f.files };
    const frag = parse(files["phase.json"]);
    if (frag?.state) {
      const holes = placeholdersOf(frag.state);
      if (holes.length) {
        unrefined.push(...holes);
        const subs = parse(files["subparts.json"]) ?? { parts: [] };
        frag.state = replacePlaceholders(frag.state, subs);
        for (const [k, t] of Object.entries(stubPrompts(subs))) files[k] ??= t;
        files["phase.json"] = pretty(frag);
      }
    }
    fragments[p.id] = { files };
    levels.push(...list(f.levels));
    restarts.push(...list(f.restarts));
  }
  const merged = mergeLibrary(asPlan(rough), fragments);
  // The parts' hand cases (cases.json, keyed by leaf) for the rules no generated case makes hold.
  const cases: Record<string, any> = {};
  for (const f of Object.values(fragments)) Object.assign(cases, parse(f.files["cases.json"]) ?? {});
  if (Object.keys(cases).length) merged.files["out/processes/cases.json"] = pretty(cases);
  const name = String(rough.process ?? "Process");
  const rootPath = `out/processes/${name}/process.fsm.json`;
  const root = parse(merged.files[rootPath]);
  const params = new Set(Object.keys(parse(merged.files[`out/processes/${name}/process.json`])?.parameters?.properties ?? {}));
  const flattened = root ? flattenD5(root, params) : [];
  const tidied: string[] = [];
  for (const pn of merged.processes) {
    const path = `out/processes/${pn}/process.fsm.json`;
    const chart = pn === name ? root : parse(merged.files[path]);
    if (!chart) continue;
    tidied.push(...tidyProcess(pn, chart, merged.files).map((t) => `${pn}: ${t}`));
    merged.files[path] = pretty(chart);
  }
  for (const [p, t] of Object.entries(merged.files)) await ctx.files.write(p, t);
  // A file an earlier merge wrote and this one does not (a renamed state's prompt) is removed (F1i2/s7: P3).
  const wrote = Object.keys(merged.files).filter((p) => p.startsWith("out/processes/"));
  for (const p of list(v.mergedFiles)) if (!wrote.includes(String(p))) { await ctx.files.remove(String(p)); tidied.push(`removed ${p}`); }
  v.mergedFiles = wrote;
  const missing = partsOf(rough).filter((p) => !fragments[p.id]).map((p) => p.id);
  await ctx.files.write("out/logs/merge.json", pretty({ seams: merged.seams, declaredCells: merged.declaredCells, flattened, tidied, unrefined, missing, stateToPart: merged.stateToPhase }));
  await ctx.files.write("out/logs/restarts.json", pretty({ restarts }));
  await ctx.files.write("out/logs/f1.json", pretty({ rounds: v.round, parts: partsOf(rough).map((p) => p.id), levels, flattened, unrefined, missing, verifyRounds: v.verifyRounds ?? 0 }));
  v.processes = merged.processes;
  v.stateToPart = merged.stateToPhase;
  v.merged = (v.merged ?? 0) + 1;
}

/** The final check's errors, by the part owning the states they name (each part then refined again, bounded). */
export async function Verify(ctx: Ctx) {
  const v = ctx.variables;
  const summary = (await ctx.files.read("out/logs/check/summary.txt")) ?? "";
  const { errors, gaps, advisories } = staticFindings(summary);
  const parts = [...new Set(Object.values((v.stateToPart ?? {}) as Record<string, string>).map(String))];
  const rounds = Number(v.verifyRounds ?? 0);
  v.advisories = [...new Set([...list(v.advisories), ...advisories, ...(rounds >= 1 ? gaps : [])])];
  // Ends the path generator could not reach go back once: the part can make its data generable.
  const faults = [...errors, ...(rounds === 0 ? gaps : [])];
  if (faults.length && rounds < 2 && parts.length) {
    const by = faultsByPhase(faults, v.stateToPart ?? {}, parts);
    v.faultReasons = Object.fromEntries(Object.entries(by).map(([id, ps]) => [id, `The merged library's final check found (fix the states these lines name, as the source says; for "not generated end" lines, make the route generable: a parameter's default or examples, a has() guard in a set, cases.json for a rule reading several inputs): ${ps.slice(0, 8).join("; ")}`]));
    v.verifyRounds = rounds + 1;
    v.verdict = "fault";
  } else {
    // Uncovered ends stay unresolved (F1i2/s6, F1i2b/s3: "clean" with the main end never run): the run ends unverified.
    v.verdict = errors.length || gaps.length ? "unresolved" : "clean";
    v.residualErrors = [...errors, ...gaps];
  }
}
