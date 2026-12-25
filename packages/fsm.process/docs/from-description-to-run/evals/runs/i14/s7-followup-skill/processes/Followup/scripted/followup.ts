// Stand-ins for Followup's agent states. They read the fake's JSON copy (scripted/world.json, the source
// of fixtures/setup.sh) as the real agent reads the tracker, and decide only from their inputs.
import world from "./world.json";

type Call = { prompt: string; inputs: Record<string, any>; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const W = world as any;
const enc = (s: string) => [new TextEncoder().encode(s)];
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];
const refsIn = (s: string) => [...new Set(String(s).match(/[\w.-]+\/[\w.-]+#\d+/g) ?? [])];
// The risk each issue carries, as the coordinator reads it from the issue (the lane's per-issue notes).
const RISK: Record<string, string> = {
  "acme/core#1": "revocation: a revoked token must stop working at once",
  "acme/core#2": "identity and credentials: scopes must not widen what a token may do",
  "acme/app#3": "authority: a share link must not grant more than it says",
  "acme/core#9": "storage format (class c): snapshots must stay readable",
};

export async function Collect(call: Call) {
  const { request, docs } = call.inputs;
  if (/\/missing$/.test(String(docs))) throw new Error(`cannot read ${docs}/docs/projects.md: no such folder`);
  const named = refsIn(request);
  const root = named.length === 1 && named[0].startsWith("acme/research#") ? named[0] : "";
  const ticket = root ? W.issues[root] : undefined;
  // Comments list the follow-ups; a second mention of one counts once.
  const found = root ? refsIn(ticket.comments.map((c: any) => c.body).join("\n")) : named;
  const setAside: any[] = []; const byRepo = new Map<string, any[]>();
  for (const ref of found) {
    const i = W.issues[ref];
    const claim = i.comments.some((c: any) => /^Claimed:/.test(c.body)) && !i.comments.some((c: any) => /^Released:/.test(c.body));
    const dup = /Duplicate of ([\w.-]+\/[\w.-]+#\d+)/.exec(i.body)?.[1];
    if (i.state !== "open") setAside.push({ ref, reason: "closed" });
    else if (claim) setAside.push({ ref, reason: "live claim by another session" });
    else if (dup) setAside.push({ ref, reason: `duplicate of ${dup}` });
    else {
      const repo = ref.split("#")[0];
      const buildsOn = refsIn(/Builds on ([^.]*)/.exec(i.body)?.[1] ?? "");
      byRepo.set(repo, [...(byRepo.get(repo) ?? []), { ref, kind: i.labels.includes("bug") ? "bug" : "feature", buildsOn, notes: RISK[ref] ?? "" }]);
    }
  }
  const num = (r: string) => Number(r.split("#")[1]);
  const order = (xs: any[]) => {
    const sorted = [...xs].sort((a, b) => (a.kind === b.kind ? num(a.ref) - num(b.ref) : a.kind === "bug" ? -1 : 1));
    const out: any[] = [];
    const place = (x: any) => { if (out.includes(x)) return; for (const b of x.buildsOn) { const y = sorted.find((s) => s.ref === b); if (y) place(y); } out.push(x); };
    sorted.forEach(place);
    return out;
  };
  let lanes = [...byRepo.entries()].map(([repo, xs]) => ({ repo, layer: W.repos[repo].layer, issues: order(xs) })).sort((a, b) => a.layer - b.layer);
  const reason = reasonOf(call.prompt);
  // Two mistakes the real agent could make: a ref mentioned twice placed twice (fixed once told), and an
  // issue put in the wrong repository's lane (made again every time for research#16).
  if (root === "acme/research#13" && !reason) lanes = lanes.map((l) => ({ ...l, issues: [...l.issues, ...l.issues] }));
  if (root === "acme/research#16") lanes = lanes.map((l) => ({ ...l, repo: "acme/app" }));
  const ticketKind = !root ? "none" : ticket.labels.includes("wayfinder") ? "wayfinder" : "regular";
  return { outputs: { found, lanes, setAside, rootTicket: root, ticketKind }, summary: `${lanes.length} lanes, ${setAside.length} set aside` };
}

export async function Claim(call: Call) {
  const claims = (call.inputs.laneList ?? []).flatMap((l: any) => l.issues.map((i: any) => ({ ref: i.ref, comment: "Claimed: followup-session" })));
  return { outputs: { claims }, summary: `${claims.length} claimed` };
}

export async function Prepare(call: Call) {
  const repoNotes = (call.inputs.laneList ?? []).map((l: any) => {
    const r = W.repos[l.repo];
    if (r.noOrigin) return { repo: l.repo, deferredBugs: [], release: { versionPr: "unknown: origin not found", publishJob: "unknown: origin not found", firstPublish: "unknown: origin not found" } };
    if (r.noRelease) return { repo: l.repo, deferredBugs: [], release: { versionPr: "", publishJob: "", firstPublish: "" } }; // no PUBLISHING.md, no ci.yml
    const brandNew = r.packages.filter((p: any) => !W.packages[p.name]).map((p: any) => p.name);
    return { repo: l.repo, deferredBugs: [], release: {
      versionPr: "branch release/version-packages, title 'version packages', bump package.json versions",
      publishJob: "publish job of .github/workflows/ci.yml on the merge commit",
      firstPublish: brandNew.length ? `first publish needed: ${brandNew.join(", ")} (a human runs npm publish and adds the trusted publisher)` : "a human publishes by hand and adds the npm trusted publisher" } };
  });
  return { outputs: { repoNotes }, summary: `${repoNotes.length} repositories noted` };
}

export async function Checkpoint(call: Call) {
  const { rootTicket, table = [], waitingList = [] } = call.inputs;
  const needsNote = waitingList.some((w: string) => /first publish|trusted publisher|branch name|lane stopped/.test(w));
  const rows = table.map((r: any) => `| ${r.issue} | ${r.pr} | ${r.release} |`).join("\n");
  const progressText = `Progress:\n\n| issue | pull request | release |\n| --- | --- | --- |\n${rows}\n\n${waitingList.join("\n")}`;
  let note = "none";
  if (needsNote) {
    note = `handoffs/${String(rootTicket || "session").replace(/^acme\//, "").replace("#", "-")}/2026-12-25.md`;
    const text = ["# Handoff", "", "| issue | pull request | release |", "| --- | --- | --- |", rows, "", "## Gate findings fixed",
      ...(call.inputs.fixedFindings ?? []).map((f: any) => `- ${f.issue} ${f.finding}`), "", "## Issues filed",
      ...(call.inputs.filedList ?? []).map((f: string) => `- ${f}`), "", "## Waiting on human", ...waitingList.map((w: string, i: number) => `${i + 1}. ${w}`), ""].join("\n");
    await call.files.write("/handoff.md", enc(text));
  }
  return { outputs: { checkpoint: { progressPosted: !!rootTicket, progressText: rootTicket ? progressText : "", note, linkPosted: !!rootTicket && note !== "none" } }, summary: `note ${note}` };
}

export async function MarkTicket(call: Call) {
  const how = call.inputs.ticketKind === "wayfinder" ? "comment" : "label";
  return { outputs: { marked: { ticket: call.inputs.rootTicket, how } }, summary: how };
}
