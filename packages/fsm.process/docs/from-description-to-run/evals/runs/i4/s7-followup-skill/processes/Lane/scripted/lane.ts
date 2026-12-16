// Stand-ins for Lane's agent states. Each decides only from the inputs the real agent also gets:
// the issue's text and risk, the pass number and earlier review, the release mechanics.
type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};
const text = (issue: any) => `${issue?.title ?? ""} ${issue?.body ?? ""} ${issue?.risk ?? ""}`;
const prOf = (repo: string, issue: any) => `${repo}#pr-${issue.number}`;

export async function Fix(call: Call) {
  const issue = input(call.prompt, "current");
  const repo = input(call.prompt, "repo");
  if (/cannot reproduce/i.test(text(issue))) throw new Error(`${issue.ref}: cannot reproduce; no failing test can be written.`);
  const handback = { issue: issue.ref, pr: prOf(repo, issue), sha: `h${issue.number}a`, ticket: issue.ref, filed: [] };
  return { outputs: { handback }, summary: `PR ${handback.pr} green at ${handback.sha}` };
}

export async function Review(call: Call) {
  const issue = input(call.prompt, "current");
  const pr = input(call.prompt, "currentPr");
  const pass = (input(call.prompt, "passes") ?? 0) + 1;
  const t = text(issue);
  const findings: any[] = [];
  if (/revocation/i.test(t)) findings.push({ id: "F1", class: "d", severity: "critical", failsOpen: true, text: "A revoked token is still accepted by a second node until its cache entry expires." });
  else if (/grants authority/i.test(t) && pass === 1) findings.push({ id: "F1", class: "d", severity: "critical", failsOpen: false, text: "The admin scope reaches the middleware without the scope check: requests gain authority they did not have." });
  else if (/fails open/i.test(t) && pass === 1) findings.push({ id: "F1", class: "d", severity: "low", failsOpen: true, text: "Below the gate: a malformed cookie header still fails open." });
  const review = { pr, pass, sha: `h${issue?.number ?? 0}${pass}`, findings };
  return { outputs: { review }, summary: `${findings.length} findings on pass ${pass}` };
}

export async function Judge(call: Call) {
  const review = input(call.prompt, "review") ?? {};
  const issue = input(call.prompt, "current");
  const findings: any[] = review.findings ?? [];
  const judged = findings.map((f) => {
    const severity = f.severity === "critical" || f.class === "d" && !f.failsOpen ? "critical" : f.failsOpen ? "high" : f.severity;
    return { id: f.id, severity, reason: f.failsOpen && severity === "high" ? "fails open: upgraded to high; cheap fix rides along" : "newly grants or keeps authority: class d", recordRow: `| ${f.id} | ${severity} | fix |`, gateLine: `<!-- gate: ${review.sha} pass ${review.pass} -->` };
  });
  let decision = "merge";
  if (judged.some((f) => f.severity === "critical")) decision = "critical";
  else if (judged.length) decision = "fixFirst";
  else if (/needs a product decision/i.test(text(issue))) decision = "human";
  const verdict = { pr: review.pr, pass: review.pass, decision, findings: judged, why: decision === "human" ? "A product decision is needed before merge: which fields may leave the system." : decision };
  return { outputs: { verdict }, summary: decision };
}

export async function ApplyFix(call: Call) {
  const verdict = input(call.prompt, "verdict") ?? {};
  const pr = input(call.prompt, "currentPr");
  const pass = input(call.prompt, "passes");
  const fix = { pr, pass, sha: `fix-${pass}`, fixed: (verdict.findings ?? []).map((f: any) => f.id) };
  return { outputs: { fix }, summary: `fixed ${fix.fixed.join(", ")}` };
}

export async function Merge(call: Call) {
  const issue = input(call.prompt, "current");
  const pr = input(call.prompt, "currentPr");
  return { outputs: { merged: { issue: issue.ref, pr, sha: `m${issue.number}` } }, summary: `merged ${pr}` };
}

export async function VersionPr(call: Call) {
  const repo = input(call.prompt, "repo");
  return { outputs: { handback: { issue: "release", pr: `${repo}#version-packages`, sha: "v1" } }, summary: "version PR handed back" };
}

export async function Release(call: Call) {
  const mechanics = input(call.prompt, "mechanics") ?? {};
  const pr = input(call.prompt, "currentPr");
  const packages: any[] = mechanics.packages ?? [];
  const fresh = packages.filter((p) => !p.published).map((p) => p.name);
  const untrusted = packages.filter((p) => p.published && !p.trusted).map((p) => p.name);
  const status = fresh.length ? "firstPublish" : untrusted.length ? "noTrust" : "released";
  const published = { pr, status, versions: status === "released" ? packages.map((p) => `${p.name}@next`) : [], packages: fresh.length ? fresh : untrusted };
  return { outputs: { published }, summary: status };
}

export async function Hold(call: Call) {
  const issue = input(call.prompt, "current") ?? {};
  const pr = input(call.prompt, "currentPr");
  const repo = input(call.prompt, "repo");
  const verdict = input(call.prompt, "verdict");
  const published = input(call.prompt, "published");
  if (issue.locked) throw new Error(`${issue.ref} is locked: the Waiting on human comment cannot be posted.`);
  let reason = "the lane's work failed";
  let steps = `look at ${issue.ref} and decide how to proceed`;
  if (issue.ref === "release" && published?.status === "firstPublish") {
    reason = `first publish of ${published.packages.join(", ")}`;
    steps = `npm publish the first version of ${published.packages.join(", ")} and add its npm trusted publisher (npm trust github ${repo} --workflow ci.yml); then merge ${pr}`;
  } else if (issue.ref === "release" && published?.status === "noTrust") {
    reason = `npm has no trusted publisher for ${published.packages.join(", ")}`;
    steps = `npm trust github ${repo} --workflow ci.yml for ${published.packages.join(", ")}, then re-run the failed publish job`;
  } else if (verdict?.pr === pr && pr && verdict?.decision === "human") {
    reason = verdict.why;
    steps = `decide on ${pr} and comment the decision on ${issue.ref}`;
  } else if (verdict?.pr === pr && pr && verdict?.decision === "critical") {
    reason = `critical finding still open after ${verdict.pass} passes on ${pr}`;
    steps = `review ${verdict.findings.map((f: any) => f.id).join(", ")} on ${pr} and decide`;
  } else if (/cannot reproduce/i.test(text(issue))) {
    reason = "cannot reproduce: no failing test";
    steps = `confirm whether ${issue.ref} still happens, or close it`;
  }
  return { outputs: { held: { ref: issue.ref, pr, reason, steps } }, summary: reason };
}
