// Stand-ins for CodeReview's agent states. They read the same inputs the real agent gets and
// answer from repos.json, the JSON the fixtures' git repositories and tracker are built from.
import data from "./repos.json";
type Call = { prompt: string; files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
type Repo = { branch: string; base: Record<string, string>; commits: { message: string; files: Record<string, string> }[] };
const fake = data as { repos: Record<string, Repo>; tracker: Record<string, string> };
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};
const enc = (s: string) => [new TextEncoder().encode(s)];
// The repository the real agent would open with git: the fake of the same name, or none.
const repoOf = (prompt: string) => {
  const path = String(input(prompt, "repo") ?? "");
  const repo = fake.repos[path.split("/").filter(Boolean).pop() ?? ""];
  if (!repo) throw new Error(`${path} is not a git repository`);
  return repo;
};
const changed = (repo: Repo) => Object.assign({}, ...repo.commits.map((c) => c.files)) as Record<string, string>;
const tree = (repo: Repo) => ({ ...repo.base, ...changed(repo) });

const sha = (i: number) => (0x1a2b3c0 + i).toString(16);

export async function Resolve(call: Call) {
  const repo = repoOf(call.prompt);
  const fixedPoint = String(input(call.prompt, "fixedPoint") ?? "");
  const refs = ["main", repo.branch, "HEAD"];
  if (!refs.includes(fixedPoint)) return { outputs: { pin: { status: "badRef", fixedPoint } }, summary: "bad ref" };
  if (fixedPoint !== "main") return { outputs: { pin: { status: "emptyDiff", fixedPoint } }, summary: "empty diff" };
  const commits = repo.commits.map((c, i) => `${sha(i + 1)} ${c.message}`).reverse().join("\n");
  const pin = { status: "ok", fixedPoint, sha: sha(0).padEnd(40, "0"), diffCommand: `git diff ${fixedPoint}...HEAD`, commits };
  return { outputs: { pin }, summary: "pinned" };
}

export async function SearchSpec(call: Call) {
  const repo = repoOf(call.prompt);
  const pin = input(call.prompt, "pin") as { commits: string };
  const tracker = input(call.prompt, "tracker") as string | undefined;
  const specPath = input(call.prompt, "specPath") as string | undefined;
  const files = tree(repo);
  let source: string | undefined;
  let text: string | undefined;
  for (const m of pin.commits.matchAll(/#(\d+)/g)) {
    if (tracker && fake.tracker[m[1]] !== undefined) { source = `issue #${m[1]}`; text = fake.tracker[m[1]]; break; }
  }
  if (!text && specPath && files[specPath] !== undefined) { source = specPath; text = files[specPath]; }
  if (!text) {
    const slug = repo.branch.split("/").pop() ?? "";
    const hit = Object.keys(files).find((p) => /^(docs|specs|\.scratch)\//.test(p) && p.includes(slug));
    if (hit) { source = hit; text = files[hit]; }
  }
  if (!text || !source) return { outputs: { specSearch: { found: false, source: "none" } }, summary: "no spec" };
  await call.files.write("/spec.md", enc(text));
  return { outputs: { specSearch: { found: true, source }, spec: { source } }, summary: `spec from ${source}` };
}

export async function LoadSpec(call: Call) {
  const repo = repoOf(call.prompt);
  const request = input(call.prompt, "specRequest") as { path: string; round: number };
  const text = tree(repo)[request.path];
  if (!text) {
    const specLoad = { round: request.round, status: "unreadable", reason: `${request.path || "(no path)"} does not exist in the repository.` };
    return { outputs: { specLoad }, summary: "unreadable" };
  }
  await call.files.write("/spec.md", enc(text));
  return { outputs: { specLoad: { round: request.round, status: "ok" }, spec: { source: request.path } }, summary: "loaded" };
}

export async function FindStandards(call: Call) {
  const repo = repoOf(call.prompt);
  const standardsSources = Object.keys(tree(repo)).filter((p) =>
    /(^|\/)(CODING_STANDARDS|CONTRIBUTING|STYLE|STYLEGUIDE)\.md$/i.test(p) || /^docs\/.*(standard|style|convention)/i.test(p));
  return { outputs: { standardsSources }, summary: `${standardsSources.length} sources` };
}
