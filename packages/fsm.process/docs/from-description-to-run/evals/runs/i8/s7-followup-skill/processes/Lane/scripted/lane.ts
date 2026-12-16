// Stand-ins for the Lane agent states. Their judgments are tables keyed by the issue or the
// repository they read in their inputs, standing for what a real lane and reviewer decide.
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];
const text = async (chunks: AsyncIterable<Uint8Array>) => {
  let s = "";
  const d = new TextDecoder();
  try { for await (const c of chunks) s += d.decode(c, { stream: true }); } catch { return ""; }
  return s;
};
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];
const num = (ref: string) => Number(ref.split("#")[1]);

// CI outcome per issue: app#11 is flaky once (then filed), app#12 never goes green.
export async function Fix(call: Call) {
  const { current, repo } = call.inputs;
  const retry = reasonOf(call.prompt) !== undefined;
  const ref = current.ref as string;
  const ci = ref === "acme/app#12" || (ref === "acme/app#11" && !retry) ? "red" : "green";
  const filed = ref === "acme/app#11" && retry ? ["acme/app#30 Flaky date test in CI"] : [];
  const handback = { repo, pr: 100 + num(ref), headSha: `${num(ref)}${retry ? "b" : "a"}0c0ffee`, ticket: ref, ci, filed };
  return { outputs: { handback }, summary: `PR #${handback.pr}, CI ${ci}` };
}

export async function OpenVersionPr(call: Call) {
  const { release, repo } = call.inputs;
  if (!release?.package) return { outputs: { handback: { none: true } }, summary: "Nothing to release." };
  return { outputs: { handback: { repo, pr: 900, headSha: "900v0c0ffee", ticket: `${repo} version packages`, ci: "green", versionPr: true } }, summary: "Version PR #900." };
}

// Findings per issue and pass.
const FINDINGS: Record<string, (pass: number) => string[]> = {
  "acme/core#1": (p) => (p === 1 ? ["[class e] low: below the gate: refresh fails open when the scope list is empty, reproduced with an empty scope"] : []),
  "acme/core#3": (p) => (p === 1 ? ["[class d] critical: anonymous requests read /admin, reproduced through the shipped router"] : []),
  "acme/core#4": () => ["[class c] critical: sessions are written in a new storage format with no migration, reproduced by reading an old session"],
};
export async function Review(call: Call) {
  const { current, handback } = call.inputs;
  const pass = (call.inputs.pass as number | undefined) ?? 1;
  const found = FINDINGS[current.ref]?.(pass) ?? [];
  const body = ["## Findings", "", ...(found.length ? found.map((f) => `- ${f}`) : ["No findings"])].join("\n");
  await call.files.write("/review.md", enc(body + "\n"));
  return { outputs: { reviewedSha: handback.headSha }, summary: `${found.length} findings` };
}

const FILED: Record<string, string[]> = { "acme/core#3": ["acme/core#21 Admin routes lack an auth test helper"] };
const HUMAN: Record<string, string> = { "acme/app#14": "rotating the production signing key needs a production deploy only a human may run" };
export async function Judge(call: Call) {
  const { current } = call.inputs;
  const review = await text(call.files.read("/review.md"));
  const lines = review.split("\n").filter((l) => l.startsWith("- ["));
  const findings = lines.map((l) => {
    const critical = /critical/.test(l);
    const failOpen = /fails open/.test(l);
    return {
      severity: critical ? "critical" : failOpen ? "high" : "medium",
      summary: l.replace(/^- \[[^\]]*\] \w+: /, ""),
      fix: critical || failOpen,
      reason: critical ? (/class d/.test(l) ? "class d: newly grants authority" : "class c: storage format") : failOpen ? "below the gate but fails open: upgraded to high, a cheap fix rides along" : "below the gate",
    };
  });
  const decision = HUMAN[current.ref] ? "waitingOnHuman" : findings.some((f) => f.severity === "critical") ? "reverify" : "merge";
  const out = [
    ...findings.map((f) => `- ${f.severity}: ${f.summary}: ${f.reason}${f.fix ? `\n  Record: | ${current.ref} | ${f.summary} | ${f.severity} | fixed before merge |\n  <!-- gate: ${current.ref} ${f.severity} ${f.summary} -->` : ""}`),
    ...(HUMAN[current.ref] ? [`- Waiting on human: ${HUMAN[current.ref]}`] : []),
    `Decision: ${decision}`,
  ].join("\n");
  await call.files.write("/verdict.md", enc(out + "\n"));
  return { outputs: { decision, findings, filed: FILED[current.ref] ?? [] }, summary: decision };
}

export async function FixFindings(call: Call) {
  const { handback } = call.inputs;
  return { outputs: { handback: { ...handback, headSha: `${handback.headSha}f`, ci: "green" } }, summary: "Critical findings fixed." };
}

export async function Merge(call: Call) {
  const { handback } = call.inputs;
  return { outputs: { merged: { pr: handback.pr, sha: `m${handback.headSha}`, record: true, closed: true } }, summary: `Merged #${handback.pr}.` };
}

// The publish job's outcome per repository (the registry's trust lives on its server side).
const NOT_TRUSTED = new Set(["acme/legacy"]);
export async function Publish(call: Call) {
  const { release, repo } = call.inputs;
  if (release.firstPublish)
    return { outputs: { releaseResult: { status: "firstPublish", steps: `Waiting on human: first publish of ${release.package}: run \`npm publish --access public\` from a clean checkout of main, then add the npm trusted publisher for ${repo}; then merge the version pull request.` } }, summary: "First publish needed." };
  if (NOT_TRUSTED.has(repo))
    return { outputs: { releaseResult: { status: "notTrusted", steps: `npm trust github ${release.package} --repo ${repo} --file publish.yml; then re-run the failed publish job.` } }, summary: "404: no trusted publisher." };
  return { outputs: { releaseResult: { status: "published", versions: [`${release.package}@1.1.0`] } }, summary: "Published." };
}

export async function Park(call: Call) {
  const { current, handback } = call.inputs;
  const verdict = await text(call.files.read("/verdict.md"));
  const steps = /Decision: reverify/.test(verdict)
    ? `A critical finding is still open after three passes on #${handback?.pr}; decide on the storage migration, then re-run the gate.`
    : `${/Waiting on human: (.*)/.exec(verdict)?.[1] ?? "a human decision is needed"}; run the deploy, then merge #${handback?.pr}.`;
  return { outputs: { waitingSteps: steps }, summary: "Parked." };
}
