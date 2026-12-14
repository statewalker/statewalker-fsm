// Stand-ins for Followup's agent states. They read only what the real agent reads: the inputs in
// the prompt, and the tracker (a JSON copy of the fake, kept here and written to fixtures by setup.sh).
import tracker from "./tracker.json";

type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const enc = (s: string) => [new TextEncoder().encode(s)];
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};
const T: any = tracker;
const KIND_ORDER: Record<string, number> = { bug: 0, feature: 1 };
const num = (ref: string) => Number(ref.split("#")[1]);

export async function Collect(call: Call) {
  const scope = input(call.prompt, "scope") ?? {};
  let refs: string[] = String(scope.refs ?? "").split(/[\s,]+/).filter(Boolean);
  if (scope.rootTicket) {
    const root = T.issues[scope.rootTicket];
    if (!root) throw new Error(`Root ticket ${scope.rootTicket} not found in the tracker.`);
    refs = [...refs, ...(root.links ?? [])];
  }
  const setAside: { ref: string; reason: string }[] = [];
  const byRepo = new Map<string, any[]>();
  for (const ref of [...new Set(refs)]) {
    const issue = T.issues[ref];
    if (!issue) { setAside.push({ ref, reason: "not found" }); continue; }
    if (issue.state !== "open") { setAside.push({ ref, reason: "closed" }); continue; }
    if (issue.claim?.live) { setAside.push({ ref, reason: `live claim by ${issue.claim.by}` }); continue; }
    if (issue.duplicateOf) { setAside.push({ ref, reason: `duplicate of ${issue.duplicateOf}` }); continue; }
    const repo = ref.split("#")[0];
    const list = byRepo.get(repo) ?? [];
    list.push({ ref, number: num(ref), title: issue.title, kind: issue.kind, body: issue.body, risk: issue.risk, locked: !!issue.locked, dependsOn: issue.dependsOn ?? [] });
    byRepo.set(repo, list);
  }
  const layer = (repo: string) => T.projects.find((p: any) => p.repo === repo)?.layer ?? 99;
  const lanes = [...byRepo.entries()]
    .sort((a, b) => layer(a[0]) - layer(b[0]) || a[0].localeCompare(b[0]))
    .map(([repo, issues]) => ({
      repo,
      layer: layer(repo),
      issues: issues.sort((a, b) =>
        (KIND_ORDER[a.kind] ?? 2) - (KIND_ORDER[b.kind] ?? 2) ||
        (a.dependsOn.includes(b.ref) ? 1 : b.dependsOn.includes(a.ref) ? -1 : 0) ||
        a.number - b.number),
    }));
  const md = [
    "# Lanes",
    ...lanes.map((l) => `- ${l.repo} (layer ${l.layer}): ${l.issues.map((i: any) => i.ref).join(", ")}`),
    "# Set aside",
    ...setAside.map((s) => `- ${s.ref}: ${s.reason}`),
  ].join("\n");
  await call.files.write("/collect.md", enc(md + "\n"));
  return { outputs: { lanes, setAside }, summary: `${lanes.length} lanes, ${setAside.length} set aside` };
}

export async function Prepare(call: Call) {
  const lanes: any[] = input(call.prompt, "lanes") ?? [];
  const repos: string = input(call.prompt, "repos") ?? "repos";
  const prepared = lanes.map((l) => {
    const info = T.repos[l.repo];
    if (!info) throw new Error(`Cannot attach ${l.repo}.`);
    return { repo: l.repo, checkout: `${repos}/${l.repo.split("/")[1]}`, deferredBugs: info.deferredBugs, mechanics: info.mechanics };
  });
  return { outputs: { prepared }, summary: `${prepared.length} repositories prepared` };
}

export async function Handoff(call: Call) {
  const results: any[] = input(call.prompt, "results") ?? [];
  const setAside: any[] = input(call.prompt, "setAside") ?? [];
  const waiting = results.flatMap((r) => (r.waiting ?? []).map((w: any) => ({ repo: r.repo, ...w })));
  const lines = ["# Follow-up report", ""];
  if (waiting.length) {
    lines.push("## Waiting on human", "");
    waiting.forEach((w, i) => lines.push(`${i + 1}. ${w.ref} (${w.repo}): ${w.reason}. Steps: ${w.steps}`));
    lines.push("");
  }
  lines.push("## Issue → pull request → release", "", "| Issue | PR | Release |", "| --- | --- | --- |");
  for (const r of results) for (const m of r.merged ?? []) lines.push(`| ${m.ref} | ${m.pr} | ${r.released ? "released" : "not released"} |`);
  if (setAside.length) lines.push("", "## Set aside", "", ...setAside.map((s) => `- ${s.ref}: ${s.reason}`));
  await call.files.write("/report.md", enc(lines.join("\n") + "\n"));
  return { outputs: { waiting: waiting.length }, summary: `${waiting.length} waiting on human` };
}
