// Stand-ins for CodeReview's agent states. They read the same JSON fixtures/setup.sh builds the fake
// repositories and tracker from, and pick the repository by the case folder `repo` names.
import fake from "./repo.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
type Repo = { branch: string; commits: { message: string; files: Record<string, string> }[] };
const data = fake as unknown as {
  base: Record<string, string>;
  repos: Record<string, Repo>;
  tracker: { issues: Record<string, string> };
};
const enc = (s: string) => [new TextEncoder().encode(s)];

function repoOf(call: Call): Repo {
  const name = String(call.inputs.repo ?? "").split("/").filter(Boolean).pop() ?? "";
  const repo = data.repos[name];
  if (!repo) throw new Error(`${call.inputs.repo} is not a git repository`);
  return repo;
}
const filesOf = (r: Repo) => Object.assign({}, data.base, ...r.commits.map((c) => c.files)) as Record<string, string>;

export async function Pin(call: Call) {
  const repo = repoOf(call);
  const fp = String(call.inputs.fixedPoint ?? "").trim();
  if (!["main", "HEAD", repo.branch].includes(fp)) return { outputs: { pinStatus: "badRef" }, summary: `${fp} does not resolve` };
  const commits = fp === "main" ? repo.commits.map((c, i) => `${String(i + 1).padStart(7, "0")} ${c.message}`) : [];
  if (!commits.length) return { outputs: { pinStatus: "emptyDiff" }, summary: "empty diff" };
  return { outputs: { pinStatus: "ok", commits: commits.join("\n") }, summary: `${commits.length} commits` };
}

export async function FindSpec(call: Call) {
  const repo = repoOf(call);
  const files = filesOf(repo);
  const refs = [...String(call.inputs.commits ?? "").matchAll(/#(\d+)/g)].map((m) => m[1]);
  const issue = refs.find((n) => data.tracker.issues[n]);
  if (issue) {
    await call.files.write("/spec.md", enc(data.tracker.issues[issue]));
    return { outputs: { specSource: "issue", searched: `Found issue #${issue} referenced in the commits` } };
  }
  const arg = call.inputs.specPath ? String(call.inputs.specPath).trim() : "";
  if (arg && files[arg]) {
    await call.files.write("/spec.md", enc(files[arg]));
    return { outputs: { specSource: "argument", searched: `Read the spec at ${arg}, the path given` } };
  }
  const feature = repo.branch.split("/").pop() ?? "";
  const match = Object.keys(files).find(
    (p) => /^(docs|specs|\.scratch)\//.test(p) && p.split("/").pop()?.replace(/\.md$/, "") === feature,
  );
  if (match) {
    await call.files.write("/spec.md", enc(files[match]));
    return { outputs: { specSource: "file", searched: `Found ${match}, matching the branch ${repo.branch}` } };
  }
  const missing = arg ? `${arg} does not exist; ` : "";
  return {
    outputs: {
      specSource: "none",
      searched: `${missing}no issue reference in the commits, no spec under docs/, specs/ or .scratch/ matching ${repo.branch}`,
    },
  };
}

export async function FindStandards(call: Call) {
  const files = filesOf(repoOf(call));
  const list = Object.keys(files).filter((p) => /^(CONTRIBUTING|CODING_STANDARDS)\.md$|^docs\/style\.md$/.test(p));
  return { outputs: { standards: list.length ? list.join("\n") : "none" } };
}
