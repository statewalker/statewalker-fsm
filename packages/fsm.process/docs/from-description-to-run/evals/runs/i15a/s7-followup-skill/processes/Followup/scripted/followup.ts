// Stand-ins of the coordinator's agent states. They read the tracker as the real agent would (forge issue view),
// from a JSON copy of the fake (tracker.json, the fake's source).
import tracker from "./tracker.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];
const text = async (chunks: AsyncIterable<Uint8Array>) => { let s = ""; const d = new TextDecoder(); for await (const c of chunks) s += d.decode(c, { stream: true }); return s; };
type TIssue = { title: string; state: string; labels: string[]; claim: { by: string; live: boolean } | null; duplicateOf?: string; buildsOn?: string; body: string };
const issues = tracker.issues as Record<string, TIssue>;
const tickets = tracker.tickets as Record<string, { type: string; links: string[] }>;
const layers = tracker.layers as Record<string, number>;

export async function Collect(call: Call) {
  const world = String(call.inputs.world ?? "");
  if (/\/missing$/.test(world)) throw new Error(`no world at ${world}: the process documents and the tracker cannot be read`);
  const request = String(call.inputs.request ?? "").trim();
  const refs = tickets[request] ? tickets[request].links : request.split(/[\s,]+/).filter(Boolean);
  const setAside: { ref: string; reason: string }[] = [];
  const byRepo: Record<string, any[]> = {};
  for (const ref of refs) {
    const i = issues[ref];
    if (!i) { setAside.push({ ref, reason: "not found in the tracker" }); continue; }
    if (i.state !== "open") { setAside.push({ ref, reason: `it is ${i.state}` }); continue; }
    if (i.claim?.live) { setAside.push({ ref, reason: `it has a live claim by ${i.claim.by}` }); continue; }
    if (i.duplicateOf) { setAside.push({ ref, reason: `it is a duplicate of ${i.duplicateOf}` }); continue; }
    const repo = ref.split("#")[0];
    const risk = /Risk: ([^\n]*)/.exec(i.body)?.[1];
    const notes = [risk ? `risk: ${risk}` : "", /First publish needed/i.test(i.body) ? "first publish needed" : ""].filter(Boolean).join("; ");
    (byRepo[repo] ??= []).push({ ref, number: Number(ref.split("#")[1]), kind: i.labels.includes("bug") ? "bug" : "feature", title: i.title, ...(i.buildsOn ? { buildsOn: i.buildsOn } : {}), notes });
  }
  const lanes = Object.entries(byRepo)
    .map(([repo, list]) => {
      const rest = [...list].sort((a, b) => (a.kind === b.kind ? a.number - b.number : a.kind === "bug" ? -1 : 1));
      const ordered: any[] = [];
      while (rest.length) {
        const k = rest.findIndex((x) => !rest.some((y) => y.ref === x.buildsOn));
        ordered.push(...rest.splice(k < 0 ? 0 : k, 1));
      }
      return { repo, layer: layers[repo] ?? 9, issues: ordered };
    })
    .sort((a, b) => a.layer - b.layer || a.repo.localeCompare(b.repo));
  const md = ["# Lanes", "", ...lanes.flatMap((l) => [`## ${l.repo} (layer ${l.layer})`, ...l.issues.map((i, n) => `${n + 1}. ${i.ref} ${i.kind}: ${i.title}${i.notes ? ` (${i.notes})` : ""}`), ""]), "# Set aside", "", ...setAside.map((s) => `- ${s.ref}: ${s.reason}`), ""].join("\n");
  await call.files.write("/lanes.md", enc(md));
  return { outputs: { lanes, setAside }, summary: `${lanes.length} lanes, ${setAside.length} set aside` };
}

export async function Handoff(call: Call) {
  const results = JSON.parse((await text(call.files.read("/results.json"))) || "{}");
  const request = String(call.inputs.request ?? "");
  const rows: string[] = [];
  const waiting: string[] = [];
  const fixed: string[] = [];
  const filed: string[] = [];
  let restSetAside = false;
  for (const l of results.lanes ?? []) {
    if (l.missing) { waiting.push(`${l.repo} — the lane ended without its result: rerun its lane`); continue; }
    for (const i of l.issues ?? []) {
      rows.push(`| ${i.ref} | ${i.pr ? `${l.repo}#${i.pr}` : "—"} | ${i.status === "merged" ? l.release?.status ?? "not reached" : i.status} |`);
      if (i.status === "waiting") waiting.push(`${i.ref} — ${i.comment?.replace(/^Waiting on human:\s*/, "").split("\n")[0] ?? "see its issue"}`);
      if (i.status === "setAside") { waiting.push(`${i.ref} — set aside when the lane stopped: give a new branch to resume it`); restSetAside = true; }
      if (i.status === "not reached") waiting.push(`${i.ref} — not reached: the lane stopped before it`);
      for (const f of i.fixed ?? []) fixed.push(`${i.ref}: ${f}`);
      filed.push(...(i.filed ?? []));
    }
    if (l.release?.status && l.release.status !== "released") waiting.push(`${l.repo} — release ${l.release.status}${l.release.steps ? `: ${String(l.release.steps).split("\n")[0]}` : ""}`);
  }
  const set = (results.setAside ?? []).map((s: any) => `- ${s.ref}: ${s.reason}`);
  const progress = ["Progress:", "", "| issue | pull request | release |", "|---|---|---|", ...rows, "", ...waiting.map((w) => `Waiting on human: ${w}`), ...(set.length ? ["", "Set aside:", ...set] : []), ""].join("\n");
  await call.files.write("/progress.md", enc(progress));
  const note = restSetAside || waiting.length > 1;
  if (note)
    await call.files.write(
      "/handoff.md",
      enc(["# Handoff", "", "## Issues", "", "| issue | pull request | release |", "|---|---|---|", ...rows, "", "## Fixed before merging", "", ...(fixed.length ? fixed.map((f) => `- ${f}`) : ["None."]), "", "## Filed", "", ...(filed.length ? filed.map((f) => `- ${f}`) : ["None."]), "", "## Waiting on human", "", ...waiting.map((w, n) => `${n + 1}. ${w}`), ""].join("\n")),
    );
  const wayfinder = tickets[request]?.type === "wayfinder";
  const label = waiting.length === 0 ? "none" : wayfinder ? "wayfinder-comment" : "ready-for-human";
  const report = [waiting.length ? `Blocked on you: ${waiting.length} item(s)` : "Nothing is blocked on you.", ...waiting.map((w, n) => `${n + 1}. ${w}`), "", "Progress posted on " + request + (note ? "; handoff note committed." : "."), ""].join("\n");
  await call.files.write("/report.md", enc(report));
  return { outputs: { handoff: { progressPosted: true, note, label } }, summary: label };
}
