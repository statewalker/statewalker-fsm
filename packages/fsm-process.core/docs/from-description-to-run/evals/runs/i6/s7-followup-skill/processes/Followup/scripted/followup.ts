// Scripted stand-ins of Followup's agent states. Collect reads the tracker as the real agent
// would (a JSON copy of the fake, tracker.json); Handoff builds the checkpoint from the lanes.
import tracker from "./tracker.json";

type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};
const enc = (s: string) => [new TextEncoder().encode(s)];
type Issue = { title: string; kind: string; state: string; claim: string | null; duplicateOf?: string; dependsOn?: string[]; notes?: string; risk?: string };
const T = tracker as unknown as { layers: Record<string, number>; tickets: Record<string, { links: string[]; wayfinder: boolean }>; issues: Record<string, Issue> };
const num = (ref: string) => Number(ref.split("#")[1]);
const repoOf = (ref: string) => ref.split("#")[0];

export async function Collect(call: Call) {
  const text: string = input(call.prompt, "request")?.issues ?? "";
  const named = text.match(/[\w.-]+\/[\w.-]+#\d+/g) ?? [];
  if (!named.length) throw new Error("The request names no ticket or issue.");
  const refs: string[] = [];
  for (const ref of named) {
    const ticket = T.tickets[ref];
    if (ticket) refs.push(...ticket.links);
    else if (T.issues[ref]) refs.push(ref);
    else throw new Error(`${ref} does not exist in the tracker.`);
  }
  const setAside: { ref: string; reason: string }[] = [];
  const keep: string[] = [];
  for (const ref of [...new Set(refs)]) {
    const i = T.issues[ref];
    if (i.state !== "open") setAside.push({ ref, reason: "closed" });
    else if (i.claim) setAside.push({ ref, reason: `live claim: ${i.claim}` });
    else if (i.duplicateOf) setAside.push({ ref, reason: `duplicate of ${i.duplicateOf}` });
    else keep.push(ref);
  }
  const byRepo = new Map<string, string[]>();
  for (const ref of keep) byRepo.set(repoOf(ref), [...(byRepo.get(repoOf(ref)) ?? []), ref]);
  const order = (list: string[]) => {
    const base = [...list].sort((a, b) => (T.issues[a].kind === "bug" ? 0 : 1) - (T.issues[b].kind === "bug" ? 0 : 1) || num(a) - num(b));
    const out: string[] = [];
    const place = (r: string) => {
      if (out.includes(r)) return;
      for (const dep of T.issues[r].dependsOn ?? []) if (list.includes(dep)) place(dep);
      out.push(r);
    };
    base.forEach(place);
    return out;
  };
  const lanes = [...byRepo.entries()]
    .map(([repo, list]) => ({
      repo, layer: T.layers[repo] ?? 99,
      issues: order(list).map((ref) => ({ ref, title: T.issues[ref].title, kind: T.issues[ref].kind, notes: [T.issues[ref].notes, T.issues[ref].risk && `risk: ${T.issues[ref].risk}`].filter(Boolean).join("; ") })),
    }))
    .sort((a, b) => a.layer - b.layer || a.repo.localeCompare(b.repo));
  return { outputs: { lanes, setAside }, summary: `${lanes.length} lanes, ${setAside.length} set aside` };
}

type LaneResult = { repo: string; status: string; items: { ref: string; status: string; pr?: string; fixed?: string[] }[]; filed: { ref: string; title: string }[]; waiting: { ref: string; steps: string }[] };
export async function Handoff(call: Call) {
  const results: LaneResult[] = input(call.prompt, "laneResults") ?? [];
  const setAside: { ref: string; reason: string }[] = input(call.prompt, "setAside") ?? [];
  const named: string = input(call.prompt, "request")?.issues ?? "";
  const root = (named.match(/[\w.-]+\/[\w.-]+#\d+/g) ?? []).find((r) => T.tickets[r]);
  const waitingList = results.flatMap((r) => r.waiting);
  const rows = results.flatMap((r) => r.items.map((i) => `| ${i.ref} | ${i.pr ?? "-"} | ${i.status} |`));
  const table = ["| Issue | Pull request | Result |", "| --- | --- | --- |", ...rows, ...setAside.map((s) => `| ${s.ref} | - | set aside: ${s.reason} |`)].join("\n");
  const waitingLines = waitingList.map((w, n) => `${n + 1}. Waiting on human: ${w.ref}: ${w.steps}`).join("\n");
  const progress = `Progress:\n\n${table}\n${waitingLines ? "\n" + waitingLines + "\n" : ""}`;
  const fixed = results.flatMap((r) => r.items.flatMap((i) => (i.fixed ?? []).map((f) => `- ${i.ref}: ${f}`)));
  const filed = results.flatMap((r) => r.filed.map((f) => `- ${f.ref}: ${f.title}`));
  const needNote = results.some((r) => r.status === "stopped" || r.status === "notPrepared");
  if (needNote) {
    const note = `# Handoff\n\n## Issues\n\n${table}\n\n## Gate findings fixed\n\n${fixed.join("\n") || "- none"}\n\n## Filed\n\n${filed.join("\n") || "- none"}\n\n## Waiting on human\n\n${waitingLines || "none"}\n`;
    await call.files.write("/handoff.md", enc(note));
  }
  const wayfinder = root ? T.tickets[root].wayfinder : false;
  const comments = [progress];
  if (needNote) comments.push(`Handoff note: handoffs/${(root ?? "followup").replace(/[^\w]+/g, "-")}.md`);
  if (waitingList.length && wayfinder) comments.push(`Waiting on human: ${waitingList.map((w) => w.ref).join(", ")}`);
  const label = waitingList.length && !wayfinder ? "ready-for-human" : null;
  const blocked = waitingList.length ? `Blocked on you:\n\n${waitingLines}\n\n` : "Nothing is blocked on you.\n\n";
  await call.files.write("/report.md", enc(`${blocked}## Progress\n\n${table}\n`));
  return { outputs: { waitingList, checkpoint: { root: root ?? null, progress, label, comments } }, summary: `${waitingList.length} waiting` };
}
