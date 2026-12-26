// CodeReview's stand-ins. They read the fake through repos.json (the fake's own source: fixtures/setup.sh builds it),
// deciding only from inputs the real agent also gets (repo, fixedPoint, specPath, trackerDoc, specAnswer).
import data from "./repos.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
type Repo = { branch: string; base: Record<string, string>; commits: { message: string; files: Record<string, string> }[]; refs: Record<string, string>; since: Record<string, { commits: string; files: string[] }> };

const repos = (data as any).repos as Record<string, Repo>;
const tracker = (data as any).tracker as Record<string, string>;
const enc = (s: string) => [new TextEncoder().encode(s)];
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1] ?? "";

// The stand-ins' own judgments, keyed by what they read: their loops on inputs no honest agent would get wrong.
const QUIRKS = {
  shortSha: ["issue v1.0"], // Resolve returns an abbreviated sha every time: Resolve's bound
  emptySpec: ["notes/empty.md"], // FindSpec takes an empty file for the spec every time: FindSpec's bound
  missOnce: ["plain"], // FindStandards misses CONTRIBUTING.md on the first visit
  missAlways: ["legacy"], // FindStandards misses CONTRIBUTING.md every time: FindStandards' bound
};

function repoOf(call: Call): [string, Repo] {
  const name = String(call.inputs.repo ?? "").split("/").filter(Boolean).pop() ?? "";
  const repo = repos[name];
  if (!repo) throw new Error(`${call.inputs.repo} is not a git repository`); // the real agent could not work either
  return [name, repo];
}
const filesOf = (r: Repo) => {
  const all: Record<string, string> = { ...r.base };
  for (const c of r.commits) Object.assign(all, c.files);
  return all;
};
const rel = (p: string) => String(p).replace(/^.*\/(repos\/[^/]+)\//, "").replace(/^repos\/[^/]+\//, "").replace(/^\.\//, "");

export async function Resolve(call: Call) {
  const [name, repo] = repoOf(call);
  const fp = String(call.inputs.fixedPoint ?? "").trim();
  const sha = repo.refs[fp];
  if (!sha) return { outputs: { pinStatus: "badRef" }, summary: `${fp} does not resolve.` };
  if (sha === repo.refs.HEAD) return { outputs: { pinStatus: "emptyDiff" }, summary: "Empty diff." };
  const since = repo.since[fp];
  const short = QUIRKS.shortSha.includes(`${name} ${fp}`);
  return {
    outputs: { pinStatus: "ok", baseSha: short ? sha.slice(0, 7) : sha, commits: since.commits, changedFiles: since.files },
    summary: `Pinned ${fp} at ${sha.slice(0, 7)}.`,
  };
}

export async function FindSpec(call: Call) {
  const [, repo] = repoOf(call);
  const files = filesOf(repo);
  const write = async (source: string, from: string, text: string) => {
    await call.files.write("/spec.md", enc(text));
    return { outputs: { specSource: source, specFrom: from }, summary: `Spec from ${from}.` };
  };
  const usable = (p?: string) => {
    if (!p) return undefined;
    const r = rel(p);
    if (QUIRKS.emptySpec.includes(r) && r in files) return { path: r, text: files[r] };
    return files[r]?.trim() ? { path: r, text: files[r] } : undefined;
  };
  const answer = String(call.inputs.specAnswer ?? "").trim();
  if (answer) {
    const a = usable(answer);
    return a ? write("answer", a.path, a.text) : { outputs: { specSource: "none" }, summary: `Nothing at ${answer}.` };
  }
  if (String(call.inputs.trackerDoc ?? "").trim()) {
    const refs = repo.commits.flatMap((c) => [...c.message.matchAll(/#(\d+)/g)].map((m) => m[1]));
    const n = refs.find((r) => tracker[r]);
    if (n) return write("issue", `#${n}`, tracker[n]);
  }
  const arg = usable(call.inputs.specPath);
  if (arg) return write("argument", arg.path, arg.text);
  const feature = repo.branch.split("/").pop() ?? "";
  const file = Object.keys(files).find((f) => /^(docs|specs|\.scratch)\//.test(f) && f.includes(feature) && files[f].trim());
  if (file) return write("file", file, files[file]);
  return { outputs: { specSource: "none" }, summary: "No spec found." };
}

export async function FindStandards(call: Call) {
  const [name, repo] = repoOf(call);
  const files = Object.keys(repo.base);
  let found = files.filter((f) => /(^|\/)(CODING_STANDARDS|CONTRIBUTING)\.md$|^docs\/style\.md$/.test(f));
  const mandatory = files.filter((f) => f === "CODING_STANDARDS.md" || f === "CONTRIBUTING.md");
  const reason = reasonOf(call.prompt);
  if (QUIRKS.missAlways.includes(name) || (QUIRKS.missOnce.includes(name) && !reason.startsWith("Check:")))
    found = found.filter((f) => f !== "CONTRIBUTING.md");
  return { outputs: { standardsFiles: found, mandatoryFound: mandatory }, summary: `${found.length} standards files.` };
}
