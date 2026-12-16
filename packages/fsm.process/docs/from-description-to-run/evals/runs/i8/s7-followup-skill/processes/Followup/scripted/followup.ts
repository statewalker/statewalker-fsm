// Stand-ins for the Followup agent states. They read the tracker from the same JSON that
// fixtures/setup.sh writes into the fake, and decide only from the inputs the real agent gets.
import tracker from "./tracker.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
type IssueRec = { title: string; kind: string; state: string; labels?: string[]; claim?: string; duplicateOf?: string; comments?: string[] };
const issues = tracker.issues as Record<string, IssueRec>;
const projects = tracker.projects as Record<string, { layer: number; package: string | null; published: boolean; deferred?: string[] }>;
const enc = (s: string) => [new TextEncoder().encode(s)];
const REF = /[\w.-]+\/[\w.-]+#\d+/g;
const num = (ref: string) => Number(ref.split("#")[1]);

export async function Collect(call: Call) {
  const { request, workspace } = call.inputs;
  if (String(workspace).endsWith("/missing")) throw new Error("The workspace has no tracker.");
  const reason = /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1];
  const named = String(request).trim();
  const refs = issues[named]?.kind === "ticket" ? (issues[named].comments ?? []).join(" ").match(REF) ?? [] : named.match(REF) ?? [];
  const setAside: { ref: string; reason: string }[] = [];
  const kept: string[] = [];
  const lines: string[] = [];
  for (const ref of refs) {
    const i = issues[ref];
    const why = !i ? "not found" : i.state !== "open" ? "closed" : i.claim ? `live claim: ${i.claim}` : i.duplicateOf ? `duplicate of ${i.duplicateOf}` : "";
    if (why) setAside.push({ ref, reason: why });
    else kept.push(ref);
    lines.push(`- ${ref}: ${why ? `set aside (${why})` : "open, no live claim, no duplicate; claimed"}`);
  }
  const byRepo = new Map<string, string[]>();
  for (const ref of kept) {
    const repo = ref.split("#")[0];
    byRepo.set(repo, [...(byRepo.get(repo) ?? []), ref]);
  }
  const lanes = [...byRepo.entries()]
    .map(([repo, refs]) => ({
      repo,
      layer: projects[repo]?.layer ?? 9,
      issues: refs
        .sort((a, b) => (issues[a].kind === issues[b].kind ? num(a) - num(b) : issues[a].kind === "bug" ? -1 : 1))
        .map((ref) => ({ ref, title: issues[ref].title, kind: issues[ref].kind, notes: projects[repo]?.published === false && projects[repo]?.package ? "first publish needed" : "" })),
    }))
    .sort((a, b) => a.layer - b.layer || a.repo.localeCompare(b.repo));
  // A judgment the stand-in gets wrong once: the cross-repository issue also lands in core's lane.
  if (!reason && kept.includes("acme/app#13")) {
    const core = lanes.find((l) => l.repo === "acme/core");
    core?.issues.push({ ref: "acme/app#13", title: issues["acme/app#13"].title, kind: "feature", notes: "" });
  }
  await call.files.write("/collect.md", enc(lines.join("\n") + "\n"));
  return { outputs: { lanes, setAside }, summary: `${lanes.length} lanes, ${setAside.length} set aside` };
}

export async function Prepare(call: Call) {
  const { lanes, workspace } = call.inputs;
  const repos: Record<string, unknown> = {};
  for (const lane of lanes as { repo: string }[]) {
    const p = projects[lane.repo];
    const name = lane.repo.split("/")[1];
    repos[lane.repo] = {
      checkout: `${workspace}/clones/${name}`,
      deferredBugs: p?.deferred ?? [],
      release: p?.package
        ? { package: p.package, versionPr: "bin/version-pr <checkout> (changesets 'Version Packages')", publishJob: "bin/publish <repo> <sha> on the merge commit", firstPublish: !p.published }
        : { package: null, versionPr: null, publishJob: null, firstPublish: false },
    };
  }
  return { outputs: { repos }, summary: `${Object.keys(repos).length} repositories prepared` };
}

type Summary = { rows: { ref: string; pr?: number; status: string; release: string }[]; waiting: { ref: string; steps: string }[]; fixed: { ref: string; severity: string; summary: string }[]; filed: string[] };
const table = (s: Summary) =>
  ["| Issue | Pull request | Release |", "| --- | --- | --- |", ...s.rows.map((r) => `| ${r.ref} | ${r.pr ? `#${r.pr}` : "-"} | ${r.status === "merged" ? r.release : r.status} |`)].join("\n");

export async function Checkpoint(call: Call) {
  const s = call.inputs.summary as Summary;
  const text = [`Progress: ${s.rows.filter((r) => r.status === "merged").length} merged, ${s.waiting.length} waiting on human.`, "", table(s), "", ...s.waiting.map((w) => `Waiting on human: ${w.ref}: ${w.steps}`)].join("\n");
  await call.files.write("/progress.md", enc(text + "\n"));
  // The issues can hold one waiting item; two or more need a note.
  return { outputs: { noteNeeded: s.waiting.length >= 2 }, summary: "Checkpointed." };
}

export async function WriteNote(call: Call) {
  const s = call.inputs.summary as Summary;
  const ticket = String(call.inputs.rootTicket);
  const notePath = `handoffs/${ticket.replace(/[^A-Za-z0-9]+/g, "-")}.md`;
  const text = [
    `# Handoff: ${ticket}`, "", table(s), "",
    "## Gate findings fixed", "", ...(s.fixed.length ? s.fixed.map((f) => `- ${f.ref}: ${f.severity}: ${f.summary}`) : ["None."]), "",
    "## Issues filed", "", ...(s.filed.length ? s.filed.map((f) => `- ${f}`) : ["None."]), "",
    "## Waiting on human", "", ...s.waiting.map((w, i) => `${i + 1}. ${w.ref}: ${w.steps}`),
  ].join("\n");
  await call.files.write("/handoff.md", enc(text + "\n"));
  return { outputs: { notePath }, summary: `Note at ${notePath}.` };
}

export async function MarkTicket(call: Call) {
  const t = issues[String(call.inputs.rootTicket)];
  return { outputs: { marked: t?.labels?.includes("wayfinder") ? "comment" : "label" }, summary: "Marked." };
}
