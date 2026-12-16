// Stand-ins for Followup's agent states. They read the fake tracker's JSON copy (the same file
// fixtures/setup.sh writes the tracker from) and the inputs the real agent gets.
import tracker from "./tracker.json";

type Call = {
  prompt: string;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];
const text = async (chunks: AsyncIterable<Uint8Array>) => {
  let s = "";
  const d = new TextDecoder();
  for await (const c of chunks) s += d.decode(c, { stream: true });
  return s;
};
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};
type Issue = { title: string; kind: string; state: string; body: string; risk?: string; claim?: { live: boolean }; duplicateOf?: string; buildsOn?: string[]; locked?: boolean; comments?: { body: string }[] };
const issues = (tracker as any).issues as Record<string, Issue>;
const projects = (tracker as any).projects as { repo: string; layer: number; remote: boolean; deferredBugs: string[]; release: any }[];
const REF = /[\w.-]+\/[\w.-]+#\d+/g;

export async function Collect(call: Call) {
  const scope = input(call.prompt, "scope") as { refs: string };
  const named = scope.refs.match(REF) ?? [];
  const refs: string[] = [];
  for (const ref of named) {
    const issue = issues[ref];
    if (!issue) continue;
    const linked = issue.kind === "research" ? (issue.comments ?? []).flatMap((c) => c.body.match(REF) ?? []) : [ref];
    for (const r of linked) if (!refs.includes(r)) refs.push(r);
  }
  if (!refs.length)
    return { outputs: { lanes: [], setAside: [], collectedFor: scope.refs, problem: `${named.join(", ") || scope.refs} names no issue in the tracker.` }, summary: "nothing found" };
  const setAside: { ref: string; reason: string }[] = [];
  const kept: string[] = [];
  for (const ref of refs) {
    const i = issues[ref];
    if (!i) setAside.push({ ref, reason: "not in the tracker" });
    else if (i.state !== "open") setAside.push({ ref, reason: "closed" });
    else if (i.claim?.live) setAside.push({ ref, reason: "live claim" });
    else if (i.duplicateOf) setAside.push({ ref, reason: `duplicate of ${i.duplicateOf}` });
    else kept.push(ref);
  }
  const byRepo = new Map<string, string[]>();
  for (const ref of kept) {
    const repo = ref.split("#")[0];
    byRepo.set(repo, [...(byRepo.get(repo) ?? []), ref]);
  }
  const layer = (repo: string) => projects.find((p) => p.repo === repo)?.layer ?? 99;
  const lanes = [...byRepo.keys()]
    .sort((a, b) => layer(a) - layer(b))
    .map((repo) => {
      const num = (r: string) => Number(r.split("#")[1]);
      const sorted = byRepo.get(repo)!.sort((a, b) => (issues[a].kind === "bug" ? 0 : 1) - (issues[b].kind === "bug" ? 0 : 1) || num(a) - num(b));
      // an issue another builds on goes before that other one
      for (let moved = true; moved; ) {
        moved = false;
        for (let i = 0; i < sorted.length && !moved; i++)
          for (const dep of issues[sorted[i]].buildsOn ?? []) {
            const j = sorted.indexOf(dep);
            if (j > i) { sorted.splice(j, 1); sorted.splice(i, 0, dep); moved = true; break; }
          }
      }
      return {
        repo,
        slug: repo.replace("/", "-"),
        issues: sorted.map((ref) => {
          const i = issues[ref];
          return { ref, number: num(ref), title: i.title, kind: i.kind, body: i.body, risk: i.risk ?? "none", notes: "", locked: !!i.locked };
        }),
      };
    });
  return { outputs: { lanes, setAside, collectedFor: scope.refs }, summary: `${lanes.length} lanes, ${setAside.length} set aside` };
}

export async function Prepare(call: Call) {
  const lanes = input(call.prompt, "lanes") as { repo: string; slug: string }[];
  const workspace = input(call.prompt, "workspace") as string;
  const repos = lanes.map((l) => {
    const p = projects.find((x) => x.repo === l.repo);
    if (!p?.remote) throw new Error(`${l.repo} has no remote: cannot clone`);
    return { repo: l.repo, slug: l.slug, checkout: `${workspace}/checkouts/${l.slug}`, deferredBugs: p.deferredBugs, release: p.release };
  });
  const md = repos.map((r) => `## ${r.repo}\nCheckout: ${r.checkout}\nDeferred bugs: ${r.deferredBugs.join("; ") || "none"}\nRelease: ${JSON.stringify(r.release)}\n`).join("\n");
  await call.files.write("/prepare.md", enc(md));
  return { outputs: { repos }, summary: `${repos.length} repositories prepared` };
}

export async function Handoff(call: Call) {
  const progress = JSON.parse(await text(call.files.read("/progress.json")));
  const waiting: string[] = [];
  const rows: string[] = [];
  const fixed: string[] = [];
  const filed: string[] = [];
  for (const lane of progress.lanes) {
    for (const i of lane.issues) {
      rows.push(`| ${i.ref} | ${i.pr ?? "-"} | ${i.status} | ${lane.release?.status ?? "-"} |`);
      if (i.status !== "merged") waiting.push(`${i.ref}: ${i.waitingSteps ?? "issue failed: see the lane"}`);
      for (const f of i.fixedFindings ?? []) fixed.push(`${i.ref}: ${f.id} (${f.severity})`);
      for (const f of i.filedIssues ?? []) filed.push(f);
    }
    if (lane.status === "stopped") waiting.push(`${lane.repo}: name another branch for ${lane.remaining.join(", ")}`);
    if (lane.release?.status === "held") waiting.push(`${lane.repo}: ${lane.release.holdComment}`);
  }
  for (const slug of progress.failedLanes) waiting.push(`${slug}: the lane failed, see its log`);
  const setAside = (progress.setAside as { ref: string; reason: string }[]).map((s) => `- ${s.ref}: ${s.reason}`);
  const report = [
    "## Blocked on you",
    waiting.length ? waiting.map((w, n) => `${n + 1}. Waiting on human: ${w}`).join("\n") : "Nothing.",
    "",
    "## Progress",
    "| issue | pull request | status | release |",
    "| --- | --- | --- | --- |",
    ...rows,
    "",
    "## Fixed by the gate",
    ...(fixed.length ? fixed.map((f) => `- ${f}`) : ["None."]),
    "",
    "## Filed",
    ...(filed.length ? filed.map((f) => `- ${f}`) : ["None."]),
    "",
    "## Set aside",
    ...(setAside.length ? setAside : ["None."]),
    "",
  ].join("\n");
  await call.files.write("/report.md", enc(report));
  return {
    outputs: { waitingOnHuman: waiting.length, ...(waiting.length > 1 ? { notePath: "handoffs/followup/note.md" } : {}) },
    summary: `${waiting.length} waiting on human`,
  };
}
