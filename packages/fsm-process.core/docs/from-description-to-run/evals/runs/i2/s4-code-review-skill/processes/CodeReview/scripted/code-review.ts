// Scripted stand-ins of CodeReview's agent states. Each decides only from its inputs:
//   Verify: a fixed point containing "does-not-exist" does not resolve; "HEAD" gives an empty diff
//           (HEAD...HEAD); "main" has commits with an issue reference, anything else has none.
//           A repo path containing "not-a-repo" is no git repository: the agent fails.
//   SearchSpec: an issue reference in the commits, else specPath, else nothing found.
//   FindStandards: a fixed list.
type Call = { prompt: string };
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};

export async function Verify(call: Call) {
  const repo = input(call.prompt, "repo") ?? "";
  const ref = String(input(call.prompt, "fixedPoint") ?? "");
  if (String(repo).includes("not-a-repo")) throw new Error(`${repo} is not a git repository`);
  if (ref.includes("does-not-exist")) return { outputs: { pinStatus: "badRef" }, summary: `${ref} does not resolve` };
  if (ref === "HEAD") return { outputs: { pinStatus: "emptyDiff" }, summary: "empty diff" };
  const commitList =
    ref === "main"
      ? "a1b2c3d Add retry to the upload client (Closes #42)\ne4f5a6b Log upload failures"
      : "0f1e2d3 Tidy the upload client\n4c5b6a7 Rename helpers";
  return {
    outputs: { pinStatus: "ok", diffCommand: `git -C ${repo} diff ${ref}...HEAD`, commitList },
    summary: `pinned ${ref}`,
  };
}

export async function SearchSpec(call: Call) {
  const commits = String(input(call.prompt, "commitList") ?? "");
  const specPath = String(input(call.prompt, "specPath") ?? "");
  const issue = /#\d+/.exec(commits)?.[0];
  if (issue) return { outputs: { specSearch: "found", specSource: issue }, summary: `issue ${issue}` };
  if (specPath) return { outputs: { specSearch: "found", specSource: specPath }, summary: specPath };
  return { outputs: { specSearch: "notFound" }, summary: "no spec found" };
}

export async function FindStandards(_call: Call) {
  return { outputs: { standardsSources: "CONTRIBUTING.md\ndocs/style.md" }, summary: "2 standards files" };
}
