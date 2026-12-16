// Scripted stand-ins for Lane's agent states. Their judgments (CI result, review findings, the
// judge's severities) sit in judgments.json, keyed by the fake's ids (issue refs, finding ids).
import world from "./world.json";
import table from "./judgments.json";

type Call = { prompt: string; inputs: Record<string, any>; files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
type Finding = { id: string; title: string; class: string; severity: string; failOpen: boolean; productionPath: boolean };
type T = { fix: Record<string, { ci?: string; filed?: string[]; missing?: boolean }>; reviews: Record<string, Finding[][]>;
  judge: Record<string, { severity: string; fix: boolean; wrongFirst?: string; always?: string; reproduce?: boolean; human?: string }> };
type W = { repos: Record<string, { packages: { name: string; version: string; isNew?: boolean }[] }> };
const t = table as unknown as T;
const w = world as unknown as W;
const enc = (s: string) => [new TextEncoder().encode(s)];
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1] ?? "";
const sha = (s: string) => {
  let h = 0x811c9dc5, out = "";
  for (let r = 0; r < 5; r++) { for (const c of s + r) { h ^= c.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; } out += h.toString(16).padStart(8, "0"); }
  return out;
};

export async function Fix(call: Call) {
  const issue = call.inputs.issue as { ref: string };
  const row = t.fix[issue.ref] ?? {};
  if (row.missing) throw new Error(`the code ${issue.ref} names does not exist in the checkout: nothing to fix`);
  const n = Number(issue.ref.split("#")[1]);
  return { outputs: { ref: issue.ref, pr: String(100 + n), headSha: sha(`${issue.ref}@${call.inputs.branch}`), ci: row.ci ?? "green", filed: row.filed ?? [] }, summary: `PR for ${issue.ref}` };
}

export async function VersionPr(call: Call) {
  const repo = String(call.inputs.repo);
  const packages = (w.repos[repo]?.packages ?? []).map((p) => {
    if (p.isNew) return { name: p.name, version: "0.1.0", isNew: true };
    const [a, b] = p.version.split(".").map(Number);
    return { name: p.name, version: `${a}.${b + 1}.0`, isNew: false };
  });
  return { outputs: { vpr: "900", vheadSha: sha(`version:${repo}`), vci: "green", packages }, summary: `version PR for ${repo}` };
}

export async function Review(call: Call) {
  const current = call.inputs.current as { ref: string; headSha: string };
  const earlier: unknown[] = call.inputs.earlierFindings ?? [];
  const passes = t.reviews[current.ref] ?? [];
  const findings = earlier.length < passes.length ? passes[earlier.length] : [];
  const text = [`# Review of ${current.ref} at ${current.headSha}`, "", ...(findings.length ? findings.map((f) => `- ${f.id} (class ${f.class}, ${f.severity}${f.failOpen ? ", fails open" : ""}${f.productionPath ? "" : ", not through the production path"}): ${f.title}`) : ["No findings."])].join("\n") + "\n";
  await call.files.write("/review.md", enc(text));
  return { outputs: { findings, reviewedSha: current.headSha, rfiled: [] }, summary: `${findings.length} findings` };
}

export async function Judge(call: Call) {
  const findings: Finding[] = call.inputs.findings ?? [];
  const pass = Number(call.inputs.pass ?? 1);
  const reason = reasonOf(call.prompt);
  const judged = findings.map((f) => {
    const j = t.judge[f.id] ?? { severity: f.severity, fix: false };
    const corrected = reason.includes(`finding ${f.id} `);
    const severity = j.always ?? (j.wrongFirst && !corrected ? j.wrongFirst : j.severity);
    return { id: f.id, severity, reason: j.human ?? `${f.title}: ${severity} by the rubric`, fix: j.fix,
      row: j.fix ? `| ${f.id} | ${severity} | fixed |` : "", gateLine: j.fix ? `<!-- gate: ${f.id} ${severity} fixed -->` : "", human: j.human, reproduce: j.reproduce };
  });
  let decision = "merge";
  if (judged.some((j) => j.human)) decision = "waitOnHuman";
  else if (judged.some((j) => j.reproduce)) decision = pass >= 3 ? "waitOnHuman" : "reproduce";
  else if (judged.some((j) => j.severity === "critical")) decision = pass >= 3 ? "waitOnHuman" : "reverify";
  else if (judged.some((j) => j.fix)) decision = "fixThenMerge";
  const text = ["# Verdict", "", ...judged.map((j) => `- ${j.id}: ${j.severity}. ${j.reason}${j.fix ? `\n  record row: ${j.row}\n  ${j.gateLine}` : ""}`),
    "", `Decision: ${decision}`, ...judged.filter((j) => j.human).map((j) => `Waiting on human: ${j.human}`)].join("\n") + "\n";
  await call.files.write("/verdict.md", enc(text));
  return { outputs: { decision, judged: judged.map(({ human, reproduce, ...j }) => j) }, summary: decision };
}

export async function FixFindings(call: Call) {
  const current = call.inputs.current as { headSha: string };
  return { outputs: { fixHeadSha: sha(`${current.headSha}+fix`), fixCi: "green" }, summary: "fixes pushed" };
}

export async function MergeIssue(call: Call) {
  const current = call.inputs.current as { ref: string; pr: string; headSha: string };
  const fixed: { id: string; row: string; gateLine: string }[] = call.inputs.fixedFindings ?? [];
  const text = [`Posted the gate record on PR #${current.pr}:`, "", "| Finding | Severity | Status |", "| --- | --- | --- |",
    ...(fixed.length ? fixed.map((f) => f.row) : ["| - | - | no findings |"]), ...fixed.map((f) => f.gateLine),
    "", `Merged PR #${current.pr} with expectedHeadSha ${current.headSha}.`, `Closed ${current.ref}.`].join("\n") + "\n";
  await call.files.write("/posted.md", enc(text));
  return { outputs: { mergedRef: current.ref, mergeSha: sha(`merge:${current.headSha}`) }, summary: `merged ${current.ref}` };
}

export async function Park(call: Call) {
  const current = call.inputs.current as { ref: string; pr: string; kind: string };
  const steps = `${call.inputs.parkReason}. Decide on PR #${current.pr}: fix it by hand, or close it; it blocks the lane's branch.`;
  const where = current.kind === "release" ? `version PR #${current.pr}` : current.ref;
  await call.files.write("/posted.md", enc(`Commented on ${where}: Waiting on human: ${steps}\nLeft PR #${current.pr} open.\n`));
  return { outputs: { parkedRef: current.ref, steps }, summary: `parked ${current.ref}` };
}
