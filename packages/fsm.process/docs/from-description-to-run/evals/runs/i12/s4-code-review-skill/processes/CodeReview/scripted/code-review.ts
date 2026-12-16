// Stand-ins of CodeReview's agent states. They read the fake repositories' JSON source (the
// same file fixtures/setup.sh builds the repositories from), keyed by the repository's last
// path segment, as the real agent reads the repository itself.
import repos from "./repos.json";

type Call = { prompt: string; inputs: Record<string, any>; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
type Case = { branch: string; extraMain?: Record<string, string>; commits: { message: string; files: Record<string, string> }[] };
const cases = repos.cases as Record<string, Case>;
const enc = (s: string) => [new TextEncoder().encode(s)];
const caseOf = (call: Call) => {
  const name = String(call.inputs.repo ?? "").split("/").filter(Boolean).pop() ?? "";
  const c = cases[name];
  if (!c) throw new Error(`${call.inputs.repo} is not a git repository`);
  return c;
};
const filesOf = (c: Case) => Object.assign({}, repos.base, c.extraMain ?? {}, ...c.commits.map((k) => k.files)) as Record<string, string>;
const again = (call: Call) => /## How the previous visit ended/.test(call.prompt);
const MODES: Record<string, string> = { rough: "omitOnce", lost: "omitAlways" };

export async function Pin(call: Call) {
  const c = caseOf(call);
  const fp = String(call.inputs.fixedPoint);
  const diffCommand = `git diff ${fp}...HEAD`;
  if (![`main`, c.branch, "HEAD"].includes(fp))
    return { outputs: { baseSha: "", diffCommand, commits: "", changedFiles: 0 }, summary: `${fp} does not resolve` };
  if (fp !== "main") return { outputs: { baseSha: "b".repeat(40), diffCommand, commits: "", changedFiles: 0 }, summary: "empty diff" };
  const commits = [...c.commits].reverse().map((k, i) => `${String(i + 1).repeat(7)} ${k.message.split("\n")[0]}`).join("\n");
  const changed = new Set(c.commits.flatMap((k) => Object.keys(k.files))).size;
  return { outputs: { baseSha: "a".repeat(40), diffCommand, commits, changedFiles: changed }, summary: `${changed} files changed` };
}

export async function FindSpec(call: Call) {
  const c = caseOf(call);
  const files = filesOf(c);
  const { specPath, trackerDoc, userSpecPath } = call.inputs;
  const found = async (text: string, specSource: string) => {
    await call.files.write("/spec.md", enc(text));
    return { outputs: { specSource }, summary: specSource };
  };
  const refs = c.commits.flatMap((k) => [...k.message.matchAll(/#(\d+)/g)].map((m) => m[1]));
  const tracker = repos.tracker as Record<string, string>;
  if (trackerDoc && refs.length && tracker[refs[0]]) return found(tracker[refs[0]], `issue #${refs[0]}`);
  if (specPath && files[specPath]) return found(files[specPath], `argument ${specPath}`);
  const slug = c.branch.split("/").pop() ?? "";
  const file = Object.keys(files).find((p) => /^(docs|specs|\.scratch)\//.test(p) && p.includes(slug));
  if (file) return found(files[file], `file ${file}`);
  if (userSpecPath && files[userSpecPath]) return found(files[userSpecPath], `user ${userSpecPath}`);
  return { outputs: { specSource: "none" }, summary: "no spec found" };
}

export async function FindStandards(call: Call) {
  const name = String(call.inputs.repo).split("/").filter(Boolean).pop() ?? "";
  const c = caseOf(call);
  const paths = Object.keys(filesOf(c));
  const requiredPresent = paths.filter((p) => /(^|\/)(CONTRIBUTING|CODING_STANDARDS)\.md$/.test(p));
  const nested = (p: string) => p.includes("/");
  const omit = MODES[name] === "omitAlways" || (MODES[name] === "omitOnce" && !again(call));
  const standardsSources = paths
    .filter((p) => requiredPresent.includes(p) || p === "docs/style.md")
    .filter((p) => !(omit && nested(p) && requiredPresent.includes(p)));
  return { outputs: { standardsSources, requiredPresent }, summary: `${standardsSources.length} standards documents` };
}
