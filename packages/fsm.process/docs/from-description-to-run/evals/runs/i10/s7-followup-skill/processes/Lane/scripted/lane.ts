// Stand-ins for Lane's agent states, keyed by what the real agent reads: the issue's ref, the
// repository, the repos folder. Table (judgments a real agent would make on these fakes):
//   acme/core#12  review finds a fail-open note below the gate → judged high, fixed, merged (no re-verify)
//   acme/app#7    review finds a critical class d hole on every pass → re-verified, held after pass 3
//   acme/app#10   review finds a critical hole on pass 1; the re-verification pass finds none → merged
//   acme/core#14  CI red on the first hand-back (a flake), green after the send-back
//   acme/core#15  CI red on every hand-back
//   acme/core#17  the issue has no description: the fix cannot be done (the agent fails)
//   acme/core#19  the issue is locked: it cannot be closed after the merge
//   acme/newpkg   a brand-new package: first publish by a human
//   acme/legacy   npm answers 404 for an existing package: no trusted publisher
//   repos …/missing  no origin to clone: Prepare fails
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];
const sha = (s: string) => {
  let out = "", h = 2166136261;
  for (let k = 0; out.length < 40; k++) { for (const c of `${s}:${k}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; out += h.toString(16).padStart(8, "0"); }
  return out.slice(0, 40);
};
const sentBack = (p: string) => /## How the previous visit ended/.test(p);
const num = (ref: string) => Number(String(ref).split("#")[1]);

export async function Prepare(call: Call) {
  const { repo, repos } = call.inputs;
  if (/missing/.test(String(repos))) throw new Error(`No origin for ${repo} under ${repos}`);
  const first = repo === "acme/newpkg" ? "The package has never been published: a human publishes 0.1.0 and adds the npm trusted publisher." : "Every package is published; the publish job uses npm trusted publishing.";
  await call.files.write("/prepare.md", enc(`# ${repo}\n\n## Deferred bugs\n\n- none labelled deferred\n\n## Release mechanics\n\n- Version pull request: changesets opens "version packages".\n- Publish job: \`publish\` in ci.yml on the merge commit.\n- First publish: ${first}\n`));
  return { outputs: {}, summary: "prepared" };
}

export async function Fix(call: Call) {
  const { current, repo } = call.inputs;
  const ref: string = current.ref;
  if (ref === "acme/core#17") throw new Error(`${ref} has no description: nothing to reproduce`);
  const red = ref === "acme/core#15" || (ref === "acme/core#14" && !sentBack(call.prompt));
  const handback = { repo, pr: 100 + num(ref), headSha: sha(`${ref}:fix`), ticket: ref, ci: red ? "red" : "green", tests: `test/${num(ref)}.test.ts written first` };
  const filed = ref === "acme/core#14" ? ["acme/core#41"] : ref === "acme/core#12" ? ["acme/core#40"] : [];
  return { outputs: { handback, filed }, summary: `PR #${handback.pr}, CI ${handback.ci}` };
}

export async function VersionPr(call: Call) {
  const { repo } = call.inputs;
  const handback = { repo, pr: 900, headSha: sha(`${repo}:version`), ticket: "release", ci: "green" };
  return { outputs: { handback }, summary: "version packages PR #900" };
}

export async function Review(call: Call) {
  const { hb } = call.inputs;
  const reverify = !!call.inputs.lastReviewed;
  const findings =
    hb.ticket === "acme/app#10" && !reverify
      ? [{ title: "An old session token still authorizes after revocation", severity: "critical", class: "d", failOpen: true, productionPath: true }]
      : hb.ticket === "acme/app#7"
      ? [{ title: "X-Support header grants admin to any request", severity: "critical", class: "d", failOpen: true, productionPath: true }]
      : hb.ticket === "acme/core#12"
        ? [{ title: "Refresh accepts an expired token when the clock read fails", severity: "medium", class: "c", failOpen: true, productionPath: true, note: "below the gate" }]
        : [];
  const filed = hb.ticket === "acme/core#12" ? ["acme/core#42"] : [];
  return { outputs: { review: { reviewedSha: hb.headSha, findings, filed } }, summary: `${findings.length} findings` };
}

export async function Judge(call: Call) {
  const { review, hb } = call.inputs;
  const fs: any[] = review.findings ?? [];
  const judged = fs.map((f) => {
    const severity = f.severity === "critical" || f.class === "d" ? "critical" : f.failOpen ? "high" : f.severity;
    const reason = severity === "critical" ? "newly grants authority to requests that did not have it (class d)" : f.failOpen ? "fails open: upgraded to high" : "below the gate";
    return { title: f.title, severity, reason, row: `| ${hb.ticket} | ${f.title} | ${severity} | fixed |`, gateLine: `<!-- gate: ${hb.ticket} ${severity} ${f.class} -->` };
  });
  const toFix = judged.filter((f) => f.severity === "critical" || f.severity === "high");
  const critical = toFix.some((f) => f.severity === "critical");
  const verdict = { decision: toFix.length ? "fix" : "merge", critical, sha: hb.headSha, findings: toFix };
  return { outputs: { verdict }, summary: verdict.decision };
}

export async function Amend(call: Call) {
  const { judgedVerdict, hb } = call.inputs;
  const amended = { headSha: sha(`${hb.headSha}:amend`), ci: "green", fixed: (judgedVerdict.findings ?? []).map((f: any) => f.row) };
  return { outputs: { amended }, summary: "fixed" };
}

export async function Land(call: Call) {
  const { hb, current } = call.inputs;
  const closed = current?.ref !== "acme/core#19";
  return { outputs: { landed: { merged: true, recordPosted: true, closed, expectedHeadSha: hb.headSha } }, summary: closed ? "landed" : "merged, issue locked" };
}

export async function Publish(call: Call) {
  const { repo, hb } = call.inputs;
  const pkg = `@${repo.replace("/", "/")}`;
  const release =
    repo === "acme/newpkg"
      ? { status: "firstPublish", pr: hb.pr, versions: [], comment: `Waiting on human: first publish of ${pkg}: publish 0.1.0 from main with npm publish --access public, then add its npm trusted publisher (npm trust github ${pkg} --repo ${repo} --file ci.yml); the version pull request #${hb.pr} stays open.` }
      : repo === "acme/legacy"
        ? { status: "untrusted", pr: hb.pr, versions: [], comment: `Waiting on human: npm answers 404 for ${pkg}: npm trust github ${pkg} --repo ${repo} --file ci.yml, then re-run the failed publish job.` }
        : { status: "published", pr: hb.pr, versions: [`${pkg}@1.1.0`], comment: "" };
  return { outputs: { release }, summary: release.status };
}

export async function Hold(call: Call) {
  const { current, hb, holdWhy, repo } = call.inputs;
  const target = hb?.pr ? `${repo}#${hb.pr}` : current?.ref ?? repo;
  const comment = `Waiting on human: ${holdWhy || `the repository ${repo} could not be cloned or prepared`}. Steps: read the gate record on ${target}, fix or decide, then run the follow-up again.`;
  return { outputs: { held: { target, comment } }, summary: comment };
}
