// Lane's stand-ins. lane.json is the fake host's source: per repository its notes and release
// outcome, per issue the reviewer's findings for each pass and which checks it gets wrong.
import world from "./lane.json";

type Call = {
  prompt: string; inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const W = world as { repos: Record<string, any>; issues: Record<string, any> };
const enc = (s: string) => [new TextEncoder().encode(s)];
const text = async (chunks: AsyncIterable<Uint8Array>) => {
  let s = ""; const d = new TextDecoder();
  try { for await (const c of chunks) s += d.decode(c, { stream: true }); } catch { return ""; }
  return s;
};
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1] ?? "";
/** A fixed 40-hex id per text, like a commit SHA. */
function sha(s: string) {
  let out = "";
  for (let k = 0; k < 5; k++) {
    let h = 0x811c9dc5 ^ k;
    for (const ch of `${k}:${s}`) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
    out += h.toString(16).padStart(8, "0");
  }
  return out;
}
const subject = (i: Record<string, any>) =>
  i.kind === "version"
    ? { ref: `${i.repo} release`, head: i.versionHandback?.headSha, pr: i.versionHandback?.pr, data: { passes: W.repos[i.repo]?.versionPasses ?? [[]] } as any }
    : { ref: i.current?.ref, head: i.handback?.headSha, pr: i.handback?.pr, data: W.issues[i.current?.ref] ?? { passes: [[]] } };
const prevHead = (verdict: string, ref: string) => {
  const m = /^Verdict: (.+) @ ([0-9a-f]{40})/m.exec(verdict);
  return m && m[1].trim() === ref ? m[2] : undefined;
};

export async function Prepare(call: Call) {
  const repo = call.inputs.repo, r = W.repos[repo];
  if (!r || r.missing) throw new Error(`${repo} is not on the host (${call.inputs.origin}/${repo}.git does not exist)`);
  const bugs = r.deferred.length ? r.deferred.map((b: string) => `- ${b}`).join("\n") : "none";
  const release = r.prepare === "alwaysWrong" ? "" : `\n## Release\n\n${r.release}\n`;
  await call.files.write("/repo-notes.md", enc(`Repository: ${repo}\n\n## Deferred bugs\n\n${bugs}\n${release}`));
  return { outputs: {}, summary: `prepared ${repo}` };
}

export async function Work(call: Call) {
  const { repo, current } = call.inputs;
  const verdict = await text(call.files.read("/verdict.md"));
  const before = prevHead(verdict, current.ref);
  const headSha = before ? sha(`${before}:fix`) : sha(current.ref);
  const handback = { repo, issue: current.ref, pr: `#${100 + Number(current.ref.split("#")[1])}`, headSha, ci: "green" };
  return { outputs: { handback }, summary: `${current.ref}: ${handback.pr} @ ${headSha.slice(0, 7)}, CI green` };
}

export async function Review(call: Call) {
  const s = subject(call.inputs);
  const verdict = await text(call.files.read("/verdict.md"));
  const pass = prevHead(verdict, s.ref) ? 2 : 1;
  const passes: any[][] = s.data.passes;
  let findings = (passes[Math.min(pass, passes.length) - 1] ?? []).map(({ fix, ...f }: any) => f);
  const mode = s.data.review;
  if (mode === "alwaysWrong" || (mode === "wrongOnce" && !reasonOf(call.prompt).startsWith("Check:")))
    findings = [{ id: "F9", severity: "severe", class: "a", scope: "in", summary: "Unclear naming", failsOpen: false }];
  const lines = findings.map((f: any) => `- [${f.id}] ${f.severity} (${f.class}, ${f.scope}): ${f.summary}`);
  await call.files.write("/review.md", enc(`Review: ${s.ref} @ ${s.head}\n\n${lines.join("\n") || "No findings."}\n`));
  return { outputs: { findings, reviewedSha: s.head }, summary: `${findings.length} findings` };
}

export async function Judge(call: Call) {
  const s = subject(call.inputs);
  const findings: any[] = call.inputs.findings ?? [];
  const data = s.data.passes.flat();
  const judged = findings.map((f) => {
    const severity = f.failsOpen && (f.severity === "medium" || f.severity === "low") ? "high" : f.severity;
    const fix = f.scope === "in" && (severity !== "low" || data.find((x: any) => x.id === f.id)?.fix === true);
    const reason = f.scope === "out" ? "outside the issue's scope: file it as a new issue"
      : f.failsOpen ? "fails open: newly grants authority (class d)" : `class ${f.class}, as the reviewer showed`;
    return { id: f.id, severity, reason, fix };
  });
  const critical = judged.some((j) => j.severity === "critical" && findings.find((f) => f.id === j.id)?.scope === "in");
  let decision = critical ? "reverify" : "merge";
  const mode = s.data.judge;
  if (mode === "alwaysWrong" || (mode === "wrongOnce" && !reasonOf(call.prompt).startsWith("Check:"))) decision = "ship";
  const previous = await text(call.files.read("/verdict.md"));
  const carried = prevHead(previous, s.ref) ? (/## Out of scope\n\n([\s\S]*?)\n\n/.exec(previous)?.[1] ?? "").split("\n").filter((l) => l.startsWith("- [")) : [];
  const out = [...carried, ...findings.filter((f) => f.scope === "out").map((f) => `- [${f.id}] ${f.summary}`)];
  const lines = judged.map((j) => {
    const row = j.fix ? `\n  | ${s.pr} | ${j.id} | ${j.severity} | fix before merge |\n  <!-- gate: ${j.id} ${j.severity} fix-before-merge -->` : "";
    return `- [${j.id}] ${j.severity}: ${j.reason}${row}`;
  });
  await call.files.write("/verdict.md", enc(`Verdict: ${s.ref} @ ${s.head}\n\n${lines.join("\n") || "No findings."}\n\n## Out of scope\n\n${out.join("\n") || "none"}\n\nDecision: ${decision}\n`));
  return { outputs: { decision, judged }, summary: decision };
}

const filedFrom = async (call: Call) => {
  const verdict = await text(call.files.read("/verdict.md"));
  const out = (/## Out of scope\n\n([\s\S]*?)\n\n/.exec(verdict)?.[1] ?? "").split("\n").filter((l) => l.startsWith("- ["));
  return out.map((_, i) => `${call.inputs.repo}#${200 + i}`);
};

export async function Land(call: Call) {
  const { current, handback } = call.inputs;
  const landed = { issue: current.ref, pr: handback.pr, mergeSha: sha(`${handback.headSha}:merge`), recordPosted: true, closed: true, filed: await filedFrom(call) };
  return { outputs: { landed }, summary: `merged ${handback.pr}` };
}

export async function VersionPr(call: Call) {
  const { repo } = call.inputs;
  const verdict = await text(call.files.read("/verdict.md"));
  const before = prevHead(verdict, `${repo} release`);
  const versionHandback = { repo, pr: "#300", headSha: before ? sha(`${before}:fix`) : sha(`${repo}:version`), ci: "green", packages: W.repos[repo].packages };
  return { outputs: { versionHandback }, summary: `version packages ${versionHandback.pr}` };
}

export async function Publish(call: Call) {
  const { repo, versionHandback } = call.inputs;
  const r = W.repos[repo];
  const names = Object.keys(r.packages).join(", ");
  const filed = await filedFrom(call);
  const release =
    r.publish === "firstPublish"
      ? { status: "firstPublish", pr: versionHandback.pr, packages: {}, steps: `Waiting on human: first publish of ${names}: publish its first version by hand and add its npm trusted publisher, as PUBLISHING.md says; ${versionHandback.pr} stays open until then.`, filed }
      : r.publish === "trustMissing"
        ? { status: "trustMissing", pr: versionHandback.pr, mergeSha: sha(`${versionHandback.headSha}:merge`), packages: {}, steps: `npm has no trusted publisher for ${names}: run \`npm trust github ${names} --repo ${repo} --file publish.yml\`, then re-run the failed publish job.`, filed }
        : { status: "published", pr: versionHandback.pr, mergeSha: sha(`${versionHandback.headSha}:merge`), packages: r.packages, steps: "", filed };
  return { outputs: { release }, summary: release.status };
}

export async function Hold(call: Call) {
  const s = subject(call.inputs);
  const held = { ref: s.ref, pr: s.pr, steps: `Waiting on human: ${s.pr} stays open: ${call.inputs.holdReason ?? "the gate held it"} Decide on the open critical finding in verdict.md, then merge or close ${s.pr}.`, filed: await filedFrom(call) };
  return { outputs: { held }, summary: `held ${s.ref}` };
}
