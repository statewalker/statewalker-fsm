// Part's handlers (one level of the fractal loop, the same at every depth): write the part's files, slice its
// sub-parts, gather their fragments and proposals, inline the refined sub-parts, and publish the part's fragment (and
// its own contract proposal, when it cannot keep its contract) to the run's shared data, parts/<id>.json.
import tools from "../../lib/tools.json";
import { contextOf } from "../../lib/merge.ts";
import { asPlan, partsOf, changedParts, parse, list, norm, inline, placeholdersOf, replacePlaceholders, stubPrompts } from "../../lib/f1.ts";

type Shared = { content: string; version: string };
type Ctx = {
  variables: Record<string, any>;
  visit: number;
  files: { read(p: string): Promise<string | undefined>; write(p: string, c: string): Promise<void> };
  shared: { read(p: string): Promise<Shared | undefined>; write(p: string, c: string, o?: { version?: string }): Promise<string> };
};
const pretty = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;
async function share(ctx: Ctx, path: string, text: string) {
  const old = await ctx.shared.read(path);
  if (old?.content !== text) await ctx.shared.write(path, text, old ? { version: old.version } : undefined);
}

export async function Prepare(ctx: Ctx) {
  const v = ctx.variables;
  for (const [p, t] of Object.entries((v.files ?? {}) as Record<string, string>)) await ctx.files.write(p, String(t));
  for (const [p, t] of Object.entries(tools as Record<string, string>)) await ctx.files.write(p, t);
  for (const [p, t] of Object.entries((v.previous?.files ?? {}) as Record<string, string>)) await ctx.files.write(`previous/${p}`, String(t));
  v.given = Object.keys(v.files ?? {});
}



/** The part's fragment: its composite with each refined sub-part inlined, and every file its sub-parts wrote. */
export async function Assemble(ctx: Ctx) {
  const v = ctx.variables;
  const frag = parse(await ctx.files.read("phase.json")) ?? {};
  const files: Record<string, string> = {};
  for (const p of list(v.written).map((x) => String(x).replace(/^\/+/, ""))) {
    if (/^(logs|\.scratch|tools|previous)\//.test(p) || ["source.md", "rough.json", "context.json", "proposals.json"].includes(p)) continue;
    const t = await ctx.files.read(p);
    if (t !== undefined) files[p] = t;
  }
  const subStates: Record<string, any> = {};
  const levels: any[] = [{ part: v.id, depth: Number(v.depth), subparts: placeholdersOf(frag.state) }];
  const restarts = [...list(v.restarts)];
  const residue: any[] = list(parse(files["residue.json"])?.states);
  const notes: string[] = files["notes.md"] ? [files["notes.md"]] : [];
  const cases: Record<string, any> = { ...(parse(files["cases.json"]) ?? {}) };
  for (const h of placeholdersOf(frag.state)) {
    const f = parse((await ctx.shared.read(`parts/${h}.json`))?.content);
    const sf = f?.files ? parse(f.files["phase.json"]) : undefined;
    if (!sf?.state) continue;
    // A sub-part's own unrefined placeholders (its children failed) become stubs here.
    const theirs = parse(f.files["subparts.json"]) ?? { parts: [] };
    subStates[h] = placeholdersOf(sf.state).length ? replacePlaceholders(sf.state, theirs) : sf.state;
    if (placeholdersOf(sf.state).length) for (const [p, t] of Object.entries(stubPrompts(theirs))) files[p] ??= t;
    for (const [p, t] of Object.entries(f.files as Record<string, string>)) if (/^(prompts|children)\//.test(p)) files[p] ??= t;
    residue.push(...list(parse(f.files["residue.json"])?.states));
    Object.assign(cases, parse(f.files["cases.json"]) ?? {});
    if (f.files["notes.md"]) notes.push(`${h}: ${f.files["notes.md"]}`);
    levels.push(...list(f.levels));
    restarts.push(...list(f.restarts));
    Object.assign(frag.constants ??= {}, sf.constants ?? {});
    Object.assign(frag.parameters ??= {}, sf.parameters ?? {});
  }
  frag.state = inline(frag.state, subStates);
  // Placeholders no sub-part refined: their contracts stay, for the merge to stub them.
  const left = placeholdersOf(frag.state);
  if (left.length) {
    const subs = parse(files["subparts.json"]) ?? { parts: [] };
    files["subparts.json"] = pretty({ ...subs, parts: list(subs.parts).filter((p: any) => left.includes(String(p?.id))) });
  } else delete files["subparts.json"];
  files["phase.json"] = pretty(frag);
  if (residue.length) files["residue.json"] = pretty({ states: residue });
  if (Object.keys(cases).length) files["cases.json"] = pretty(cases);
  if (notes.length) files["notes.md"] = notes.join("\n");
  v.fragment = { round: v.round, depth: v.depth, files, levels, restarts, checkFailed: v.draftFailed === true };
}

/** Publishes the fragment, and the proposal when this part asks its parent to change its contract. */
export async function Publish(ctx: Ctx) {
  const v = ctx.variables;
  const proposal = parse(await ctx.files.read("proposal.json"));
  const proposing = !!(proposal && list(proposal.changes).length);
  if (!v.fragment) {
    // Straight from Draft (a proposal): the draft as it is, its placeholders unrefined.
    const files: Record<string, string> = {};
    for (const p of list(v.written).map((x) => String(x).replace(/^\/+/, ""))) {
      if (/^(logs|\.scratch|tools|previous)\//.test(p)) continue;
      const t = await ctx.files.read(p);
      if (t !== undefined) files[p] = t;
    }
    v.fragment = { round: v.round, depth: v.depth, files, levels: [{ part: v.id, depth: Number(v.depth), subparts: [] }], restarts: list(v.restarts) };
  }
  if (proposing && Number(v.revisions ?? 0) > 0) v.fragment.restarts = [...list(v.fragment.restarts), { level: Number(v.depth), owner: v.id, escalated: true, changes: proposal.changes, why: proposal.reason ?? "" }];
  await share(ctx, `parts/${v.id}.json`, JSON.stringify(v.fragment));
  if (proposing) await share(ctx, `proposals/${v.id}.json`, JSON.stringify({ round: v.round, part: v.id, depth: v.depth, ...proposal }));
  v.published = proposing ? "proposed" : "refined";
}
