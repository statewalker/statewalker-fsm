// Scripted stand-ins for CodeReview's agent states. The fixed point picks the scenario:
// "nope…" does not resolve, "HEAD" gives an empty diff, "main" has commits with an issue reference.
type Call = {
  prompt: string;
  files: {
    read(p: string): AsyncIterable<Uint8Array>;
    write(p: string, c: Iterable<Uint8Array>): Promise<void>;
    exists(p: string): Promise<boolean>;
  };
};
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};
const enc = (s: string) => [new TextEncoder().encode(s)];

export async function CaptureDiff(call: Call) {
  const point = String(input(call.prompt, "fixedPoint") ?? "");
  if (point.startsWith("nope")) return { outputs: { resolved: false, diffCommand: "", commits: "", diffEmpty: false }, summary: `${point} does not resolve` };
  const diffCommand = `git diff ${point}...HEAD`;
  if (point === "HEAD") return { outputs: { resolved: true, diffCommand, commits: "", diffEmpty: true }, summary: "empty diff" };
  const commits = point === "main"
    ? "a1b2c3d Add retry to fetchUser (Closes #42)\ne4f5a6b Tidy fetchUser tests"
    : "0f1e2d3 Add retry to fetchUser\n4c5b6a7 Tidy fetchUser tests";
  return { outputs: { resolved: true, diffCommand, commits, diffEmpty: false }, summary: "diff captured" };
}

export async function FindSpec(call: Call) {
  const commits = String(input(call.prompt, "commits") ?? "");
  const request = input(call.prompt, "request") ?? {};
  const answer = input(call.prompt, "specAnswer");
  const issue = /#(\d+)/.exec(commits);
  if (issue && request.trackerDoc) {
    return { outputs: { specSource: `issue #${issue[1]}`, spec: "fetchUser must retry 3 times on 5xx, with backoff." }, summary: "spec from issue" };
  }
  const path = answer || request.specPath;
  if (path && !String(path).includes("missing")) {
    return { outputs: { specSource: `path ${path}`, spec: "fetchUser must retry 3 times on 5xx, with backoff." }, summary: `spec at ${path}` };
  }
  return { outputs: { specSource: "none", spec: "" }, summary: "no spec found" };
}

export async function FindStandards(_call: Call) {
  return { outputs: { standardsFiles: ["CONTRIBUTING.md", "docs/CODING_STANDARDS.md"] }, summary: "2 standards sources" };
}

export async function Summarize(call: Call) {
  let report = "";
  const dec = new TextDecoder();
  for await (const chunk of call.files.read("/report.md")) report += dec.decode(chunk, { stream: true });
  const spec = /No spec available/.test(report) ? "Spec: skipped (no spec available)" : "Spec: 1 finding, worst: no backoff between retries";
  const summary = `Standards: 2 findings, worst: possible Duplicated Code in retry loop. ${spec}.`;
  await call.files.write("/report.md", enc(`${report.trimEnd()}\n\n${summary}\n`));
  return { outputs: { summary }, summary: "summarized" };
}
