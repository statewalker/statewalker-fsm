// Stand-ins for CodeReview's agent states. They read the same JSON that fixtures/setup.sh builds the
// fake repositories and tracker from, keyed by the repository's folder name (its case).
import data from "./repos.json";

type Commit = { message: string; files: Record<string, string> };
type Repo = { head: string; tags: Record<string, number>; main: Commit[]; branch: Commit[] };
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const repos = (data as { repos: Record<string, Repo> }).repos;
const tracker = (data as { tracker: Record<string, string> }).tracker;
const enc = (s: string) => [new TextEncoder().encode(s)];
const reasonOf = (call: Call) => /## How the previous visit ended\n\n(.*)/.exec(call.prompt)?.[1];
const caseOf = (call: Call) => String(call.inputs.repo ?? "").split("/").filter(Boolean).pop() ?? "";
const repoOf = (call: Call) => {
  const r = repos[caseOf(call)];
  if (!r) throw new Error(`${call.inputs.repo} is not a git repository`);
  return r;
};
const hex = (s: string) => {
  let out = "";
  let h = 2166136261;
  while (out.length < 40) {
    for (const c of s + out.length) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    out += h.toString(16).padStart(8, "0");
  }
  return out.slice(0, 40);
};
const allFiles = (r: Repo) => {
  const f: Record<string, string> = {};
  for (const c of [...r.main, ...r.branch]) Object.assign(f, c.files);
  return f;
};

export async function PinFixedPoint(call: Call) {
  const r = repoOf(call);
  const fp = String(call.inputs.fixedPoint).trim();
  const refs = ["main", "HEAD", r.head, ...Object.keys(r.tags)];
  if (!refs.includes(fp))
    return { outputs: { resolvedSha: "none", filesChanged: 0, diffCommand: "none", commitList: "none" }, summary: "bad ref" };
  const atHead = fp === "HEAD" || fp === r.head;
  const changed = new Set<string>();
  const since = atHead ? [] : fp === "main" ? r.branch : [...r.main.slice((r.tags[fp] ?? 0) + 1), ...r.branch];
  since.forEach((c) => Object.keys(c.files).forEach((f) => changed.add(f)));
  const sha = hex(`${caseOf(call)}:${fp}`);
  // A tag pinned the first time: the stand-in gives the abbreviated SHA (a judgment gone wrong once).
  const resolvedSha = fp === "v1" && !reasonOf(call) ? sha.slice(0, 7) : sha;
  const commitList = since.length
    ? [...since].reverse().map((c) => `${hex(c.message).slice(0, 7)} ${c.message.split("\n")[0]}`).join("\n")
    : "";
  return {
    outputs: { resolvedSha, filesChanged: changed.size, diffCommand: `git diff ${fp}...HEAD`, commitList },
    summary: `${fp} pinned, ${changed.size} files`,
  };
}

export async function FindSpec(call: Call) {
  const r = repoOf(call);
  const files = allFiles(r);
  const refs = r.branch.flatMap((c) => [...c.message.matchAll(/#(\d+)/g)].map((m) => m[1]));
  const issue = call.inputs.trackerDoc ? refs.find((n) => tracker[n]) : undefined;
  if (issue) {
    await call.files.write("/spec.md", enc(tracker[issue]));
    return { outputs: { specSource: "issue", specRef: `#${issue}` }, summary: `issue #${issue}` };
  }
  const arg = call.inputs.specPath ? String(call.inputs.specPath).trim() : "";
  if (arg && files[arg]) {
    await call.files.write("/spec.md", enc(files[arg]));
    return { outputs: { specSource: "argument", specRef: arg }, summary: `argument ${arg}` };
  }
  const words = r.head.split("/").pop()!.split(/[-_]/);
  const doc = Object.keys(files).find(
    (p) => /^(docs|specs|\.scratch)\//.test(p) && words.some((w) => p.toLowerCase().includes(w.toLowerCase())),
  );
  if (doc) {
    await call.files.write("/spec.md", enc(files[doc]));
    return { outputs: { specSource: "file", specRef: doc }, summary: `file ${doc}` };
  }
  return { outputs: { specSource: "none" }, summary: "no spec found" };
}

export async function FindStandards(call: Call) {
  const r = repoOf(call);
  const files = Object.keys(allFiles(r));
  const roots = files.filter((f) => f === "CODING_STANDARDS.md" || f === "CONTRIBUTING.md");
  let listed = files.filter((f) => roots.includes(f) || /^docs\/.*(standard|style)/i.test(f));
  // The first look in docspec misses CONTRIBUTING.md (a judgment gone wrong once).
  if (caseOf(call) === "docspec" && !reasonOf(call)) listed = listed.filter((f) => f !== "CONTRIBUTING.md");
  return {
    outputs: { standardsFiles: listed.length ? listed.join("\n") : "none", rootDocs: roots.length ? roots.join("\n") : "none" },
    summary: `${listed.length} standards files`,
  };
}
