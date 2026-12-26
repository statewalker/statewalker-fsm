// Followup's stand-ins: they read the fake tracker through tracker.json (fixtures/setup.sh writes the fake from it),
// deciding only from what the real agent reads (the request, the issues, the lanes' results).
import tracker from "./tracker.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
type Meta = { title: string; state: string; kind: string; dependsOn: string[]; risk: string; claim?: string; duplicateOf?: string };
const T = tracker as unknown as {
  repos: Record<string, { layer: number; deferred: string[]; release: Record<string, string> }>;
  tickets: Record<string, { title: string; labels: string[]; followups: string[] }>;
  issues: Record<string, Meta>;
};
const enc = (s: string) => [new TextEncoder().encode(s)];
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];
const repoOf = (ref: string) => ref.split("#")[0];
const num = (ref: string) => Number(ref.split("#")[1]);

export async function Collect(call: Call) {
  const refs = String(call.inputs.request ?? "").match(/[\w.-]+\/[\w.-]+#\d+/g) ?? [];
  const root = refs.length === 1 && T.tickets[refs[0]] ? refs[0] : "";
  const named = root ? T.tickets[root].followups : refs;
  if (!named.length || named.some((r) => !T.issues[r])) throw new Error(`the tracker has no ${named.find((r) => !T.issues[r]) ?? call.inputs.request}`);
  const setAside: { ref: string; reason: string; detail: string }[] = [];
  const kept: string[] = [];
  for (const ref of named) {
    const m = T.issues[ref];
    if (m.state !== "open") setAside.push({ ref, reason: "closed", detail: "the issue is closed" });
    else if (m.claim) setAside.push({ ref, reason: "claimed", detail: m.claim });
    else if (m.duplicateOf) setAside.push({ ref, reason: "duplicate", detail: `duplicate of ${m.duplicateOf}` });
    else kept.push(ref);
  }
  // A first try orders by number only; after the check's reason it applies the rules: bugs first, dependencies before dependents.
  const ruled = reasonOf(call.prompt)?.startsWith("Check:");
  const repos = [...new Set(kept.map(repoOf))].sort((a, b) => T.repos[a].layer - T.repos[b].layer || a.localeCompare(b));
  const lanes = repos.map((repo) => {
    const mine = kept.filter((r) => repoOf(r) === repo);
    let order = [...mine].sort((a, b) => num(a) - num(b));
    if (ruled) {
      const byKind = [...order].sort((a, b) => (T.issues[a].kind === "bug" ? 0 : 1) - (T.issues[b].kind === "bug" ? 0 : 1) || num(a) - num(b));
      const out: string[] = [];
      const visit = (r: string) => { if (out.includes(r)) return; for (const dep of T.issues[r].dependsOn) if (mine.includes(dep)) visit(dep); out.push(r); };
      byKind.forEach(visit);
      order = out;
    }
    return {
      repo, layer: T.repos[repo].layer,
      issues: order.map((ref) => ({ ref, number: num(ref), title: T.issues[ref].title, kind: T.issues[ref].kind, dependsOn: T.issues[ref].dependsOn, risk: T.issues[ref].risk, notes: "" })),
    };
  });
  return { outputs: { lanes, setAside, rootTicket: root }, summary: `${lanes.length} lanes, ${setAside.length} set aside.` };
}

export async function Prepare(call: Call) {
  const prep = (call.inputs.laneList as { repo: string }[]).map(({ repo }) => ({ repo, deferredBugs: T.repos[repo].deferred, release: T.repos[repo].release }));
  return { outputs: { prep }, summary: `Prepared ${prep.length} repositories.` };
}

export async function Draft(call: Call) {
  const results = (call.inputs.results ?? {}) as Record<string, any>;
  const rows: string[] = [];
  const waiting: string[] = [];
  let notStarted = false;
  for (const [repo, r] of Object.entries(results)) {
    const rel = r.release?.status === "released" ? `released ${Object.entries(r.release.versions ?? {}).map(([n, v]) => `${n}@${v}`).join(", ")}` : String(r.release?.status ?? "notStarted");
    for (const i of r.issues ?? []) {
      rows.push(`| ${i.ref} | ${i.pr ? `#${i.pr}` : "none"} ${i.state} | ${rel} |`);
      if (i.state === "notStarted") notStarted = true;
      if (i.state !== "merged") waiting.push(`${i.ref}: ${i.state === "notStarted" ? `not started; its lane is blocked on ${repo}, a new branch is needed` : i.steps ?? i.state}`);
    }
    if (r.release?.status !== "released") waiting.push(`${repo}: release ${r.release?.status ?? "notStarted"}${r.release?.steps ? ` — ${r.release.steps}` : ""}`);
  }
  const numbered = waiting.map((w, i) => `${i + 1}. ${w}`);
  const progress = ["Progress:", "", "| issue | pull request | release |", "| --- | --- | --- |", ...rows, "", ...waiting.map((w) => `Waiting on human: ${w}`), ""].join("\n");
  await call.files.write("/progress.md", enc(progress));
  // handoffs.md: a note only when an issue was never started (no issue holds that work) or a lane failed.
  const noteNeeded = notStarted || Object.values(results).some((r: any) => r.end === "notDone");
  if (noteNeeded) {
    const fixes = Object.values(results).flatMap((r: any) => r.gateFixes ?? []).map((f: any) => `- ${f.what}: ${f.id} — ${f.row ?? ""}`);
    const filed = Object.values(results).flatMap((r: any) => r.filed ?? []).map((f: string) => `- ${f}`);
    await call.files.write("/handoff.md", enc(["# Hand-off", "", "## Issues", "", "| issue | pull request | release |", "| --- | --- | --- |", ...rows, "", "## Gate fixes", "", ...(fixes.length ? fixes : ["- none"]), "", "## Issues filed", "", ...(filed.length ? filed : ["- none"]), "", "## Waiting on human", "", ...numbered, ""].join("\n")));
  }
  const report = [`Blocked on you: ${waiting.length}`, "", ...numbered, "", "Done:", ...rows, "", "Set aside:", ...(call.inputs.asideList ?? []).map((a: any) => `- ${a.ref}: ${a.reason} (${a.detail})`), ""].join("\n");
  await call.files.write("/report.md", enc(report));
  return { outputs: { waiting: numbered, noteNeeded }, summary: `${waiting.length} waiting on human.` };
}

export async function Checkpoint(call: Call) {
  const t = T.tickets[String(call.inputs.ticket)];
  const waiting = (call.inputs.waitingList ?? []) as string[];
  const wayfinder = (t?.labels ?? []).includes("wayfinder");
  const id = (n: number) => `${call.inputs.ticket}#comment-${n}`;
  const checkpoint = {
    progressComment: id(1),
    noteComment: call.inputs.noteNeeded ? id(2) : "",
    labelled: waiting.length > 0 && !wayfinder,
    wayfinder,
    waitingComment: waiting.length && wayfinder ? id(3) : "",
  };
  return { outputs: { checkpoint }, summary: "Checkpointed." };
}
