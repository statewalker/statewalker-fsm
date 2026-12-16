// Stand-ins for Followup's agent states. Collect plays the judgment from a copy of the fake tracker
// (fixtures/setup.sh builds the fake from the same JSON); a first attempt that meets the same issue
// spelled two ways (a ref and a URL) keeps both, and the rejection reason makes it merge them.
import tracker from "./tracker.json";

type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
type Issue = { title: string; kind: string; state: string; body?: string; claim?: string; duplicateOf?: string };
type Item = { ref: string; title: string; kind: string; body?: string };
const T = tracker as unknown as { roots: Record<string, { links: string[]; labels: string[] }>; repos: Record<string, { layer: number; packages: { published: boolean }[] }>; issues: Record<string, Issue> };
const enc = (s: string) => [new TextEncoder().encode(s)];
const input = (prompt: string, name: string) => {
  const line = new RegExp("^- variable `" + name + "` = (.*)$", "m").exec(prompt)?.[1] ?? "";
  for (let end = line.length; end > 0; end = line.lastIndexOf(" — ", end - 1))
    try { return JSON.parse(line.slice(0, end)); } catch {}
  return undefined;
};
const norm = (ref: string) => {
  const url = /github\.com\/([^/]+)\/([^/]+)\/issues\/(\d+)/.exec(ref);
  return url ? `${url[1]}/${url[2]}#${url[3]}` : ref.trim();
};
const num = (ref: string) => Number(norm(ref).split("#")[1]);

export async function Collect(call: Call) {
  const tr = input(call.prompt, "tracker");
  if (typeof tr !== "string" || /\/missing$/.test(tr)) throw new Error("tracker unreadable");
  const named = String(input(call.prompt, "issues") ?? "").trim();
  const round = input(call.prompt, "round") ?? 1;
  const rejected = /## (Your previous attempt was rejected|How the previous visit ended)/.test(call.prompt);
  const root = T.roots[named] ? named : null;
  const raw = root ? T.roots[root].links : named.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
  const refs = rejected ? [...new Set(raw.map(norm))] : raw;
  const setAside: { ref: string; reason: string }[] = [];
  const byRepo = new Map<string, Item[]>();
  for (const ref of refs) {
    const i = T.issues[norm(ref)];
    if (!i) { setAside.push({ ref, reason: "not found" }); continue; }
    if (i.state !== "open") { setAside.push({ ref, reason: "closed" }); continue; }
    if (i.claim) { setAside.push({ ref, reason: `live claim: ${i.claim}` }); continue; }
    if (i.duplicateOf) { setAside.push({ ref, reason: `duplicate of ${i.duplicateOf}` }); continue; }
    const repo = norm(ref).split("#")[0];
    byRepo.set(repo, [...(byRepo.get(repo) ?? []), { ref, title: i.title, kind: i.kind, body: i.body }]);
  }
  const order = (list: Item[]) => {
    const bugs = list.filter((i) => i.kind === "bug").sort((a, b) => num(a.ref) - num(b.ref));
    const feats = list.filter((i) => i.kind !== "bug").sort((a, b) => num(a.ref) - num(b.ref));
    const out: Item[] = [];
    const visit = (i: Item) => {
      if (out.includes(i)) return;
      const dep = /Builds on (\S+#\d+)/.exec(i.body ?? "")?.[1];
      const d = feats.find((f) => norm(f.ref) === dep);
      if (d) visit(d);
      out.push(i);
    };
    feats.forEach(visit);
    return [...bugs, ...out].map(({ ref, title, kind }) => ({ ref, title, kind }));
  };
  const lanes = [...byRepo]
    .sort(([a], [b]) => T.repos[a].layer - T.repos[b].layer || a.localeCompare(b))
    .map(([repo, list]) => ({
      repo, layer: T.repos[repo].layer, issues: order(list),
      notes: T.repos[repo].packages.some((p) => !p.published) ? "first publish needed" : "",
    }));
  return { outputs: { lanes, setAside, rootTicket: root, collectedRound: round }, summary: `${lanes.length} lanes` };
}

export async function Handoff(call: Call) {
  const results = (input(call.prompt, "results") ?? []) as { repo: string; ledger: any[]; release: any; waiting: { ref: string; steps: string }[] }[];
  const setAside = (input(call.prompt, "setAside") ?? []) as { ref: string; reason: string }[];
  const root = input(call.prompt, "rootTicket") as string | null | undefined;
  const waiting = results.flatMap((r) => r.waiting ?? []);
  const rel = (r: any) => (r?.status === "published" ? (r.versions ?? []).join(", ") : r?.status ?? "not released");
  const rows = results.flatMap((r) => (r.ledger ?? []).map((l) => `| ${l.issue} | #${l.pr} | ${rel(r.release)} |`));
  const lines = [
    "## Waiting on human",
    ...(waiting.length ? waiting.map((w, i) => `${i + 1}. ${w.ref}: ${w.steps}`) : ["None."]),
    "", "## Issues", "| Issue | Pull request | Release |", "| --- | --- | --- |", ...rows,
    "", "## Gate findings fixed", ...results.flatMap((r) => (r.ledger ?? []).flatMap((l) => (l.findingsFixed ?? []).map((f: string) => `- ${f}, ${l.issue}`))),
    "", "## Issues filed", ...results.flatMap((r) => (r.ledger ?? []).flatMap((l) => (l.issuesFiled ?? []).map((f: string) => `- ${f}`))),
    "", "## Set aside", ...setAside.map((s) => `- ${s.ref}: ${s.reason}`), "",
  ];
  await call.files.write("/report.md", enc(lines.join("\n")));
  return { outputs: { checkpoint: root ?? "none: no root ticket" }, summary: `${waiting.length} waiting` };
}
