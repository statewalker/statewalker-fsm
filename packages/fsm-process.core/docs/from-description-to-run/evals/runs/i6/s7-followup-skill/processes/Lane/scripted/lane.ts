// Scripted stand-ins of Lane's agent states. Each reads its inputs as the real agent would; the
// judgments a real agent makes (what a reviewer finds, which issue cannot be fixed, what npm
// answers) sit in repos.json, keyed by the repository and the issue, the same JSON setup.sh writes the fakes from.
import data from "./repos.json";

type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};
type Pkg = { name: string; version: string; published: boolean; trusted: boolean };
type Finding = { id: string; title: string; severity: string; failOpen?: boolean; evidence: string };
const D = data as unknown as {
  repos: Record<string, { packages: Pkg[]; deferredBugs: { ref: string; title: string }[] }>;
  reviews: Record<string, Finding[][]>;
  filed: Record<string, { ref: string; title: string }[]>;
  cannotFix: Record<string, string>;
};
const sha = (s: string) => {
  let h = 0x811c9dc5;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h.toString(16).padStart(8, "0");
};
const passOf = (cursor: string) => Number(/pass (\d+)/.exec(cursor)?.[1] ?? 1);
const prOf = (repo: string, ref: string) => (ref.endsWith(" release") ? `${repo}#pull-200` : `${repo}#pull-${100 + Number(ref.split("#")[1])}`);

export async function Prepare(call: Call) {
  const repo: string = input(call.prompt, "repo");
  const r = D.repos[repo];
  if (!r) throw new Error(`${repo} is not in the repositories folder: it cannot be cloned.`);
  const releaseMechanics = {
    versionPr: "changesets opens 'version packages' on main",
    publishJob: "the publish job in ci.yml runs on the merge commit of the version pull request",
    firstPublish: "a human publishes the first version by hand and adds the npm trusted publisher",
    packages: r.packages.map((p) => ({ name: p.name, published: p.published })),
  };
  return { outputs: { releaseMechanics, deferredBugs: r.deferredBugs }, summary: `prepared ${repo}` };
}

export async function Work(call: Call) {
  const repo: string = input(call.prompt, "repo");
  const item = input(call.prompt, "item");
  const cursor: string = input(call.prompt, "cursor");
  const cannot = D.cannotFix[item.ref];
  if (cannot) throw new Error(cannot);
  const pr = prOf(repo, item.ref);
  return {
    outputs: { workedOf: cursor, handback: { repo, pr, headSha: sha(`${cursor} work`), ticket: item.ref }, filed: [] },
    summary: `${pr} green`,
  };
}

export async function Review(call: Call) {
  const item = input(call.prompt, "item");
  const cursor: string = input(call.prompt, "cursor");
  const findings = D.reviews[item.ref]?.[passOf(cursor) - 1] ?? [];
  const filed = passOf(cursor) === 1 ? (D.filed[item.ref] ?? []) : [];
  return { outputs: { reviewedOf: cursor, findings, filed }, summary: `${findings.length} findings` };
}

export async function Judge(call: Call) {
  const cursor: string = input(call.prompt, "cursor");
  const pass = passOf(cursor);
  const found: Finding[] = input(call.prompt, "findings") ?? [];
  const findings = found.map((f) => {
    if (f.severity === "critical") return { id: f.id, severity: "critical", reason: `${f.title}: newly opened authority (class d), reproduced through the shipped transport.`, fix: `close: ${f.title}` };
    if (f.failOpen) return { id: f.id, severity: "high", reason: `${f.title}: below the gate but fails open, upgraded to high; the cheap fix rides along.`, fix: `fail closed: ${f.title}` };
    return { id: f.id, severity: f.severity, reason: f.title };
  });
  const critical = findings.some((f) => f.severity === "critical");
  const decision = critical ? "reverify" : "merge";
  const records = findings.filter((f) => f.fix).map((f) => `| ${f.id} | ${f.severity} | ${f.fix} | pass ${pass} |`);
  const gateLine = `<!-- gate: pass=${pass} decision=${decision} findings=${findings.length} -->`;
  return { outputs: { judgedOf: cursor, verdict: { decision, findings, records, gateLine } }, summary: decision };
}

export async function FixFindings(call: Call) {
  const repo: string = input(call.prompt, "repo");
  const item = input(call.prompt, "item");
  const cursor: string = input(call.prompt, "cursor");
  return {
    outputs: { fixedOf: cursor, handback: { repo, pr: prOf(repo, item.ref), headSha: sha(`${cursor} fix`), ticket: item.ref }, filed: [] },
    summary: "fixes pushed",
  };
}

export async function Land(call: Call) {
  const cursor: string = input(call.prompt, "cursor");
  const handback = input(call.prompt, "handback");
  const verdict = input(call.prompt, "verdict");
  return {
    outputs: { landedOf: cursor, landed: { pr: handback.pr, mergedSha: sha(`${cursor} merge`), record: [...(verdict?.records ?? []), verdict?.gateLine].join("\n") } },
    summary: `merged ${handback.pr}`,
  };
}

export async function Publish(call: Call) {
  const repo: string = input(call.prompt, "repo");
  const cursor: string = input(call.prompt, "cursor");
  const pkgs = D.repos[repo]?.packages ?? [];
  const fresh = pkgs.filter((p) => !p.published);
  if (fresh.length) {
    const steps = fresh.map((p) => `first publish of ${p.name}: publish its first version by hand (npm publish --access public), add its npm trusted publisher for ${repo}, then merge the version pull request`).join("; ");
    return { outputs: { publishedOf: cursor, release: { status: "firstPublish", versions: "", steps } }, summary: "first publish needed" };
  }
  const untrusted = pkgs.filter((p) => !p.trusted);
  if (untrusted.length) {
    const steps = untrusted.map((p) => `npm trust github ${p.name} --repo ${repo} --file ci.yml`).join("; ") + "; then re-run the failed publish job";
    return { outputs: { publishedOf: cursor, release: { status: "trustMissing", versions: "", steps } }, summary: "404: no trusted publisher" };
  }
  const versions = pkgs.map((p) => `${p.name}@${p.version.replace(/\d+$/, (n) => String(Number(n) + 1))}`).join(", ");
  return { outputs: { publishedOf: cursor, release: { status: "released", versions, steps: "" } }, summary: `npm serves ${versions}` };
}

export async function Park(call: Call) {
  const item = input(call.prompt, "item");
  const cursor: string = input(call.prompt, "cursor");
  const handback = input(call.prompt, "handback");
  const verdict = input(call.prompt, "verdict");
  const own = handback?.ticket === item.ref;
  const cannot = D.cannotFix[item.ref];
  const steps = cannot
    ? `${cannot} Reproduce it with production credentials and attach the failing request to ${item.ref}.`
    : `Decide on ${own ? handback.pr : item.ref}: ${(verdict?.findings ?? []).filter((f: any) => f.severity === "critical").map((f: any) => f.reason).join(" ") || "see the last verdict"}; fix or accept the risk, then merge it by hand.`;
  return { outputs: { parkedOf: cursor, waiting: { ref: item.ref, pr: own ? handback.pr : null, prOpen: own, steps } }, summary: "Waiting on human posted" };
}
