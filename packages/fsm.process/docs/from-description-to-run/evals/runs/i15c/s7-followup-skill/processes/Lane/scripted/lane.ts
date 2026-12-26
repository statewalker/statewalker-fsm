// Lane's stand-ins: they decide only from their inputs and the fake's JSON copy beside them, keyed by issue and repository.
import table from "./lane.json";

type Call = { prompt: string; inputs: Record<string, any> };
const T = table as any;
const parse = (v: unknown) => (typeof v === "string" && "[{".includes(v.trim().charAt(0)) ? JSON.parse(v) : v);
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];
// A fixed 40-character hex id from a text, so runs are reproducible (the fake's ids are fixed too).
function sha(text: string) {
  let out = "";
  let h = 2166136261;
  for (let round = 0; out.length < 40; round++) {
    for (const ch of `${text}:${round}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    out += h.toString(16).padStart(8, "0");
  }
  return out.slice(0, 40);
}
const num = (ref: string) => Number(String(ref).split("#")[1]);

export async function Fix(call: Call) {
  const current = parse(call.inputs.current) as any;
  const row = T.issues[current.ref] ?? {};
  if (row.ci === "red") throw new Error(`CI on ${current.ref}'s head stays red`); // the real agent cannot hand back either
  const handback = { repo: call.inputs.repo, pr: 100 + num(current.ref), headSha: sha(`${current.ref}:fix`), issue: current.ref, claimed: true, ci: "green" };
  return { outputs: { handback, filed: row.filed ?? [] }, summary: `Pull request #${handback.pr} green.` };
}

export async function VersionPr(call: Call) {
  const handback = { repo: call.inputs.repo, pr: 200, headSha: sha(`${call.inputs.repo}:version`), issue: "", title: "version packages", ci: "green" };
  return { outputs: { handback }, summary: "Version pull request green." };
}

export async function Review(call: Call) {
  const h = parse(call.inputs.handback) as any;
  const current = parse(call.inputs.current) as any;
  const pass = Number(call.inputs.passes ?? 0); // passes before this one
  const row = call.inputs.kind === "release" ? { reviews: T.repos[h.repo]?.releaseReviews } : T.issues[current?.ref] ?? {};
  const reviews: any[][] = row.reviews ?? [[]];
  const findings = reviews[Math.min(pass, reviews.length - 1)];
  const testEvidence = (row.evidence ?? [])[pass] ?? "production";
  return { outputs: { findings, reviewedSha: h.headSha, testEvidence }, summary: `${findings.length} findings.` };
}

const RANK = ["low", "medium", "high", "critical"];
export async function Judge(call: Call) {
  const findings: any[] = parse(call.inputs.findings) ?? [];
  const current = parse(call.inputs.current) as any;
  const h = parse(call.inputs.handback) as any;
  const reason = reasonOf(call.prompt);
  const misjudge = Boolean(T.issues[current?.ref]?.misjudge) && !reason; // the table's lapse: unreadable responses read as lowering the class
  const judged = findings.map((f) => {
    const cls = f.grantsAuthority && !misjudge ? "d" : f.class;
    let severity = f.failsOpen && RANK.indexOf(f.severity) < 2 ? "high" : f.severity;
    if (f.grantsAuthority && !misjudge && RANK.indexOf(severity) < 2) severity = "high";
    const toFix = RANK.indexOf(severity) >= 2;
    return {
      id: f.id, class: cls, severity,
      reason: misjudge ? "the responses are unreadable, so nothing leaks" : f.grantsAuthority ? "newly grants authority: class d" : f.failsOpen ? "fails open: upgraded to high" : "as reviewed",
      ...(toFix ? { fix: `fix: ${f.title}`, recordRow: `| ${f.id} | ${cls} | ${severity} | ${f.title} | fixed in #${h.pr} |`, gateLine: `<!-- gate: ${f.id} ${cls} ${severity} fixed -->` } : {}),
    };
  });
  const decision = call.inputs.testEvidence === "direct" ? "reproduce" : judged.some((j) => j.severity === "critical") ? "reverify" : "merge";
  return { outputs: { verdict: { decision, findings: judged } }, summary: `Decision ${decision}.` };
}

export async function Refix(call: Call) {
  const h = parse(call.inputs.handback) as any;
  return { outputs: { handback: { ...h, headSha: sha(`${h.headSha}:refix`), ci: "green" }, filed: [] }, summary: "Fix pushed, CI green." };
}

export async function ReleaseFix(call: Call) {
  const h = parse(call.inputs.handback) as any;
  const verdict = parse(call.inputs.verdict) as any;
  const fixedFindings = (verdict?.findings ?? []).filter((j: any) => j.recordRow).map((j: any) => j.id);
  return { outputs: { handback: { ...h, headSha: sha(`${h.headSha}:release-fix`), ci: "green" }, releaseFixed: { pr: h.pr, fixedFindings, recordPosted: true }, filed: [] }, summary: "Release fixes pushed." };
}

export async function Apply(call: Call) {
  const h = parse(call.inputs.handback) as any;
  const current = parse(call.inputs.current) as any;
  const verdict = parse(call.inputs.verdict) as any;
  if (call.inputs.gateEnd === "approved") {
    const fixedFindings = (verdict?.findings ?? []).filter((j: any) => j.recordRow).map((j: any) => j.id);
    const landed = { issue: current.ref, pr: h.pr, mergeSha: sha(`${h.pr}:${current.ref}:merge`), headSha: h.headSha, fixedFindings, recordPosted: true, closed: true };
    return { outputs: { landed, filed: [] }, summary: `Merged #${h.pr}.` };
  }
  const open = (verdict?.findings ?? []).filter((j: any) => j.severity === "critical").map((j: any) => `${j.id} (${j.reason})`);
  const ref = call.inputs.kind === "release" ? `${call.inputs.repo}#${h.pr}` : current.ref;
  const steps = verdict?.steps || `Decide on the critical finding still open after three passes, ${open.join(", ")}: fix it on pull request #${h.pr} or close the pull request; then name another branch for the lane.`;
  return { outputs: { waiting: { ref, pr: h.pr, steps }, filed: [] }, summary: `Waiting on human on ${ref}.` };
}

export async function Publish(call: Call) {
  const h = parse(call.inputs.handback) as any;
  const repo = T.repos[call.inputs.repo] ?? { packages: {} };
  const entries = Object.entries(repo.packages) as [string, any][];
  const brandNew = entries.some(([, p]) => p.npm === "new");
  const versions: Record<string, string> = {};
  const npmView: Record<string, string> = {};
  const waiting: any[] = [];
  for (const [name, p] of entries) {
    versions[name] = p.next;
    if (p.npm === "new") {
      npmView[name] = "404";
      waiting.push({ package: name, reason: "firstPublish", steps: `Publish ${name}@${p.next} by hand as PUBLISHING.md says (npm publish --access public), add its npm trusted publisher, then merge pull request #${h.pr}.` });
    } else if (brandNew) npmView[name] = p.current; // left unreleased with the version pull request open
    else if (p.npm === "untrusted") {
      npmView[name] = "404";
      waiting.push({ package: name, reason: "noTrustedPublisher", steps: `npm trust github ${name} --repo ${call.inputs.repo} --file ci.yml; then re-run the failed publish job.` });
    } else npmView[name] = p.next;
  }
  const merged = !brandNew;
  const releaseResult = { status: waiting.length ? "waitingOnHuman" : "released", merged, ...(merged ? { mergeSha: sha(`${h.pr}:release`) } : {}), versions, npmView, waiting };
  return { outputs: { releaseResult }, summary: releaseResult.status };
}
