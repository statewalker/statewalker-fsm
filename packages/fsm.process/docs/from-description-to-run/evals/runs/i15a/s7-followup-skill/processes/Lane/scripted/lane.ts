// Stand-ins of the lane's agent states. They decide from their inputs as the real agents would, judgments
// from cases.json (keyed by issue ref, or "<repo>:version" for the version pull request), the fake's source.
import cases from "./cases.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
type Finding = { title: string; proposed: string; class: string; evidence: string; failOpen: boolean; outOfScope: boolean; needsHuman?: string };
type Case = { reviews?: Finding[][]; judge?: string; ciRed?: number | string };
const repos = cases.repos as Record<string, { packages: string[]; newPackages: string[]; deferred: string[]; publish: string; versionPr: number }>;
const issueCases = cases.issues as Record<string, Case>;
const enc = (s: string) => [new TextEncoder().encode(s)];
const text = async (chunks: AsyncIterable<Uint8Array>) => { let s = ""; const d = new TextDecoder(); for await (const c of chunks) s += d.decode(c, { stream: true }); return s; };
const parse = (v: unknown) => (typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v);
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];
const sha = (seed: string) => {
  let out = "";
  let h = 2166136261;
  for (let k = 0; out.length < 40; k++) {
    for (const ch of seed + k) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    out += h.toString(16).padStart(8, "0");
  }
  return out.slice(0, 40);
};

export async function Prepare(call: Call) {
  const repo = String(call.inputs.repo);
  const r = repos[repo];
  if (!r) throw new Error(`${repo}: no such repository on the host; cannot clone it`);
  const pkg = r.packages[0];
  await call.files.write(
    "/release.md",
    enc(`# Release mechanics of ${repo}\n\n## Version pull request\nchangesets opens "version packages" on changeset-release/main.\n\n## Publish job\nThe publish job of ci.yml runs on every push to main (npm trusted publishing).\n\n## First publish\nA human runs \`npm publish --access public\` from main once, then \`npm trust github ${pkg} --repo ${repo} --workflow ci.yml\`.\n`),
  );
  return { outputs: { deferredBugs: r.deferred, packages: r.packages, newPackages: r.newPackages }, summary: `prepared ${repo}` };
}

export async function Fix(call: Call) {
  const cur = call.inputs.current as { ref: string; number: number };
  const c = issueCases[cur.ref] ?? {};
  const again = reasonOf(call.prompt) !== undefined;
  const red = c.ciRed === "always" || (!!c.ciRed && !again);
  const repo = cur.ref.split("#")[0];
  return { outputs: { handback: { repo, pr: 500 + cur.number, headSha: sha(`${cur.ref}:${red ? "red" : "green"}`), ticket: cur.ref, ci: red ? "red" : "green" } }, summary: red ? "CI red" : "handed back" };
}

export async function VersionPr(call: Call) {
  const repo = String(call.inputs.repo);
  return { outputs: { handback: { repo, pr: repos[repo].versionPr, headSha: sha(`${repo}:version`), ticket: "version packages", ci: "green" } }, summary: "version PR handed back" };
}

export async function Review(call: Call) {
  const kind = call.inputs.kind;
  const pr = call.inputs.prInfo as { repo: string; headSha: string };
  const key = kind === "release" ? `${pr.repo}:version` : (call.inputs.current as { ref: string }).ref;
  const pass = ((parse(call.inputs.records) as unknown[] | undefined) ?? []).length + 1;
  const findings = issueCases[key]?.reviews?.[pass - 1] ?? [];
  return { outputs: { findings, reviewedHead: pr.headSha }, summary: `${findings.length} findings` };
}

export async function Judge(call: Call) {
  const findings = (parse(call.inputs.findings) as Finding[]) ?? [];
  const pass = Number(call.inputs.pass ?? 1);
  const pr = call.inputs.prInfo as { headSha: string };
  const c = issueCases[(call.inputs.current as { ref?: string } | undefined)?.ref ?? ""] ?? {};
  const judged = findings.map((f) => {
    const severity = f.class === "d" && !f.failOpen ? "critical" : f.failOpen ? "high" : f.proposed;
    const reason = f.class === "d" && !f.failOpen ? "Newly grants authority to requests that did not have it: class d, whatever the data loss." : f.failOpen ? "Below the gate but fails open: upgraded to high, the cheap fix rides along." : `As proposed, class ${f.class}.`;
    return { title: f.title, severity, reason, outOfScope: f.outOfScope };
  });
  const critical = judged.filter((f) => f.severity === "critical");
  const human = findings.find((f) => f.needsHuman);
  const fixes = judged.filter((f) => !f.outOfScope && (f.severity === "high" || f.severity === "critical")).map((f) => ({ finding: f.title, row: `| ${f.title} | ${f.severity} | ${pr.headSha.slice(0, 7)} |`, gateLine: `<!-- gate: ${pr.headSha} fixed ${f.title} -->` }));
  const record = ["Gate record", "| finding | severity | fixed in |", "|---|---|---|", ...judged.map((f) => `| ${f.title} | ${f.severity} | ${fixes.some((x) => x.finding === f.title) ? pr.headSha.slice(0, 7) : "—"} |`), `<!-- gate: ${pr.headSha} pass ${pass} -->`].join("\n");
  const outOfScope = findings.filter((f) => f.outOfScope).map((f) => ({ title: f.title, body: f.evidence }));
  let decision = "merge";
  let steps: string | undefined;
  if (c.judge === "badMerge") decision = "merge";
  else if (human) { decision = "waitingOnHuman"; steps = human.needsHuman; }
  else if (critical.length && pass < 3) decision = "reverify";
  else if (critical.length) { decision = "waitingOnHuman"; steps = `Decide how to migrate or reject: ${critical.map((f) => f.title).join("; ")} is still open after three passes.`; }
  return { outputs: { verdict: { decision, findings: judged.map(({ outOfScope: _o, ...f }) => f), fixes, record, ...(steps ? { steps } : {}), outOfScope } }, summary: decision };
}

export async function GateFix(call: Call) {
  const pr = call.inputs.prInfo as { headSha: string };
  return { outputs: { fixHead: { headSha: sha(`${pr.headSha}:fix`), ci: "green" } }, summary: "fixed" };
}

export async function Land(call: Call) {
  const pr = call.inputs.prInfo as { repo: string; headSha: string };
  const v = (parse(call.inputs.verdictObj) as any) ?? {};
  const fixes: { finding: string }[] = v.fixes ?? [];
  const earlier = ((parse(call.inputs.records) as any[]) ?? []).flatMap((r) => r?.outOfScope ?? []);
  const filed = [...earlier, ...(v.outOfScope ?? [])].map((_: unknown, i: number) => `${pr.repo}#${300 + i}`);
  return { outputs: { landed: { merged: true, sha: fixes.length ? sha(`${pr.headSha}:ride`) : pr.headSha, recordPosted: true, closed: true, fixed: fixes.map((f) => f.finding), filed } }, summary: "landed" };
}

export async function Release(call: Call) {
  const repo = String(call.inputs.repo);
  const r = repos[repo];
  const pkgs: string[] = (parse(call.inputs.packages) as string[]) ?? r.packages;
  if (r.publish === "404")
    return { outputs: { release: { merged: true, job: "failure", versions: Object.fromEntries(pkgs.map((p) => [p, "1.0.0"])), notFound: pkgs, trustComment: `Waiting on human: npm has no trusted publisher for ${repo}.\n${pkgs.map((p) => `npm trust github ${p} --repo ${repo} --workflow ci.yml`).join("\n")}\nThen re-run the failed publish job.` } }, summary: "404" };
  return { outputs: { release: { merged: true, job: "success", versions: Object.fromEntries(pkgs.map((p) => [p, "1.1.0"])), notFound: [] } }, summary: "released" };
}

export async function Park(call: Call) {
  const held = call.inputs.held as { target: string; why: string; steps?: string };
  const release = await text(call.files.read("/release.md"));
  const first = /## First publish\n([\s\S]*?)(\n## |$)/.exec(release)?.[1]?.trim();
  const steps = held.steps || (/first publish/.test(held.why) && first ? first : "Read the pull request's gate record and decide whether to merge, fix or close it.");
  return { outputs: { parked: { target: held.target, comment: `Waiting on human: ${held.why}\n\nSteps:\n1. ${steps}` } }, summary: "parked" };
}
