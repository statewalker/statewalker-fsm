// Lane's stand-ins, exported under the state's name: played by default, reproducible offline. Each decides only from what the
// real agent also gets (its inputs, the prompt's last reason), its judgments in a table keyed by the issue or repository.
import table from "./lane.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const T = table as any;
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1] ?? "";
// A fixed 40-hex id per text (what git would derive from the content).
function hex(s: string): string {
  let out = "";
  for (let k = 0; out.length < 40; k++) {
    let h = 2166136261 ^ k;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    out += (h >>> 0).toString(16).padStart(8, "0");
  }
  return out.slice(0, 40);
}

export async function Fix(call: Call) {
  const { issue, repo } = call.inputs;
  const mode = T.fix[issue.ref];
  if (mode === "ciRed") throw new Error(`CI on ${repo} main fails before any change: the build cannot go green`);
  const rev = (call.inputs.gateRecords ?? []).length; // a re-verify fix pushes a new head
  const missingTest = mode === "noTestOnce" && !reasonOf(call.prompt).startsWith("Check:");
  const handback = {
    repo, pr: 100 + Number(issue.number), headSha: hex(`${issue.ref}:head:${rev}`), ticket: issue.ref,
    ci: mode === "ciPending" ? "pending" : "green",
    testSha: missingTest ? "" : hex(`${issue.ref}:test`),
    filed: mode === "flake" ? [T.flakes[issue.ref]] : [],
  };
  return { outputs: { handback }, summary: `Handed back ${repo}#${handback.pr}.` };
}

export async function Review(call: Call) {
  const { subject, head } = call.inputs;
  if (T.malformedReviews.includes(subject.ref)) return { outputs: { findings: { head, items: "none found" } }, summary: "Reviewed." };
  const passes = Number(call.inputs.passes ?? 0); // reviews done so far for this pull request
  const items = (T.reviews[subject.ref] ?? [])[passes] ?? [];
  return { outputs: { findings: { head, items } }, summary: `${items.length} findings.` };
}

export async function Judge(call: Call) {
  const { subject, head, repo } = call.inputs;
  const items: any[] = call.inputs.reviewFindings?.items ?? [];
  const slip = T.judgeSlips[subject.ref];
  const slipped = slip === "always" || (slip === "once" && !reasonOf(call.prompt).startsWith("Check:"));
  const findings = items.map((f) => {
    const severity = f.grantsAuthority ? "critical" : f.failsOpen && !slipped ? "high" : f.claimedSeverity ?? "medium";
    const why = f.grantsAuthority ? "it newly grants authority (class d), data loss or not" : f.failsOpen ? "a below-the-gate note that fails open" : f.outOfScope ? "outside the issue's scope: filed" : "as reported";
    return { id: f.id, severity, class: f.grantsAuthority ? "d" : f.class ?? "none", reason: why, failsOpen: !!f.failsOpen, grantsAuthority: !!f.grantsAuthority, productionPath: f.productionPath !== false };
  });
  const fixes = items
    .filter((f) => !f.grantsAuthority && !f.outOfScope && !f.needsHuman && f.productionPath !== false)
    .map((f) => {
      const sev = findings.find((j) => j.id === f.id)!.severity;
      return { id: f.id, row: `| ${f.id} | ${sev} | ${f.title} | fixed in this pull request |`, gateLine: `<!-- gate: ${subject.ref} ${head.slice(0, 7)} ${f.id} fixed -->` };
    });
  const filed = items.filter((f) => f.outOfScope).map(() => T.filedOutOfScope[subject.ref] ?? `${repo}#900`);
  let decision = "merge";
  let waiting = "";
  let question = "";
  if (items.some((f) => f.needsHuman)) {
    decision = "waitingOnHuman";
    waiting = `${items.find((f) => f.needsHuman).title}: add it in the repository settings, then re-run the failed deploy job`;
  } else if (findings.some((j) => j.severity === "critical")) decision = "reverify";
  else if (items.some((f) => f.productionPath === false)) {
    decision = "reproduce";
    question = `Reproduce the fix for ${items.find((f) => f.productionPath === false).id} through the shipped dependencies (the HTTP transport), not by calling the handler`;
  }
  if (slip === "always") decision = "ship"; // a verdict outside the allowed decisions
  const verdict = { head, decision, findings, fixes, filed, waiting, question };
  return { outputs: { verdict }, summary: `Decision ${decision}.` };
}

export async function Land(call: Call) {
  const { issue, pr, gateVerdict } = call.inputs;
  const landing = {
    ticket: issue.ref, pr, mergedSha: hex(`${issue.ref}:merge`), closed: T.land[issue.ref] !== "notClosed", recordPosted: true,
    fixed: (gateVerdict?.fixes ?? []).map((f: any) => f.id), filed: [],
  };
  return { outputs: { landing }, summary: `Merged #${pr}.` };
}

export async function Park(call: Call) {
  const { subject, repo, pr, waitingReason } = call.inputs;
  const target = subject.kind === "issue" ? subject.ref : `${repo}#${pr}`;
  const silent = T.park[subject.ref] === "noComment";
  const comment = silent ? "" : `Waiting on human: ${waitingReason}. Pull request ${repo}#${pr} stays open; resolve it, then hand the issue back.`;
  return { outputs: { parked: { target, commentId: silent ? "" : `${target}/comments/waiting`, comment } }, summary: "Parked." };
}

export async function VersionPr(call: Call) {
  const { repo, mechanics, reviewedSha } = call.inputs;
  const packages = (mechanics?.packages ?? []).map((p: any) => ({ name: p.name, version: p.published ? "1.1.0" : "0.1.0" }));
  const versionPr = {
    pr: 200, title: "Version Packages", headSha: hex(`${repo}:version:${reviewedSha ?? ""}`),
    ci: T.version[repo] === "ciPending" ? "pending" : "green", packages,
  };
  return { outputs: { versionPr }, summary: `Version pull request ${repo}#200.` };
}

export async function Publish(call: Call) {
  const { repo, versionPr } = call.inputs;
  const mode = T.publish[repo];
  const pkgs: any[] = versionPr?.packages ?? [];
  let publication: any;
  if (mode === "firstPublish")
    publication = { status: "firstPublish", versions: [], comment: `Waiting on human: first publish of ${pkgs[0]?.name}\n\nPublish ${pkgs[0]?.name}@${pkgs[0]?.version} by hand (npm publish --access public), then add its npm trusted publisher for ${repo}, then merge this pull request.`, commentId: `${repo}#${versionPr.pr}/comments/first-publish`, job: "" };
  else if (mode === "trust404")
    publication = { status: "trustMissing", versions: pkgs.map((p) => ({ ...p, npm: false })), comment: `Waiting on human: npm has no trusted publisher for ${repo}.\n\nnpm trust github ${pkgs[0]?.name} --repo ${repo} --workflow release.yml\n\nThen re-run the failed publish job.`, commentId: `${repo}#${versionPr.pr}/comments/trust`, job: "publish-1" };
  else publication = { status: "released", versions: pkgs.map((p) => ({ ...p, npm: mode !== "unconfirmed" })), comment: "", commentId: "", job: "publish-1" };
  return { outputs: { publication }, summary: `Publication ${publication.status}.` };
}
