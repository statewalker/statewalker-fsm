// CodeReview's stand-ins, exported under the state's name: played by default, reproducible offline.
// They read the fake through world.json (the fake's own source: fixtures/setup.sh builds the repositories from it),
// keyed by the repository's last path segment, as the real agent would see the repository it was given.
import world from "./world.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
type Repo = { branch: string; main: Record<string, string>; commits: { message: string; files: Record<string, string> }[]; standards: string[] };
const W = world as unknown as { repos: Record<string, Repo>; issues: Record<string, string>; derived: Record<string, { main: string; head: string; log: string[] }> };
const enc = (s: string) => [new TextEncoder().encode(s)];
const caseOf = (repo: unknown) => String(repo ?? "").replace(/\/+$/, "").split("/").pop() ?? "";
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];
const repoOf = (call: Call) => {
  const r = W.repos[caseOf(call.inputs.repo)];
  if (!r) throw new Error(`${call.inputs.repo} is not a git repository`); // the real agent could not work either
  return r;
};
// The files on HEAD: main's, then each commit's.
const tree = (r: Repo) => Object.assign({}, r.main, ...r.commits.map((c) => c.files)) as Record<string, string>;

export async function Pin(call: Call) {
  const name = caseOf(call.inputs.repo);
  const r = repoOf(call);
  const d = W.derived[name];
  const fp = String(call.inputs.fixedPoint ?? "").trim();
  const refs: Record<string, string> = { main: d.main, [r.branch]: d.head, HEAD: d.head, [d.main]: d.main };
  if (!refs[fp]) return { outputs: { pinStatus: "badRef" }, summary: `${fp} does not resolve.` };
  if (!d.log.length || refs[fp] === d.head) return { outputs: { pinStatus: "emptyDiff" }, summary: "The diff is empty." };
  return {
    outputs: { pinStatus: "ok", base: refs[fp], commits: d.log, diffCommand: `git -C ${call.inputs.repo} diff ${fp}...HEAD`, branch: r.branch },
    summary: `${d.log.length} commit(s) since ${fp}.`,
  };
}

export async function FindSpec(call: Call) {
  const r = repoOf(call);
  const files = tree(r);
  const found = (specSource: string, specFrom: string, text: string) => ({ specSource, specFrom, text });
  const pick = () => {
    for (const c of r.commits) for (const m of c.message.matchAll(/#(\d+)/g)) if (W.issues[m[1]]) return found("issue", `#${m[1]}`, W.issues[m[1]]);
    const passed = String(call.inputs.specPath ?? "").trim();
    if (passed && files[passed]) return found("argument", passed, files[passed]);
    const feature = r.branch.split("/").pop() ?? "";
    for (const [p, t] of Object.entries(files))
      if (/^(docs|specs|\.scratch)\//.test(p) && p.split("/").pop()?.replace(/\.md$/, "") === feature) return found("file", p, t);
    const answered = String(call.inputs.userSpecPath ?? "").trim();
    if (answered && files[answered]) return found("answer", answered, files[answered]);
    return undefined;
  };
  const f = pick();
  if (!f) return { outputs: { specSource: "none" }, summary: "No spec found." };
  await call.files.write("/spec.md", enc(f.text));
  return { outputs: { specSource: f.specSource, specFrom: f.specFrom }, summary: `Spec from ${f.specFrom}.` };
}

// Judgments keyed by the repository: a file the reviewer overlooks (on the first try, or always).
const OVERLOOKS: Record<string, { file: string; always: boolean }> = {
  search: { file: "CODING_STANDARDS.md", always: false },
  legacy: { file: "CONTRIBUTING.md", always: true },
};

export async function FindStandards(call: Call) {
  const name = caseOf(call.inputs.repo);
  const r = repoOf(call);
  const files = tree(r);
  const reason = reasonOf(call.prompt);
  const miss = OVERLOOKS[name];
  const list = r.standards.filter((f) => !(miss && f === miss.file && (miss.always || !reason?.startsWith("Check:"))));
  const checked = ["CODING_STANDARDS.md", "CONTRIBUTING.md"].map((path) => ({ path, exists: path in files }));
  return { outputs: { standardsFiles: list, checked }, summary: `${list.length} standards file(s).` };
}
