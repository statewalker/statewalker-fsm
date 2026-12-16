// Lane's scripted stand-ins. What a real agent finds in a repository (a red CI, a reviewer's
// findings, a judgment got wrong) is a table keyed by the issue's ref (cases.json).
import cases from "./cases.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
type Finding = { id: string; title: string; claimedSeverity: string; failsOpen?: boolean; grantsAuthority?: boolean; productionPath?: boolean };
type Case = {
  review?: Finding[];
  afterFix?: Finding[] | "same";
  afterReproduce?: Finding[];
  judge?: "wrongOnce" | "alwaysWrong";
  ci?: string;
  blocker?: string;
  implement?: string;
  filed?: string[];
};

const enc = (s: string) => [new TextEncoder().encode(s)];
const parse = (v: unknown): any => (typeof v === "string" ? JSON.parse(v) : v);
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];
const caseOf = (ref: string): Case => (cases as Record<string, Case>)[ref] ?? {};
/** A stable 40-hex SHA for a text. */
function sha(text: string) {
  let h = 2166136261;
  let out = "";
  for (let round = 0; out.length < 40; round++) {
    for (const c of `${round}:${text}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    out += h.toString(16).padStart(8, "0");
  }
  return out.slice(0, 40);
}
const prOf = (ref: string) => 100 + Number(ref.split("#")[1] ?? 0);

export async function Implement(call: Call) {
  const cur = parse(call.inputs.current) as { ref: string };
  const c = caseOf(cur.ref);
  if (c.implement === "fails") throw new Error(`${cur.ref}: the file the issue names does not exist`);
  const pr = prOf(cur.ref);
  if (c.ci === "red")
    return {
      outputs: { pr, headSha: sha(`${cur.ref}:1`), ci: "red", filed: [], blocker: (c.blocker ?? "").replace("{pr}", String(pr)) },
      summary: "CI red",
    };
  return { outputs: { pr, headSha: sha(`${cur.ref}:1`), ci: "green", filed: c.filed ?? [] }, summary: `PR #${pr} green` };
}

export async function Review(call: Call) {
  const cur = parse(call.inputs.current) as { ref: string };
  const c = caseOf(cur.ref);
  const prev = parse(call.inputs.verdict) as { decision?: string } | undefined;
  const again = call.inputs.verdictRef === cur.ref;
  let findings: Finding[] = c.review ?? [];
  if (again && prev?.decision === "reproduce") findings = c.afterReproduce ?? findings.map((f) => ({ ...f, productionPath: true }));
  else if (again && prev?.decision === "fixCritical") findings = c.afterFix === "same" ? findings : (c.afterFix ?? []);
  const text = findings.length
    ? findings.map((f) => `- ${f.id} (${f.claimedSeverity}): ${f.title}`).join("\n")
    : "No findings: the change holds against the attempts in this review.";
  await call.files.write("/review.md", enc(`# Review of PR #${call.inputs.pr} at ${call.inputs.headSha}\n\n${text}\n`));
  return { outputs: { findings, reviewedSha: call.inputs.headSha, reviewFiled: [] }, summary: `${findings.length} finding(s)` };
}

export async function Judge(call: Call) {
  const cur = parse(call.inputs.current) as { ref: string };
  const c = caseOf(cur.ref);
  const findings = (parse(call.inputs.findings) ?? []) as Finding[];
  const corrected = /fails open/.test(reasonOf(call.prompt) ?? "");
  const wrong = c.judge === "alwaysWrong" || (c.judge === "wrongOnce" && !corrected);
  const judged = findings.map((f) => {
    let severity = f.claimedSeverity;
    if (f.grantsAuthority) severity = "critical";
    if (f.failsOpen && !wrong && ["medium", "low", "belowGate"].includes(severity)) severity = "high";
    return { id: f.id, severity, reason: f.grantsAuthority ? "newly grants authority: class d" : f.failsOpen ? "fails open" : "as reported" };
  });
  const toFix = judged.filter((j) => ["critical", "high", "medium"].includes(j.severity));
  const offPath = findings.some((f) => f.productionPath === false);
  const decision = offPath
    ? "reproduce"
    : judged.some((j) => j.severity === "critical")
      ? "fixCritical"
      : toFix.length
        ? "fix"
        : "merge";
  const fixes = toFix.map((j) => ({
    id: j.id,
    row: `| ${j.id} | ${j.severity} | fixed in PR #${call.inputs.pr} |`,
    gateLine: `<!-- gate: ${j.id} ${j.severity} fixed -->`,
  }));
  const verdict = {
    decision,
    findings: judged,
    fixes: decision === "fix" || decision === "fixCritical" ? fixes : [],
    ...(offPath ? { reproduce: "Reproduce the finding through the transport, with the shipped dependencies, not by calling the handler directly." } : {}),
  };
  await call.files.write(
    "/verdict.md",
    enc(`Decision: ${decision}\n\n${judged.map((j) => `- ${j.id}: ${j.severity}: ${j.reason}`).join("\n")}\n\n${fixes.map((f) => `${f.row}\n${f.gateLine}`).join("\n")}\n`),
  );
  return { outputs: { verdict }, summary: decision };
}

export async function Fix(call: Call) {
  const cur = parse(call.inputs.current) as { ref: string };
  return { outputs: { headSha: sha(`${cur.ref}:${call.inputs.headSha}:fix`), fixCi: "green" }, summary: "fixed" };
}

export async function Land(call: Call) {
  return {
    outputs: { landed: { recordPosted: true, merged: true, mergeSha: sha(`merge:${call.inputs.headSha}`), closed: true } },
    summary: "merged and closed",
  };
}

export async function VersionPR(call: Call) {
  const repo = String(call.inputs.repo);
  return { outputs: { pr: 200 + repo.length, headSha: sha(`${repo}:version`), versionCi: "green" }, summary: "version PR green" };
}
