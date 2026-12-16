// Stand-ins for Followup's agent states. They read the request (and the earlier results) as the real
// agent would, and look issues up in tracker.json, the same data fixtures/setup.sh writes into the fake
// tracker. Judgments keyed by input: acme/web#4 is ordered wrongly once, acme/web#30 always (it lands
// in a lane and in setAside); root ticket acme/meta#9 gets a checkpoint without its Progress comment.
import tracker from "./tracker.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
type Issue = { title: string; kind?: string; state: string; labels: string[]; body: string; buildsOn?: string; duplicateOf?: string; comments?: string[] };
const T = tracker as unknown as { projects: Record<string, number>; issues: Record<string, Issue> };
const enc = (s: string) => [new TextEncoder().encode(s)];
const refsIn = (s: string) => s.match(/[\w.-]+\/[\w.-]+#\d+/g) ?? [];
const num = (ref: string) => Number(ref.split("#")[1]);
const repoOf = (ref: string) => ref.split("#")[0];

export async function Collect(call: Call) {
  const request = String(call.inputs.request ?? "");
  const sentBack = /## How the previous visit ended/.test(call.prompt);
  const named = refsIn(request);
  const root = named.length === 1 && T.issues[named[0]]?.body.startsWith("Follow-ups:") ? named[0] : "";
  const refs = root ? refsIn(T.issues[root].body) : named;
  const setAside: { ref: string; reason: string }[] = [];
  const byRepo = new Map<string, { ref: string; kind: string; title: string; buildsOn?: string }[]>();
  for (const ref of refs) {
    const i = T.issues[ref];
    if (!i) { setAside.push({ ref, reason: "not found in the tracker" }); continue; }
    if (i.state !== "open") { setAside.push({ ref, reason: "closed" }); continue; }
    const claim = (i.comments ?? []).find((c) => c.startsWith("Claim:"));
    if (claim) { setAside.push({ ref, reason: `live claim: ${claim}` }); continue; }
    if (i.duplicateOf) { setAside.push({ ref, reason: `duplicate of ${i.duplicateOf}` }); continue; }
    const list = byRepo.get(repoOf(ref)) ?? [];
    list.push({ ref, kind: i.kind ?? "feature", title: i.title, ...(i.buildsOn ? { buildsOn: i.buildsOn } : {}) });
    byRepo.set(repoOf(ref), list);
  }
  const lanes = [...byRepo.entries()]
    .map(([repo, issues]) => {
      issues.sort((a, b) => (a.kind === b.kind ? num(a.ref) - num(b.ref) : a.kind === "bug" ? -1 : 1));
      // an issue that another builds on goes first
      for (const i of [...issues]) if (i.buildsOn) {
        const at = issues.findIndex((x) => x.ref === i.buildsOn), me = issues.indexOf(i);
        if (at > me) { const dep = issues[at]; issues.splice(at, 1); issues.splice(me, 0, dep); }
      }
      if (repo === "acme/web" && issues.some((x) => x.ref === "acme/web#4") && !sentBack) issues.reverse(); // wrong once
      return { repo, layer: T.projects[repo] ?? 9, issues, notes: /identity|credential/i.test(issues.map((x) => T.issues[x.ref].body).join(" ")) ? "risk: identity and credentials" : "" };
    })
    .sort((a, b) => a.layer - b.layer);
  if (refs.includes("acme/web#30")) setAside.push({ ref: "acme/web#30", reason: "theme work is out of scope" }); // always wrong: also in a lane
  return { outputs: { lanes, setAside, rootTicket: root }, summary: `${lanes.length} lanes, ${setAside.length} set aside` };
}

export async function HandOff(call: Call) {
  const { rootTicket = "", laneResults = [], setAsideList = [], collectProblem = "", branchAnswer = "" } = call.inputs;
  const results: any[] = Array.isArray(laneResults) ? laneResults : [];
  const waiting: string[] = [];
  if (collectProblem) waiting.push(`Collect the issues by hand: ${collectProblem}`);
  for (const r of results) {
    for (const w of r.waiting ?? []) waiting.push(w);
    const rest = (r.remaining ?? []).map((i: any) => i.ref);
    if (rest.length) waiting.push(`${r.repo}: not started (${rest.join(", ")}): give a new branch name and run the follow-up again${branchAnswer === "declined" ? " (declined this time)" : ""}`);
  }
  const table = [
    "| Issue | Pull request | Release |",
    "| --- | --- | --- |",
    ...results.flatMap((r) => (r.merged ?? []).map((m: any) => `| ${m.ref} | ${r.repo}#${m.pr} | ${(r.release?.versions ?? []).join(", ") || r.release?.status || "not released"} |`)),
    ...setAsideList.map((a: any) => `| ${a.ref} | set aside: ${a.reason} | |`),
  ].join("\n");
  const numbered = waiting.map((w, i) => `${i + 1}. ${w}`).join("\n");
  const report = [
    waiting.length ? `## Blocked on you\n\n${numbered}\n` : "",
    `## Issues\n\n${table}\n`,
    `## Gate findings fixed\n\n${results.flatMap((r) => r.fixed ?? []).map((f: string) => `- ${f}`).join("\n") || "none"}\n`,
    `## Issues filed\n\n${results.flatMap((r) => r.filed ?? []).map((f: string) => `- ${f}`).join("\n") || "none"}\n`,
  ].filter(Boolean).join("\n");
  await call.files.write("/report.md", enc(report));
  const noteWritten = results.some((r) => (r.remaining ?? []).length > 0);
  if (noteWritten) await call.files.write("/handoff.md", enc(`# Handoff\n\n${report}\n## Waiting on human\n\n${numbered}\n`));
  const wayfinder = T.issues[rootTicket]?.labels.includes("wayfinder");
  const posted: string[] = [];
  if (rootTicket) {
    if (rootTicket !== "acme/meta#9") posted.push(`## Comment on ${rootTicket}\n\nProgress:\n\n${table}\n${waiting.map((w) => `Waiting on human: ${w}`).join("\n")}\n`);
    else posted.push(`## Comment on ${rootTicket}\n\n${table}\n`); // wrong: no Progress: line
    if (noteWritten) posted.push(`## Comment on ${rootTicket}\n\nHandoff note: handoff.md\n`);
    if (waiting.length) posted.push(wayfinder ? `## Comment on ${rootTicket}\n\nWaiting on human: ${waiting.length} items, see the Progress comment\n` : `## Label on ${rootTicket}\n\nready-for-human\n`);
  } else posted.push("No root ticket: nothing posted.\n");
  await call.files.write("/posted.md", enc(posted.join("\n")));
  return { outputs: { noteWritten }, summary: waiting.length ? `${waiting.length} waiting on human` : "resolved" };
}
