// Scripted stand-ins for CodeReview's agent states. They read the same inputs the real agent gets and
// answer from repo.json, the same JSON fixtures/setup.sh builds the fake repository and tracker from.
import fake from "./repo.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];
const all = [fake.base, ...fake.commits];
const sha = (i: number) => `${String(i + 1).repeat(7)}`;
const filesAt = () => Object.assign({}, ...all.map((c) => c.files)) as Record<string, string>;

function missingRepo(repo: unknown) {
  // The one judgment keyed by a path's spelling: a repository that is not there (testing.md).
  if (typeof repo !== "string" || /missing/.test(repo)) throw new Error(`${repo} is not a git repository`);
}

export async function Pin(call: Call) {
  const { repo, fixedPoint } = call.inputs;
  missingRepo(repo);
  const refs: Record<string, number> = { main: all.length - 1, HEAD: all.length - 1 };
  all.forEach((c, i) => (refs[c.tag] = i));
  const at = refs[fixedPoint];
  if (at === undefined) return { outputs: { pinStatus: "badRef" }, summary: `${fixedPoint} does not resolve` };
  const base = `${sha(at)}${"0".repeat(33)}`;
  if (at === all.length - 1)
    return { outputs: { pinStatus: "emptyDiff", baseSha: base }, summary: "empty diff" };
  const commits = all
    .slice(at + 1)
    .reverse()
    .map((c) => `${sha(all.indexOf(c))} ${c.message}`)
    .join("\n");
  return {
    outputs: { pinStatus: "resolved", baseSha: base, diffCommand: `git diff ${fixedPoint}...HEAD`, commits },
    summary: `resolved, ${commits.split("\n").length} commits`,
  };
}

const SPEC_DIRS = /^(docs|specs|\.scratch)\//;
export async function FindSpec(call: Call) {
  const { repo, commits, specPath } = call.inputs;
  missingRepo(repo);
  const issues = fake.tracker.issues as Record<string, string>;
  for (const m of String(commits ?? "").matchAll(/#(\d+)/g)) {
    if (issues[m[1]]) {
      await call.files.write("/spec.md", enc(issues[m[1]]));
      return { outputs: { specSource: "issue", specRef: `#${m[1]}` }, summary: `issue #${m[1]}` };
    }
  }
  const files = filesAt();
  if (specPath && files[specPath]?.trim()) {
    await call.files.write("/spec.md", enc(files[specPath]));
    return { outputs: { specSource: "path", specRef: specPath }, summary: `path ${specPath}` };
  }
  const said = String(commits ?? "").toLowerCase();
  for (const [p, t] of Object.entries(files)) {
    const name = p.split("/").pop()!.replace(/\.md$/, "").replace(/-/g, " ");
    if (SPEC_DIRS.test(p) && said.includes(name)) {
      await call.files.write("/spec.md", enc(t));
      return { outputs: { specSource: "file", specRef: p }, summary: `file ${p}` };
    }
  }
  return { outputs: { specSource: "none" }, summary: "no spec found" };
}

// A judgment that goes wrong once: on the CSV export change the stand-in overlooks CONTRIBUTING.md
// in its first list (keyed by the commits it reads), and lists it once told.
export async function FindStandards(call: Call) {
  const { repo, commits } = call.inputs;
  missingRepo(repo);
  const told = /## How the previous visit ended/.test(call.prompt);
  const files = Object.keys(filesAt());
  const conventions = files.filter((p) => /(^|\/)(CODING_STANDARDS|CONTRIBUTING)\.md$/.test(p));
  let listed = files.filter((p) => /CONTRIBUTING|CODING_STANDARDS|style-guide/i.test(p));
  if (/CSV export/.test(String(commits)) && !/rate limit/.test(String(commits)) && !told) listed = listed.filter((p) => !conventions.includes(p));
  return {
    outputs: { standardsFiles: listed.join("\n"), conventionFiles: conventions.join("\n") },
    summary: listed.join(", "),
  };
}
