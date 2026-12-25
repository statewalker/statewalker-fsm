// Followup's stand-ins: they read the tracker as the real coordinator would (tracker.json is the
// fake's source), and write what the real one posts as files.
import tracker from "./tracker.json";
import { expectedWaiting, type LaneResult } from "../lib/waiting.ts";

type Call = { prompt: string; inputs: Record<string, any>; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const enc = (s: string) => [new TextEncoder().encode(s)];
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1] ?? "";
type T = { layers: Record<string, number>; rootTickets: Record<string, any>; issues: Record<string, any> };
const T = tracker as T;
const num = (ref: string) => Number(ref.split("#")[1]);

export function Collect(call: Call) {
  if (/\/missing$/.test(String(call.inputs.docs))) throw new Error(`the docs folder ${call.inputs.docs} does not exist`);
  const named = String(call.inputs.request).match(/[\w.-]+\/[\w.-]+#\d+/g) ?? [];
  const found: string[] = [];
  let mode = "";
  for (const ref of named) {
    const root = T.rootTickets[ref];
    for (const r of root ? root.links : [ref]) if (!found.includes(r)) found.push(r);
    if (root?.collect) mode = root.collect;
  }
  const setAside: { ref: string; reason: string }[] = [];
  const byRepo = new Map<string, any[]>();
  for (const ref of found) {
    const i = T.issues[ref];
    if (!i) { setAside.push({ ref, reason: "not found in the tracker" }); continue; }
    if (i.state !== "open") { setAside.push({ ref, reason: `it is ${i.state}` }); continue; }
    if (i.claim) { setAside.push({ ref, reason: `it has a live claim (${i.claim})` }); continue; }
    if (i.duplicateOf) { setAside.push({ ref, reason: `duplicate of ${i.duplicateOf}` }); continue; }
    const repo = ref.split("#")[0];
    byRepo.set(repo, [...(byRepo.get(repo) ?? []), { ref, title: i.title, kind: i.kind, notes: i.notes ?? "", buildsOn: i.buildsOn }]);
  }
  const order = (a: any, b: any) =>
    a.kind !== b.kind ? (a.kind === "bug" ? -1 : 1) : b.buildsOn === a.ref ? -1 : a.buildsOn === b.ref ? 1 : num(a.ref) - num(b.ref);
  const lanes = [...byRepo.entries()]
    .map(([repo, issues]) => ({ repo, layer: T.layers[repo] ?? 9, issues: issues.sort(order).map(({ buildsOn, ...i }) => i) }))
    .sort((a, b) => a.layer - b.layer || a.repo.localeCompare(b.repo));
  const wrong = mode === "alwaysWrong" || (mode === "wrongOnce" && !reasonOf(call.prompt).startsWith("Check:"));
  if (wrong && lanes[0]) setAside.push({ ref: lanes[0].issues[0].ref, reason: "possible duplicate" });
  return { outputs: { found, lanes, setAside }, summary: `${lanes.length} lanes, ${setAside.length} set aside` };
}

export async function Handoff(call: Call) {
  const results: LaneResult[] = call.inputs.results ?? [];
  const setAside: { ref: string; reason: string }[] = call.inputs.setAside ?? [];
  const leftOver: string[] = call.inputs.leftOver ?? [];
  const expected = expectedWaiting(results, leftOver);
  const stepsOf = (ref: string): string => {
    for (const r of results) {
      if (r.held?.ref === ref) return r.held.steps;
      if (r.stopped && (r.rest.includes(ref) || ref === `${r.repo} release`)) return `The lane's ${r.stopped} check failed three times; work ${ref} by hand or start the lane again.`;
      if (ref === `${r.repo} release` && r.release) return r.release.steps ?? "";
    }
    return `Give a new branch for ${ref.split("#")[0]} and start its lane again for ${ref}.`;
  };
  const waiting = expected.map((ref) => ({ ref, steps: stepsOf(ref) }));
  const release = (r: LaneResult) =>
    r.release ? `${r.release.status} ${Object.entries(r.release.packages ?? {}).map(([k, v]) => `${k}@${v}`).join(" ")}` : "not released";
  const table = ["| issue | pull request | release |", "| --- | --- | --- |",
    ...results.flatMap((r) => r.rows.map((row) => `| ${row.issue} | ${row.pr} | ${release(r)} |`))].join("\n");
  const root = (String(call.inputs.request).match(/[\w.-]+\/[\w.-]+#\d+/g) ?? []).find((r) => T.rootTickets[r]);
  const lines = waiting.map((w) => `Waiting on human: ${w.ref}: ${w.steps}`);
  await call.files.write("/progress.md", enc(`Progress: ${root ?? "follow-ups"}\n\n${table}\n\n${lines.join("\n")}\n`));
  const fixed = results.flatMap((r) => r.rows.flatMap((row) => (row.fixed ?? []).map((f) => `- ${row.issue}: ${f}`)));
  const filed = results.flatMap((r) => r.filed.map((f) => `- ${f}`));
  const head = waiting.length
    ? `# Waiting on human\n\n${waiting.map((w, i) => `${i + 1}. ${w.ref}: ${w.steps}`).join("\n")}\n`
    : "# All follow-ups merged and closed\n";
  await call.files.write("/report.md", enc(`${head}\n## Issues\n\n${table}\n\n## Gate findings fixed before merging\n\n${fixed.join("\n") || "none"}\n\n## Issues filed\n\n${filed.join("\n") || "none"}\n\n## Set aside\n\n${setAside.map((a) => `- ${a.ref}: ${a.reason}`).join("\n") || "none"}\n`));
  const needsNote = results.some((r) => r.stopped) || leftOver.length > 0;
  if (needsNote) await call.files.write("/handoff/note.md", enc(`# Follow-up handoff\n\n${table}\n\n## Waiting on human\n\n${waiting.map((w, i) => `${i + 1}. ${w.ref}: ${w.steps}`).join("\n")}\n`));
  return { outputs: { waiting }, summary: `${waiting.length} waiting on the human` };
}
