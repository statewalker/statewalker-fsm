// Followup's stand-ins. They read the tracker through a JSON copy kept beside them (the fake's source: fixtures/setup.sh writes it),
// deciding only from what the real agent also gets: the request, the tracker, the docs, the lane results.
import world from "./tracker.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
type Issue = { ref: string; number: number; title: string; kind: string; buildsOn: string[]; risk: string };

const W = world as any;
const enc = (s: string) => [new TextEncoder().encode(s)];
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1] ?? "";
const REF = /[\w.-]+\/[\w.-]+#\d+/g;
async function readText(call: Call, p: string) {
  let s = "";
  for await (const c of call.files.read(p)) s += new TextDecoder().decode(c);
  return s;
}

function order(issues: Issue[]): Issue[] {
  const left = [...issues];
  const out: Issue[] = [];
  while (left.length) {
    const ready = left.filter((i) => i.buildsOn.every((b) => out.some((o) => o.ref === b) || !left.some((o) => o.ref === b)));
    const pool = ready.length ? ready : left;
    pool.sort((a, b) => (a.kind === "bug" ? 0 : 1) - (b.kind === "bug" ? 0 : 1) || a.number - b.number);
    out.push(pool[0]);
    left.splice(left.indexOf(pool[0]), 1);
  }
  return out;
}

export async function Collect(call: Call) {
  const request = String(call.inputs.request ?? "").trim();
  const single = /^[\w.-]+\/[\w.-]+#\d+$/.test(request) ? W.issues[request] : undefined;
  const isRoot = Boolean(single && (single.comments ?? []).some((c: any) => /follow-ups:/i.test(c.body)));
  if (/^[\w.-]+\/[\w.-]+#\d+$/.test(request) && !single) throw new Error(`${request} does not exist on the tracker`);
  const refs: string[] = isRoot
    ? [...new Set<string>(single.comments.flatMap((c: any) => c.body.match(REF) ?? []))]
    : [...new Set<string>(request.match(REF) ?? [])];
  const setAside: { ref: string; reason: string }[] = [];
  const byRepo = new Map<string, Issue[]>();
  for (const ref of refs) {
    const it = W.issues[ref];
    if (!it) { setAside.push({ ref, reason: "not found on the tracker" }); continue; }
    if (it.state !== "open") { setAside.push({ ref, reason: "closed" }); continue; }
    const claim = [...(it.comments ?? [])].reverse().find((c: any) => /^Claimed by|^Released claim/.test(c.body));
    if (claim && /^Claimed by/.test(claim.body)) { setAside.push({ ref, reason: `live claim: ${claim.body}` }); continue; }
    const dup = /Duplicate of ([\w.-]+\/[\w.-]+#\d+)/.exec(it.body ?? "");
    if (dup || (it.labels ?? []).includes("duplicate")) { setAside.push({ ref, reason: `duplicate of ${dup?.[1] ?? "another issue"}` }); continue; }
    const repo = ref.split("#")[0];
    const issue: Issue = {
      ref, number: Number(ref.split("#")[1]), title: it.title, kind: (it.labels ?? []).includes("feature") ? "feature" : "bug",
      buildsOn: [...((it.body ?? "").match(/Builds on ([\w.-]+\/[\w.-]+#\d+)/g) ?? [])].map((s) => s.replace("Builds on ", "")),
      risk: /Risk: (.*)/.exec(it.body ?? "")?.[1]?.replace(/\.$/, "") ?? "",
    };
    byRepo.set(repo, [...(byRepo.get(repo) ?? []), issue]);
  }
  // A slip keyed by the request: the listing order kept on the first visit ("once") or every visit ("always").
  const slip = W.standIn.collectSlips[request];
  const keepListing = slip === "always" || (slip === "once" && !reasonOf(call.prompt).startsWith("Check:"));
  let lanes = [...byRepo.entries()].map(([repo, issues]) => ({ repo, layer: W.projects[repo] ?? 99, issues: keepListing ? issues : order(issues) }));
  if (!keepListing) lanes = lanes.sort((a, b) => a.layer - b.layer || a.repo.localeCompare(b.repo));
  const collection = {
    rootTicket: isRoot ? request : "",
    ticketKind: isRoot ? ((single.labels ?? []).includes("wayfinder") ? "wayfinder" : "ticket") : "none",
    checked: refs, lanes, setAside,
  };
  return { outputs: { collection }, summary: `${lanes.length} lanes, ${setAside.length} set aside.` };
}

export async function Claim(call: Call) {
  const refs: string[] = (call.inputs.lanes ?? []).flatMap((l: any) => l.issues.map((i: any) => i.ref));
  const claimed = refs.filter((r) => !W.issues[r]?.locked);
  const refused = refs.filter((r) => W.issues[r]?.locked).map((ref) => ({ ref, reason: "the issue is locked: the comment was refused" }));
  return { outputs: { claims: { claimed, refused } }, summary: `Claimed ${claimed.length}.` };
}

export async function Prepare(call: Call) {
  const repos = (call.inputs.lanes ?? []).map((l: any) => {
    const r = W.repos[l.repo] ?? { packages: [], publishing: false };
    const deferredBugs = Object.entries(W.issues)
      .filter(([ref, it]: [string, any]) => ref.startsWith(`${l.repo}#`) && it.state === "open" && (it.labels ?? []).includes("deferred"))
      .map(([ref]) => ref);
    const release = r.publishing ? W.release : { versionPr: "", publishJob: "", firstPublish: "" }; // no PUBLISHING.md nor ci.yml
    return { repo: l.repo, deferredBugs, packages: r.packages, release };
  });
  return { outputs: { preparation: { repos } }, summary: `Prepared ${repos.length}.` };
}

export async function Handoff(call: Call) {
  const root = String(call.inputs.rootTicket ?? "");
  const waiting: string[] = call.inputs.waitingList ?? [];
  const results: any[] = call.inputs.laneResults ?? [];
  const locked = root && W.issues[root]?.locked;
  const handoff: Record<string, string> = { checkpoint: "", note: "", noteComment: "", label: "none", wayfinderComment: "" };
  if (root && !locked) handoff.checkpoint = `${root}/comments/progress`;
  // The issues hold what is left unless it spans several items: then a note.
  if (waiting.length >= 2) {
    const progress = await readText(call, "/progress.md");
    const table = progress.split("\n").filter((l) => l.startsWith("|")).join("\n");
    const fixed = results.flatMap((r) => (r.merged ?? []).flatMap((m: any) => (m.fixed ?? []).map((f: any) => `- ${m.ref}: ${f.row}`)));
    const filed = results.flatMap((r) => r.filed ?? []).map((f: string) => `- ${f}`);
    const note = `# Handoff\n\n${table}\n\n## Gate findings fixed before merging\n\n${fixed.join("\n") || "- none"}\n\n## Issues filed\n\n${filed.join("\n") || "- none"}\n\n## Waiting on human\n\n${waiting.map((w, i) => `${i + 1}. ${w.replace(/^Waiting on human: /, "")}`).join("\n")}\n`;
    await call.files.write("/handoff-note.md", enc(note));
    handoff.note = "handoffs/followup/handoff-note.md";
    if (root && !locked) handoff.noteComment = `${root}/comments/note-link`;
  }
  if (root && !locked && waiting.length) {
    if (call.inputs.ticketKind === "wayfinder") handoff.wayfinderComment = `${root}/comments/waiting`;
    else handoff.label = "ready-for-human";
  }
  return { outputs: { handoff }, summary: "Handed off." };
}
