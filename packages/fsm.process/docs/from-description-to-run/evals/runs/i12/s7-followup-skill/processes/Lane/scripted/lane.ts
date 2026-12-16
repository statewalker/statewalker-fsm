// Stand-ins of Lane's agent states. Their judgments sit in world.json, keyed by the fake's ids
// (an issue's ref, a repository): CI red on a flaky test, a critical finding per pass, a gate that
// holds, a merge the host refuses, a package never published. A re-visit after a send-back reads
// the reason in the prompt and does the work right.
import world from "./world.json";

type Files = { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
type Call = { prompt: string; inputs: Record<string, any>; files: Files };
type Case = { critical?: number; ciRed?: number; hold?: boolean; landRefused?: boolean; reviewMalformed?: number; judgeMisses?: number; refixFails?: boolean };
type Repo = { missing?: boolean; packages?: { name: string; version: string; published: boolean }[]; trusted?: boolean; versionHold?: boolean; notServed?: boolean };
const w = world as unknown as { cases: Record<string, Case>; repos: Record<string, Repo> };

const enc = (s: string) => [new TextEncoder().encode(s)];
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];
const text = async (call: Call, p: string) => {
  let s = "";
  const d = new TextDecoder();
  try { for await (const c of call.files.read(p)) s += d.decode(c, { stream: true }); } catch { return ""; }
  return s;
};
function sha(seed: string): string {
  let out = "";
  let h = 2166136261;
  for (let round = 0; out.length < 40; round++) {
    for (const ch of `${seed}/${round}`) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
    out += h.toString(16).padStart(8, "0");
  }
  return out.slice(0, 40);
}
// kind is read only where the state declares it (Review, Judge): a release has no issue case.
const caseOf = (call: Call, release = false): Case => (release ? {} : (w.cases[call.inputs.issue?.ref] ?? {}));
const repoOf = (call: Call): Repo => w.repos[call.inputs.repo] ?? {};

export async function Prepare(call: Call) {
  if (repoOf(call).missing) throw new Error(`git clone: origins/${call.inputs.repo}.git does not exist`);
  await call.files.write("/prep.md", enc(`## Deferred bugs\n\nnone\n\n## Release\n\nVersion pull request "version packages" from changesets; the publish job \`publish\` on the merge commit; a first publish is done by a human, who adds the npm trusted publisher.\n`));
  return { outputs: {}, summary: "prepared" };
}

export async function Fix(call: Call) {
  const issue = call.inputs.issue;
  const c = caseOf(call);
  const retried = reasonOf(call.prompt) !== undefined;
  const red = (c.ciRed ?? 0) >= 3 || ((c.ciRed ?? 0) > 0 && !retried);
  const number = Number(String(issue.ref).split("#")[1]);
  const handback = { pr: `${call.inputs.repo}#${100 + number}`, headSha: sha(`${issue.ref}:1:${retried}`), ci: red ? "red" : "green", ticket: issue.ref };
  await call.files.write("/fix.md", enc(`Claimed ${issue.ref}. Test first: test/issue-${number}.test.js. Fix pushed on ${call.inputs.branch}. PR ${handback.pr}, CI ${handback.ci}.\n`));
  return { outputs: { handback, filed: [] }, summary: `CI ${handback.ci}` };
}

export async function Review(call: Call) {
  const c = caseOf(call, call.inputs.kind === "release");
  const pass = Number(call.inputs.pass ?? 1);
  const hb = call.inputs.handback;
  const repo = repoOf(call);
  const findings: string[] = [];
  if ((c.critical ?? 0) >= pass) findings.push(`- F1 [class d] critical: ${call.inputs.issue?.risk || "the fix"} can be bypassed through the shipped client (pass ${pass})`);
  else if (c.hold) findings.push("- F1 [class d] production deploy: the fix only holds once the deploy hook is rotated in production");
  else if (call.inputs.kind === "release" && repo.versionHold) findings.push("- F1 [class e] production deploy: the release notes need a migration a human must approve");
  else if (call.inputs.kind !== "release") findings.push("- F1 [class b] below the gate: the README example still shows the old behaviour");
  const malformed = (c.reviewMalformed ?? 0) > 0 && reasonOf(call.prompt) === undefined;
  const head = malformed ? "" : `Reviewed: ${hb.headSha}\n`;
  await call.files.write("/review.md", enc(`${head}${findings.length ? findings.join("\n") : "No findings"}\n`));
  return { outputs: {}, summary: `${findings.length} findings` };
}

export async function Judge(call: Call) {
  const c = caseOf(call, call.inputs.kind === "release");
  const review = await text(call, "/review.md");
  const hb = call.inputs.handback;
  const decision = /critical/.test(review) ? "reverify" : /production deploy/.test(review) ? "waitingOnHuman" : "merge";
  const skip = (c.judgeMisses ?? 0) > 0 && reasonOf(call.prompt) === undefined;
  const lines: string[] = [`Verdict for ${hb.headSha}`, ""];
  const record: string[] = [];
  for (const l of review.split("\n")) {
    const m = /^- (F\d+) \[class (\w)\] (.*)$/.exec(l);
    if (!m) continue;
    const sev = /critical/.test(m[3]) ? "critical" : /production deploy/.test(m[3]) ? "high" : "low";
    if (!skip) lines.push(`${m[1]}: ${sev} — class ${m[2]}: ${m[3]}`);
    if (sev === "low") record.push(`| ${m[1]} | low | update the README example |`);
    if (sev === "critical") record.push(`| ${m[1]} | critical | close the bypass, with a test through the package |`);
  }
  lines.push("", "## Record", "", "| finding | severity | fix |", "| --- | --- | --- |", ...record, "", `<!-- gate: ${hb.pr} ${record.length ? "F1 fixed" : "clean"} -->`, "", `Decision: ${decision}`, "");
  await call.files.write("/verdict.md", enc(lines.join("\n")));
  return { outputs: { decision, filed: [] }, summary: decision };
}

export async function Refix(call: Call) {
  const c = caseOf(call);
  const hb = call.inputs.handback;
  if (c.refixFails) return { outputs: { handback: hb }, summary: "no fix pushed" };
  return { outputs: { handback: { ...hb, headSha: sha(`${hb.headSha}:refix`), ci: "green" } }, summary: "fixed" };
}

export async function Land(call: Call) {
  const c = caseOf(call);
  const ok = !c.landRefused;
  const landed = { ticket: call.inputs.issue.ref, merged: ok, mergeSha: ok ? sha(`${call.inputs.handback.headSha}:merge`) : "", recordPosted: true, closed: ok };
  return { outputs: { landed }, summary: ok ? "merged" : "merge refused: head moved" };
}

export async function Park(call: Call) {
  const release = call.inputs.kind === "release";
  const ref = release ? call.inputs.handback.pr : call.inputs.issue.ref;
  const comment = `Waiting on human: ${call.inputs.holdReason}. Steps: 1. read verdict.md on ${call.inputs.handback?.pr ?? ref}; 2. take the action it names; 3. re-run the gate.`;
  return { outputs: { parked: { ref, comment } }, summary: "parked" };
}

export async function VersionPR(call: Call) {
  const repo = repoOf(call);
  const handback = { pr: `${call.inputs.repo}#900`, headSha: sha(`${call.inputs.repo}:version`), ci: "green", ticket: "version packages" };
  const packages = (repo.packages ?? []).map((p) => ({ name: p.name, version: p.version, firstPublish: !p.published }));
  return { outputs: { handback, packages }, summary: "version PR green" };
}

export async function Publish(call: Call) {
  const repo = repoOf(call);
  const pkgs: { name: string; version: string; firstPublish: boolean }[] = call.inputs.packages ?? [];
  const first = pkgs.find((p) => p.firstPublish);
  if (first)
    return { outputs: { release: { status: "firstPublish", versions: {}, comment: `Waiting on human: first publish of ${first.name}: run npm publish --access public from a release checkout, then add the npm trusted publisher for ${call.inputs.repo}.` } }, summary: "first publish" };
  if (repo.trusted === false)
    return { outputs: { release: { status: "noTrustedPublisher", versions: {}, comment: `Waiting on human: npm trust github ${pkgs.map((p) => p.name).join(" ")} --repo ${call.inputs.repo} --workflow publish.yml, then re-run the failed publish job.` } }, summary: "404" };
  if (repo.notServed) return { outputs: { release: { status: "job green, npm view does not serve the version", versions: {}, comment: "" } }, summary: "not served" };
  const versions = Object.fromEntries(pkgs.map((p) => [p.name, p.version]));
  return { outputs: { release: { status: "published", versions, comment: "" } }, summary: "published" };
}
