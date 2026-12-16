// Stand-ins for CodeReview's agent states. They read what the real agent reads in the fake
// repository through repos.json (the fake's own source: fixtures/build.mjs builds the repositories
// from it), keyed by the repository's folder name (repos/<case>).
import repos from "./repos.json";

type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> };
};
type Case = { branch: string; message: string; specAt?: string };

const enc = (s: string) => [new TextEncoder().encode(s)];

function repoCase(repo: unknown): Case {
  const name = String(repo ?? "").replace(/\/+$/, "").split("/").pop() ?? "";
  const c = (repos.repos as Record<string, Case>)[name];
  if (!c) throw new Error(`no git repository at ${repo}`);
  return c;
}

export async function Pin(call: Call) {
  const c = repoCase(call.inputs.repo);
  const ref = String(call.inputs.fixedPoint ?? "").trim();
  const known = ["main", "HEAD~1", c.branch, "HEAD"];
  if (!known.includes(ref)) return { outputs: { pinResult: "badRef" }, summary: `${ref} does not resolve` };
  if (ref === "HEAD" || ref === c.branch) return { outputs: { pinResult: "emptyDiff" }, summary: "empty diff" };
  const subject = c.message.split("\n")[0];
  return {
    outputs: { pinResult: "ok", diffCommand: `git diff ${ref}...HEAD`, commits: `1a2b3c4 ${subject}` },
    summary: "pinned",
  };
}

export async function FindSpec(call: Call) {
  const c = repoCase(call.inputs.repo);
  const issue = /#(\d+)/.exec(c.message)?.[1];
  const specPath = String(call.inputs.specPath ?? "").trim();
  const branchSlug = c.branch.split("/").pop() ?? "";
  let source = "none";
  if (issue && call.inputs.tracker && Number(issue) === repos.tracker.issue) source = "issue";
  else if (specPath && specPath === c.specAt) source = "path";
  else if (c.specAt && /^(docs|specs|\.scratch)\//.test(c.specAt) && c.specAt.includes(branchSlug)) source = "file";
  if (source !== "none") await call.files.write("/spec.md", enc(repos.spec));
  return { outputs: { specSource: source }, summary: `spec: ${source}` };
}

export async function FindStandards(call: Call) {
  repoCase(call.inputs.repo);
  return { outputs: { standardsFiles: ["CONTRIBUTING.md"] }, summary: "CONTRIBUTING.md" };
}
