// Stand-ins for Lane's agent states. They read the fake's JSON copy (scripted/world.json) as the real
// agents read the tracker and the registry; the reviewer's findings and the judge's severities sit in a
// table keyed by the issue (the fake's ids), as the real reviewer would find them in the code.
import world from "./world.json";

type Call = { prompt: string; inputs: Record<string, any>; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const W = world as any;
const enc = (s: string) => [new TextEncoder().encode(s)];
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];
const sha = (seed: string) => { let h = 2166136261; let out = ""; for (let k = 0; out.length < 40; k++) { for (const c of seed + k) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; out += h.toString(16).padStart(8, "0"); } return out.slice(0, 40); };
const prOf = (ref: string) => 200 + Number(ref.split("#")[1]);

// What a fresh reviewer finds, per issue and pass (1-based); the judge's severity per finding.
const FINDINGS: Record<string, Record<number, any[]>> = {
  "acme/core#1": { 1: [{ id: "F1", class: "a", title: "get() of an unknown revoked token still allocates", detail: "minor", belowGate: true, severity: "low" }] },
  "acme/core#2": { 1: [{ id: "F1", class: "d", title: "a token without scopes is treated as all-scopes", detail: "newly grants authority", severity: "critical" },
                       { id: "F2", class: "a", title: "the cache key format is undocumented", detail: "outside this issue", outOfScope: true, severity: "low" }], 2: [] },
  "acme/app#3": { 1: [{ id: "F1", class: "d", title: "view links still open the editor route", detail: "fails open", severity: "critical" }],
                  2: [{ id: "F1", class: "d", title: "the API still accepts edits from view links", detail: "fails open", severity: "critical" }],
                  3: [{ id: "F1", class: "d", title: "edits through the websocket bypass the check", detail: "fails open", severity: "critical" }] },
};
const findingsFor = (ref: string, pass: number) => (FINDINGS[ref]?.[pass] ?? []).map(({ severity, outOfScope, ...f }) => f);

export async function Fix(call: Call) {
  const { current, origin, repo } = call.inputs;
  if (/\/gone\.git$/.test(String(origin))) throw new Error(`git clone ${origin}: repository not found`);
  const red = W.repos[repo]?.ciRed === true;
  const laneFiled = current.ref === "acme/app#4" ? ["acme/app#120"] : [];
  return { outputs: { handback: { repo, issue: current.ref, pr: prOf(current.ref), headSha: sha(current.ref), ci: red ? "red" : "green" }, laneFiled },
    summary: red ? "CI stays red" : "handed back" };
}

export async function Review(call: Call) {
  const { target, history = [] } = call.inputs;
  const pass = history.length + 1;
  const told = reasonOf(call.prompt)?.startsWith("Check:");
  // core#9: the reviewer keeps reviewing the base instead of the head; core#2: once, on the first pass.
  const wrongSha = target.issue === "acme/core#9" || (target.issue === "acme/core#2" && pass === 1 && !told);
  const findings = target.issue === "release" ? [] : findingsFor(target.issue, pass);
  const reviewedSha = wrongSha ? sha(`${target.issue}-base`) : target.headSha;
  await call.files.write("/review.md", enc(`# Review of ${target.repo}#${target.pr}\n\nReviewed: ${reviewedSha}\n\n${findings.map((f) => `- ${f.id} [class ${f.class}] ${f.title}`).join("\n") || "No findings."}\n`));
  return { outputs: { review: { reviewedSha, findings } }, summary: `${findings.length} findings` };
}

export async function Judge(call: Call) {
  const { review, target, pass } = call.inputs;
  const told = reasonOf(call.prompt)?.startsWith("Check:");
  const table = FINDINGS[target.issue]?.[pass] ?? [];
  const judged = (review.findings ?? []).map((f: any) => {
    const t = table.find((x: any) => x.id === f.id);
    return { id: f.id, severity: t?.severity ?? "low", reason: f.class === "d" ? "newly grants authority: class d, whatever data loss is shown" : f.belowGate ? "below the gate and fails closed" : "out of scope of this issue" };
  });
  const critical = judged.some((j: any) => j.severity === "critical");
  const fixes = judged.filter((j: any) => j.severity !== "critical" && !table.find((x: any) => x.id === j.id)?.outOfScope)
    .map((j: any) => ({ finding: j.id, row: `| ${j.id} | ${review.findings.find((f: any) => f.id === j.id).class} | ${j.severity} | fix before merging |`, gateLine: `<!-- gate: ${j.id} ${target.headSha} -->` }));
  let decision = critical ? "reverify" : "merge";
  // cli#10: the judge answers "ship it" every time; core#2: once, on the first pass.
  if (target.issue === "acme/cli#10" || (target.issue === "acme/core#2" && pass === 1 && !told)) decision = "ship it";
  const gateFiled = table.some((x: any) => x.outOfScope) ? ["acme/core#121"] : [];
  await call.files.write("/verdict.md", enc(`# Verdict on ${target.repo}#${target.pr} (pass ${pass})\n\n${judged.map((j: any) => `- ${j.id}: ${j.severity}: ${j.reason}`).join("\n") || "No findings."}\n\nDecision: ${decision}\n`));
  return { outputs: { verdict: { findings: judged, fixes, decision }, gateFiled }, summary: decision };
}

export async function FixCritical(call: Call) {
  const { target } = call.inputs;
  return { outputs: { fixHandback: { headSha: sha(`${target.headSha}-fix`), ci: "green" }, laneFiled: [] }, summary: "critical fix pushed" };
}

export async function Merge(call: Call) {
  const { current, target } = call.inputs;
  return { outputs: { merged: { issue: current.ref, pr: target.pr, mergedSha: sha(`${current.ref}-merge`), recordPosted: true, closed: true }, laneFiled: [] }, summary: "merged" };
}

export async function ReleasePr(call: Call) {
  const { repo } = call.inputs;
  const packages = (W.repos[repo]?.packages ?? []).map((p: any) => {
    const reg = W.packages[p.name];
    const next = p.version.replace(/(\d+)$/, (n: string) => String(Number(n) + 1));
    return { name: p.name, version: next, firstPublish: !reg };
  });
  return { outputs: { releasePr: { pr: 300 + (W.repos[repo]?.layer ?? 0), headSha: sha(`${repo}-version`), ci: "green", packages } }, summary: `${packages.length} packages` };
}

export async function Publish(call: Call) {
  const { releasePr, repo } = call.inputs;
  const versions = releasePr.packages.map((p: any) => {
    const reg = W.packages[p.name];
    const served = !!reg && reg.trusted === true;
    return { name: p.name, version: p.version, served, status: served ? 200 : 404 };
  });
  return { outputs: { publish: { merged: true, recordPosted: true, mergeSha: sha(`${repo}-release`), job: versions.every((v: any) => v.served) ? "success" : "failure", versions } }, summary: "published" };
}

export async function Hold(call: Call) {
  const { hold, target, current, repo } = call.inputs;
  let line: string; let comment: string; let where: string;
  if (hold.kind === "gate") {
    where = current && target.issue !== "release" ? current.ref : `${repo}#${hold.pr}`;
    line = `Waiting on human: ${repo}#${hold.pr} is left open: ${hold.reason}; decide the fix or close the pull request`;
    comment = line;
  } else if (hold.kind === "firstPublish") {
    where = `${repo}#${hold.pr}`;
    line = `Waiting on human: ${hold.packages.map((p: string) => `first publish of ${p}`).join(", ")}: run npm publish --access public in its folder, add its npm trusted publisher, then merge ${repo}#${hold.pr}`;
    comment = line;
  } else {
    where = `${repo}#${hold.pr}`;
    line = `Waiting on human: npm has no trusted publisher for ${hold.packages.join(", ")}`;
    comment = `${line}\n\n${hold.packages.map((p: string) => `npm trust github ${p} --repo ${repo} --file ci.yml`).join("\n")}\n\nThen re-run the failed publish job.`;
  }
  return { outputs: { held: { where, comment, prOpen: hold.kind !== "trust" }, waitingLine: line }, summary: line };
}
