// Stand-ins for Lane's agent states. Their judgments sit in tables keyed by what the real agent
// reads too (the issue's ref, the repository): which issue cannot be fixed here, what a reviewer finds
// on each pass, which release is held.
type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
type Finding = { title: string; class: string; severity: string; failOpen: boolean };
const enc = (s: string) => [new TextEncoder().encode(s)];
const input = (prompt: string, name: string) => {
  const line = new RegExp("^- variable `" + name + "` = (.*)$", "m").exec(prompt)?.[1] ?? "";
  for (let end = line.length; end > 0; end = line.lastIndexOf(" — ", end - 1))
    try { return JSON.parse(line.slice(0, end)); } catch {}
  return undefined;
};
const slug = (s: string) => s.replace(/[^A-Za-z0-9]+/g, "-");

// What a reviewer finds, per issue and pass (pass beyond the list: the last entry).
const REVIEW: Record<string, Finding[][]> = {
  "acme/core#5": [[{ title: "A parser error on the header falls through to 200 (below the gate)", class: "a", severity: "low", failOpen: true }]],
  "acme/core#9": [[{ title: "Logout leaves the refresh token valid: it still mints access tokens", class: "d", severity: "high", failOpen: true }], []],
  "acme/core#10": [[{ title: "v1 sessions no longer load after the migration", class: "c", severity: "critical", failOpen: false }]],
  "acme/cli#3": [[{ title: "Renaming --token breaks every published script that passes it", class: "b", severity: "high", failOpen: false }]],
};
const HUMAN: Record<string, string> = {
  "acme/cli#3": "Decide whether --token may be renamed in a minor release or needs a deprecation period; reply on acme/cli#3 and re-open the PR's gate.",
};
const UNFIXABLE: Record<string, string> = { "acme/cli#6": "the fix belongs upstream" };
const FILED: Record<string, string[]> = { "acme/core#5": ["acme/core#11: Flaky timer in the auth tests"] };
const RELEASE: Record<string, { status: string; steps?: string }> = {
  "acme/api": { status: "trustMissing", steps: "npm trust github @acme/api --repository acme/api --workflow publish.yml; then re-run the failed publish job" },
  "acme/ui": { status: "firstPublish", steps: "First publish of @acme/ui: run `npm publish --access public` from packages/ui, then `npm trust github @acme/ui --repository acme/ui --workflow publish.yml`, then merge the version pull request" },
};
const FIRST_PUBLISH = new Set(["acme/ui"]);
const PACKAGES: Record<string, string> = { "acme/core": "@acme/core@1.4.1", "acme/cli": "@acme/cli@0.9.1", "acme/api": "@acme/api@2.1.1", "acme/ui": "@acme/ui@0.1.0" };

export async function Prepare(call: Call) {
  const repo = input(call.prompt, "repo") as string;
  const tracker = input(call.prompt, "tracker") as string;
  if (/\/missing$/.test(tracker ?? "") || !PACKAGES[repo]) throw new Error(`${repo} is not in the tracker`);
  const deferred = repo === "acme/core" ? "- acme/core#3: Flaky clock test" : "None.";
  await call.files.write("/repo.md", enc(`## Deferred bugs\n${deferred}\n\n## Release\n- Version pull request: changesets opens \"version packages\".\n- Publish job: \`publish\` on the merge commit to main.\n- First publish: ${FIRST_PUBLISH.has(repo) ? "needed: a human publishes the first version and adds the trusted publisher" : "done"}.\n`));
  return { outputs: { checkout: `${input(call.prompt, "workspace")}/${slug(repo)}`, firstPublish: FIRST_PUBLISH.has(repo) }, summary: "prepared" };
}

export async function Fix(call: Call) {
  const current = input(call.prompt, "current") as { ref: string };
  const repo = input(call.prompt, "repo") as string;
  if (UNFIXABLE[current.ref]) throw new Error(`${current.ref}: ${UNFIXABLE[current.ref]}`);
  const n = Number(current.ref.split("#")[1]);
  const handback = { repo, pr: 100 + n, headSha: `fix-${slug(current.ref)}`, ticket: current.ref, ci: "green" };
  const risk = REVIEW[current.ref] ? "identity and credentials, storage formats or a published API" : "none beyond the changed function";
  return { outputs: { handback, risk, fixedIssue: current.ref }, summary: `PR #${handback.pr}` };
}

export async function Review(call: Call) {
  const hb = input(call.prompt, "handback") as { ticket: string; headSha: string };
  const pass = (input(call.prompt, "pass") as number) ?? 1;
  const list = REVIEW[hb.ticket] ?? [[]];
  const findings = list[Math.min(pass, list.length) - 1];
  const text = findings.length
    ? findings.map((f) => `- [${f.class}] [${f.severity}] ${f.title}; fails open: ${f.failOpen ? "yes" : "no"}`).join("\n")
    : "No findings.";
  await call.files.write("/review.md", enc(`# Review of ${hb.ticket} at ${hb.headSha} (pass ${pass})\n\n${text}\n`));
  return { outputs: { findings, reviewedHead: hb.headSha }, summary: `${findings.length} findings` };
}

export async function Judge(call: Call) {
  const hb = input(call.prompt, "handback") as { ticket: string; headSha: string };
  const pass = (input(call.prompt, "pass") as number) ?? 1;
  const findings = ((input(call.prompt, "findings") ?? []) as Finding[]).map((f) => {
    const severity = f.class === "d" || f.severity === "critical" ? "critical" : f.failOpen && f.severity === "low" ? "high" : f.severity;
    const reason = f.class === "d" ? "newly grants authority: class d" : severity !== f.severity ? "below the gate but fails open: upgraded" : "as proposed";
    return { title: f.title, severity, reason };
  });
  const critical = findings.some((f) => f.severity === "critical");
  const decision = HUMAN[hb.ticket] ? "waitOnHuman" : critical ? "reverify" : "merge";
  const fixes = findings.filter((f) => f.severity !== "critical" && decision === "merge")
    .map((f) => ({ row: `| ${f.title} | ${f.severity} | fixed in this PR |`, gateLine: `<!-- gate: pass=${pass} head=${hb.headSha} severity=${f.severity} -->` }));
  const verdict = { decision, findings, fixes, steps: HUMAN[hb.ticket] ?? "" };
  await call.files.write("/verdict.md", enc(`# Verdict for ${hb.ticket} at ${hb.headSha}\n\n${findings.map((f) => `- ${f.title}: ${f.severity} (${f.reason})`).join("\n") || "No findings."}\n\n${fixes.map((f) => `${f.row}\n${f.gateLine}`).join("\n")}\n\nDecision: ${decision}\n`));
  return { outputs: { verdict, judgedHead: hb.headSha }, summary: decision };
}

export async function Rework(call: Call) {
  const hb = input(call.prompt, "handback") as Record<string, unknown> & { headSha: string };
  const headSha = `${hb.headSha}-r`;
  return { outputs: { handback: { ...hb, headSha, ci: "green" }, reworkedHead: headSha }, summary: "reworked" };
}

export async function Land(call: Call) {
  const current = input(call.prompt, "current") as { ref: string };
  const hb = input(call.prompt, "handback") as { pr: number; headSha: string };
  const verdict = input(call.prompt, "verdict") as { fixes?: { row: string }[]; findings?: { title: string; severity: string }[] };
  const landed = {
    issue: current.ref, pr: hb.pr, mergeSha: `merge-${hb.headSha}`,
    findingsFixed: (verdict?.findings ?? []).filter((f) => f.severity !== "critical").map((f) => `${f.title} (${f.severity})`),
    issuesFiled: FILED[current.ref] ?? [],
  };
  return { outputs: { landed, landedIssue: current.ref }, summary: `merged #${hb.pr}` };
}

export async function VersionPr(call: Call) {
  const repo = input(call.prompt, "repo") as string;
  return { outputs: { handback: { repo, pr: 900, headSha: `version-${slug(repo)}`, ticket: "version packages", ci: "green" }, versionPr: 900 }, summary: "version PR #900" };
}

export async function Release(call: Call) {
  const repo = input(call.prompt, "repo") as string;
  const held = RELEASE[repo] ?? (input(call.prompt, "firstPublish") === true ? RELEASE["acme/ui"] : undefined);
  const release = held ? { ...held, versions: [] } : { status: "published", versions: [PACKAGES[repo]], steps: "" };
  return { outputs: { release }, summary: release.status };
}

export async function Hold(call: Call) {
  const repo = input(call.prompt, "repo") as string;
  const stage = input(call.prompt, "stage") as string | undefined;
  const current = input(call.prompt, "current") as { ref: string } | undefined;
  const hb = input(call.prompt, "handback") as { ticket?: string } | undefined;
  const verdict = input(call.prompt, "verdict") as { steps?: string } | undefined;
  const why = input(call.prompt, "why") as string | undefined;
  const ref = stage === "issue" ? current!.ref : stage === "version" ? `${repo} version` : repo;
  const prLeftOpen = stage === "issue" && hb?.ticket === current?.ref;
  const steps = (stage === "issue" && hb?.ticket === current?.ref && verdict?.steps) || why ||
    (stage === "issue" ? `Fix ${ref} by hand: the lane could not (${UNFIXABLE[ref] ?? "the agent failed"}).` : `Check ${ref}: the lane stopped there.`);
  return { outputs: { held: { ref, steps, prLeftOpen }, heldRef: ref }, summary: `held ${ref}` };
}
