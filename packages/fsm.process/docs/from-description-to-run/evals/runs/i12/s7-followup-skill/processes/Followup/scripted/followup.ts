// Stand-ins of Followup's agent states. They read the tracker as the real agent would, from a JSON
// copy of the fake (world.json, also the source fixtures/setup.sh builds the fake from).
import world from "./world.json";

type Files = { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
type Call = { prompt: string; inputs: Record<string, any>; files: Files };
type Issue = { ref: string; number: number; kind: string; title: string; buildsOn: string[]; risk: string };
type W = {
  projects: Record<string, number>;
  issues: Record<string, { title: string; kind: string; state: string; claim: string | null; duplicateOf: string | null; buildsOn: string[]; risk: string }>;
  roots: Record<string, { title: string; wayfinder: boolean; links: string[] }>;
  collectWrong: Record<string, number>;
};
const w = world as unknown as W;
const enc = (s: string) => [new TextEncoder().encode(s)];
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];

function landingOrder(issues: Issue[]): Issue[] {
  const refs = new Set(issues.map((i) => i.ref));
  const placed = new Set<string>();
  const out: Issue[] = [];
  const left = issues.slice();
  while (left.length) {
    const ready = left.filter((i) => i.buildsOn.every((b) => !refs.has(b) || placed.has(b)));
    if (!ready.length) break;
    ready.sort((a, b) => (a.kind === "bug" ? 0 : 1) - (b.kind === "bug" ? 0 : 1) || a.number - b.number);
    out.push(ready[0]);
    placed.add(ready[0].ref);
    left.splice(left.indexOf(ready[0]), 1);
  }
  return out;
}

export async function Collect(call: Call) {
  const request = String(call.inputs.request ?? "");
  const root = /acme\/meta#\d+/.exec(request)?.[0];
  const refs: string[] = root ? (w.roots[root]?.links ?? []) : (request.match(/[\w.-]+\/[\w.-]+#\d+/g) ?? []);
  const setAside: { ref: string; reason: string }[] = [];
  const byRepo = new Map<string, Issue[]>();
  const lines: string[] = [];
  for (const ref of refs) {
    const i = w.issues[ref];
    if (!i) throw new Error(`tracker: ${ref} not found`);
    const reason = i.state !== "open" ? "closed" : i.claim ? `claimed by ${i.claim}` : i.duplicateOf ? `duplicate of ${i.duplicateOf}` : "";
    lines.push(`- ${ref}: open=${i.state === "open"}, claim=${i.claim ?? "none"}, duplicate=${i.duplicateOf ?? "no"}`);
    if (reason) { setAside.push({ ref, reason }); continue; }
    const repo = ref.split("#")[0];
    const list = byRepo.get(repo) ?? [];
    list.push({ ref, number: Number(ref.split("#")[1]), kind: i.kind, title: i.title, buildsOn: i.buildsOn, risk: i.risk });
    byRepo.set(repo, list);
  }
  const wrong = root ? (w.collectWrong[root] ?? 0) : 0;
  const misorder = wrong >= 3 || (wrong > 0 && !reasonOf(call.prompt));
  const lanes = [...byRepo.entries()]
    .map(([repo, issues]) => {
      const ordered = landingOrder(issues);
      return { repo, layer: w.projects[repo] ?? 99, issues: misorder ? ordered.reverse() : ordered };
    })
    .sort((a, b) => a.layer - b.layer || a.repo.localeCompare(b.repo));
  const md = [`# Collected from ${root ?? "the list"}`, "", ...lines, "", "## Lanes",
    ...lanes.map((l) => `- ${l.repo} (layer ${l.layer}): ${l.issues.map((i) => i.ref).join(", ")}`), "", "## Set aside",
    ...(setAside.length ? setAside.map((s) => `- ${s.ref}: ${s.reason}`) : ["none"]), ""].join("\n");
  await call.files.write("/collect.md", enc(md));
  return { outputs: { found: refs, lanes, setAside }, summary: `${lanes.length} lanes, ${setAside.length} set aside` };
}

export async function Handoff(call: Call) {
  const s = call.inputs.summary ?? {};
  const root = /acme\/meta#\d+/.exec(String(call.inputs.request ?? ""))?.[0] ?? "";
  const waiting: string[] = s.waiting ?? [];
  const repos = new Set(waiting.map((x) => x.replace(/^\d+\.\s*/, "").split(/[#\s:]/)[0]));
  const notePath = repos.size > 1 ? `handoffs/${root.replace(/\W+/g, "-")}/2026-12-16-followup.md` : "";
  const flagged = waiting.length ? (w.roots[root]?.wayfinder ? "comment" : "ready-for-human") : "";
  const table = ["| issue | pull request | status |", "| --- | --- | --- |",
    ...(s.rows ?? []).map((r: { issue: string; pr: string; status: string }) => `| ${r.issue} | ${r.pr} | ${r.status} |`)];
  const report = [
    ...(waiting.length ? ["Waiting on human:", ...waiting, ""] : ["Nothing waits on you: every issue is merged and released.", ""]),
    ...table, "", "Issues filed: " + ((s.filed ?? []).join(", ") || "none"), "",
  ].join("\n");
  await call.files.write("/report.md", enc(report));
  return { outputs: { progress: `${root || "first issue"} comment 1`, notePath, flagged }, summary: "handed off" };
}
