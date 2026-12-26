// Lane's stand-ins: they read the fake through lanes.json (fixtures/setup.sh writes the fake from it),
// deciding only from what the real agent reads (the issue, CI, the findings, the verdict, npm).
import lanes from "./lanes.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
type Finding = { id: string; summary: string; class: string; severity: string; failOpen: boolean; grantsAuthority: boolean; productionPath: boolean; belowGate: boolean; needsHuman: string };
const L = lanes as unknown as {
  issues: Record<string, { ci?: string; mergeRefused?: boolean; filed: string[]; reviews: Finding[][] }>;
  versions: Record<string, { packages: { name: string; version: string }[]; npm: string; new?: string[] }>;
};
const enc = (s: string) => [new TextEncoder().encode(s)];
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];
// A fixed 40-character hex id from a text (FNV-1a, five rounds): the fake's commit ids.
const sha = (s: string) => [0, 1, 2, 3, 4].map((k) => {
  let h = 0x811c9dc5 ^ k;
  for (const c of `${k}:${s}`) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, "0");
}).join("");
async function text(call: Call, p: string) {
  let s = "";
  for await (const c of call.files.read(p)) s += new TextDecoder().decode(c);
  return s;
}

// CI as the fake shows it: "always" red, "once" red until the check sent the handback back.
function ciFor(entry: { ci?: string } | undefined, reason?: string) {
  if (entry?.ci === "always") return "red";
  if (entry?.ci === "once" && !reason?.startsWith("Check:")) return "red";
  return "green";
}

export async function Fix(call: Call) {
  const cur = call.inputs.current;
  const entry = L.issues[cur.ref];
  const reason = reasonOf(call.prompt);
  const verdict = await text(call, "/verdict.md");
  const headSha = sha(`${cur.ref}|${call.inputs.lastReviewedSha ?? ""}|${reason ?? ""}|${verdict.length}`);
  return {
    outputs: { handback: { repo: call.inputs.repo, pr: 100 + Number(cur.number), headSha, ticket: cur.ref, ci: ciFor(entry, reason) }, filed: entry?.filed ?? [] },
    summary: `Handed back ${cur.ref}.`,
  };
}

export async function VersionPr(call: Call) {
  const v = L.versions[call.inputs.repo];
  const reason = reasonOf(call.prompt);
  const headSha = sha(`${call.inputs.repo}|version|${call.inputs.lastReviewedSha ?? ""}|${reason ?? ""}`);
  return { outputs: { handback: { repo: call.inputs.repo, pr: 900, headSha, ticket: "version", ci: "green", packages: v.packages } }, summary: "Version pull request handed back." };
}

export async function Review(call: Call) {
  const { repo, pr, head, kind, passes, current } = call.inputs;
  const reviews = kind === "version" ? [[]] : L.issues[current?.ref]?.reviews ?? [[]];
  const findings = reviews[Math.min(Number(passes) - 1, reviews.length - 1)];
  const body = [`Reviewed: ${repo}#${pr} at ${head}`, `Pass: ${passes}`, "", ...findings.map((f) => `## ${f.id} (${f.class}, ${f.severity})\n\n${f.summary}\n`)].join("\n");
  await call.files.write("/review.md", enc(`${body}\n`));
  return { outputs: { findings, reviewedSha: head, filed: [] }, summary: `${findings.length} findings.` };
}

const RANK = ["low", "medium", "high", "critical"];
export async function Judge(call: Call) {
  const findings = (call.inputs.findingList ?? []) as Finding[];
  const ruled = reasonOf(call.prompt)?.startsWith("Check:");
  const judged = findings.map((f) => {
    let severity = f.severity;
    let cls = f.class;
    if (f.grantsAuthority) { cls = "d"; severity = "critical"; }
    // The honest slip: a first pass keeps the reviewer's "below the gate" severity; the check's reason upgrades it.
    if (f.failOpen && ruled && RANK.indexOf(severity) < RANK.indexOf("high")) severity = "high";
    const reason = f.grantsAuthority ? "newly grants authority: class d" : f.failOpen && severity === "high" ? "fails open: upgraded to high, a cheap fix rides along" : f.productionPath ? "as the reviewer found it" : "the test bypasses the production path: no evidence";
    return { id: f.id, severity, class: cls, reason };
  });
  const offPath = findings.some((f) => !f.productionPath);
  const human = findings.find((f) => f.needsHuman);
  const critical = judged.some((j) => j.severity === "critical");
  const decision = offPath ? "reproduce" : human ? "waitingOnHuman" : critical ? "reverify" : "merge";
  const fixes = decision === "merge" ? judged.filter((j) => j.severity !== "low").map((j) => ({ id: j.id, row: `| ${j.id} | ${j.severity} | fixed before merge |`, gate: `<!-- gate: ${j.id} ${j.severity} fix -->` })) : [];
  const lines = ["# Verdict", "", ...judged.map((j) => `- ${j.id}: ${j.severity} (class ${j.class}) — ${j.reason}`), "", ...fixes.flatMap((x) => [x.row, x.gate]), "", `Decision: ${decision}`, ""];
  await call.files.write("/verdict.md", enc(lines.join("\n")));
  return { outputs: { judged, decision, fixes, ...(human ? { humanSteps: human.needsHuman } : {}) }, summary: `Decision ${decision}.` };
}

export async function Land(call: Call) {
  const entry = L.issues[call.inputs.current.ref];
  const refused = entry?.mergeRefused;
  const landing = { pr: call.inputs.pr, merged: !refused, mergeSha: refused ? "" : sha(`merge|${call.inputs.head}`), recordPosted: true, closed: !refused };
  return { outputs: { landing }, summary: refused ? "The merge was refused." : "Merged." };
}

export async function Hold(call: Call) {
  return { outputs: { hold: { ref: call.inputs.holdWhat, commentId: `comment-${sha(String(call.inputs.holdWhat)).slice(0, 8)}`, prOpen: true } }, summary: "Waiting on human commented." };
}

export async function Release(call: Call) {
  const v = L.versions[call.inputs.repo];
  const fresh = v.new ?? [];
  if (fresh.length) return { outputs: { release: { status: "firstPublish", merged: false, versions: {}, commentId: "comment-first", steps: `First publish of ${fresh.join(", ")}, then add its npm trusted publisher; then merge version pull request #${call.inputs.pr}.` } }, summary: "First publish needed." };
  if (v.npm === "404") return { outputs: { release: { status: "trustMissing", merged: true, versions: {}, commentId: "comment-trust", steps: `npm trust github ${v.packages.map((p) => p.name).join(" ")} --repo ${call.inputs.repo}; re-run the failed publish job.` } }, summary: "Trusted publisher missing." };
  const versions = Object.fromEntries(v.packages.map((p) => [p.name, p.version]));
  return { outputs: { release: { status: "released", merged: true, versions, commentId: "", steps: "" } }, summary: "Released." };
}
