// Lane's stand-ins, played offline. Each reads only its inputs; its judgments come from world.json
// (the fake's source, keyed by issue ref, or "<repo>:release" for the version pull request).
import world from "./world.json";

type Call = { prompt: string; inputs: Record<string, any>; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
type W = { projects: Record<string, any>; issues: Record<string, any>; standin: { review: Record<string, any[][]>; ci: Record<string, string>; judge: Record<string, string> } };
const w = world as unknown as W;
const enc = (s: string) => [new TextEncoder().encode(s)];
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];
function sha(seed: string) {
  let out = "";
  let h = 2166136261;
  for (let k = 0; out.length < 40; k++) {
    for (const c of `${seed}:${k}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    out += h.toString(16).padStart(8, "0");
  }
  return out.slice(0, 40);
}
const ORDER = ["low", "medium", "high", "critical"];

export async function Prepare(call: Call) {
  const { repo, origins } = call.inputs;
  const p = w.projects[repo];
  if (!p || p.noOrigin) throw new Error(`cannot clone ${origins}/${String(repo).replace("/", "-")}.git: no such repository`);
  await call.files.write("/prep.md", enc(`# ${repo}\n\n## Deferred bugs\n\n- none labelled deferred\n\n## Release\n\n- Version pull request: \`node scripts/version.mjs\` on branch release/version-packages, titled "version packages".\n- Publish job: \`publish\` in ci.yml, on the merge commit to main.\n- First publish: a human runs \`npm publish --access public\` and adds the npm trusted publisher.\n`));
  const releaseInfo = { checkout: `checkouts/${String(repo).replace("/", "-")}`, versionPr: "node scripts/version.mjs on release/version-packages, PR \"version packages\"", publishJob: "publish", firstPublish: "npm publish --access public by a human, then npm trust github" };
  return { outputs: { releaseInfo }, summary: "prepared" };
}

export async function Fix(call: Call) {
  const { current, repo } = call.inputs;
  const again = /Check:/.test(reasonOf(call.prompt) ?? "");
  const mode = w.standin.ci[current.ref];
  const ci = mode === "alwaysRed" || (mode === "redOnce" && !again) ? "red" : "green";
  const handback = { repo, pr: 100 + Number(current.number), head: sha(`${current.ref}:${again ? 2 : 1}`), ticket: current.ref, ci, filed: [] as string[] };
  return { outputs: { handback }, summary: `handed back with CI ${ci}` };
}

export async function Review(call: Call) {
  const { current, kind, repo, prHead, pass } = call.inputs;
  const key = kind === "release" ? `${repo}:release` : current.ref;
  const items = (w.standin.review[key] ?? [])[Number(pass ?? 0)] ?? [];
  const md = [`# Review of ${repo} pull request #${prHead.pr}`, ``, `Head reviewed: ${prHead.head}`, ``, `## Findings`, ...(items.length ? items.map((i) => `- ${i.id} (${i.severity}${i.class ? `, class ${i.class}` : ""}): ${i.title}`) : ["- none"]), ``].join("\n");
  await call.files.write("/review.md", enc(md));
  return { outputs: { findings: { head: prHead.head, items } }, summary: `${items.length} finding(s)` };
}

export async function Judge(call: Call) {
  const { findings, current, kind, prHead, pass } = call.inputs;
  const key = kind === "release" ? "release" : current.ref;
  const sentBack = reasonOf(call.prompt) !== undefined;
  const mode = w.standin.judge[key];
  const judged = (findings.items ?? []).map((i: any) => {
    let severity = i.severity;
    if (i.class === "d") severity = "critical";
    if (i.outOfScope) severity = "low";
    if (i.failsOpen && ORDER.indexOf(severity) < 2 && !(mode === "slipOnce" && !sentBack)) severity = "high";
    const reason = i.outOfScope ? "file as a new issue: outside this pull request's scope" : i.class === "d" ? "newly grants authority (class d)" : i.failsOpen ? "fails open: upgraded to high" : !i.productionPath ? "the test skips the production path" : "as reviewed";
    return { id: i.id, severity, class: i.class, reason, row: `| ${i.id} | ${severity} | ${i.class || "-"} | ${i.title} | fix |` };
  });
  let decision = judged.some((f: any) => f.severity === "critical") ? "reverify"
    : (findings.items ?? []).some((i: any) => i.productionPath === false) ? "reproduce"
    : judged.some((f: any) => f.severity === "high") ? "fix" : "merge";
  if (mode === "invalid") decision = "approve";
  const gate = `<!-- gate: pass=${pass} decision=${decision} head=${prHead.head} -->`;
  const md = [`# Verdict on #${prHead.pr} (pass ${pass})`, ``, `Decision: ${decision}`, ``, `| Finding | Severity | Class | Title | Action |`, `| --- | --- | --- | --- | --- |`, ...judged.map((f: any) => f.row), ``, gate, ``].join("\n");
  await call.files.write("/verdict.md", enc(md));
  return { outputs: { verdict: { head: prHead.head, decision, findings: judged, gate } }, summary: decision };
}

export async function ApplyFix(call: Call) {
  const { prHead, judged } = call.inputs;
  return { outputs: { fixback: { head: sha(`${prHead.head}:fix:${judged.decision}`), ci: "green" } }, summary: "fixed" };
}

const outOfScope = (judged: any, repo: string, from: number) =>
  (judged?.findings ?? []).filter((f: any) => /^file as a new issue/i.test(f.reason)).map((_: unknown, k: number) => `${repo}#${from + k}`);

export async function Merge(call: Call) {
  const { prHead, current, judged, repo } = call.inputs;
  const filed = outOfScope(judged, repo, 50 + Number(current.number));
  return { outputs: { merged: { pr: prHead.pr, mergeSha: sha(`${current.ref}:merge`), expectedHead: prHead.head, record: true, closed: true, filed } }, summary: "merged" };
}

export async function Block(call: Call) {
  const { current, kind, prHead, holdWhy } = call.inputs;
  const target = kind === "release" ? `${current.ref}` : current.ref;
  const comment = `Waiting on human: pull request #${prHead?.pr ?? "?"} stays open (${holdWhy ?? "held"}). Steps: read the verdict on the pull request, decide the open finding, then merge or close it.`;
  return { outputs: { hold: { target, comment } }, summary: "waiting on human" };
}

export async function VersionPr(call: Call) {
  const { repo } = call.inputs;
  const packages = (w.projects[repo]?.packages ?? []).map((p: any) => ({ name: p.name, version: p.next, isNew: p.published === null }));
  return { outputs: { versionPr: { pr: 200, head: sha(`${repo}:version`), ci: "green", packages } }, summary: "version pull request" };
}

export async function Publish(call: Call) {
  const { versionInfo, repo, judged } = call.inputs;
  const filed = outOfScope(judged, repo, 90);
  const trusted = w.projects[repo]?.trusted !== false;
  const served: Record<string, string> = {};
  if (trusted) for (const p of versionInfo.packages) served[p.name] = p.version;
  const publish = { merged: true, mergeSha: sha(`${repo}:release-merge`), record: true, filed, job: trusted ? "success" : "failure", served, notFound: trusted ? [] : versionInfo.packages.map((p: any) => p.name) };
  return { outputs: { publish }, summary: publish.job };
}

export async function HoldFirst(call: Call) {
  const { newPackages, versionInfo } = call.inputs;
  const comment = `Waiting on human: first publish of ${newPackages.join(", ")}. Steps: npm publish --access public from main, then add the npm trusted publisher, then merge #${versionInfo.pr}.`;
  return { outputs: { holdFirst: { pr: versionInfo.pr, comment } }, summary: "first publish needed" };
}

export async function Trust(call: Call) {
  const { publish, versionInfo, repo } = call.inputs;
  const comment = [`npm answered 404: no trusted publisher for this repository.`, ...publish.notFound.map((n: string) => `npm trust github ${n} --repo ${repo} --workflow ci.yml`), `Then re-run the failed publish job.`].join("\n");
  return { outputs: { trust: { pr: versionInfo.pr, comment } }, summary: "trust requested" };
}
