// Scripted stand-ins of CodeReview's agent states. They play the agent on the fixture repository
// described in paths/README.md, deciding only from the inputs the real agent reads:
// - a `repo` path that names no repository (".../no-such-repo") cannot be read: the agent fails;
// - fixed point `no-such-ref` does not resolve; `HEAD` gives an empty diff (HEAD...HEAD);
// - the commits since `main` (= `v1.0`) reference issue #12, fetched only when `tracker` is given;
// - spec path `docs/missing.md` does not exist; `docs/empty-spec.md` holds only a heading.
type Call = { prompt: string; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const input = (prompt: string, name: string) => {
  const m = new RegExp("variable `" + name + "` = (.*?)(?: — |$)", "m").exec(prompt);
  return m ? JSON.parse(m[1]) : undefined;
};
const text = (s: string) => [new TextEncoder().encode(s)];
const requireRepo = (prompt: string) => {
  const repo = String(input(prompt, "repo") ?? "");
  if (!repo || /no-such-repo/.test(repo)) throw new Error(`${repo} is not a readable git repository`);
  return repo;
};

const COMMITS = "c31ffb8 Add local issue tracker\n91f0457 Add per-client rate limiter (Closes #12)\nd23fbaa Extract request key helper";
const SPECS: Record<string, string> = {
  "docs/rate-limit.md": "# Rate limiter\n\n- Limit each client to 100 requests per minute.\n- Answer 429 with Retry-After when over the limit.\n",
  "docs/empty-spec.md": "# Rate limiter\n",
};
const ISSUE_12 = "# #12 Rate limit the API\n\n- Limit each client to 100 requests per minute.\n- Answer 429 with Retry-After when over the limit.\n";

export async function ResolveDiff(call: Call) {
  requireRepo(call.prompt);
  const fixedPoint = String(input(call.prompt, "fixedPoint"));
  if (fixedPoint === "no-such-ref") return { outputs: { diffStatus: "badRef" }, summary: "The ref does not resolve." };
  if (fixedPoint === "HEAD") return { outputs: { diffStatus: "empty" }, summary: "The diff is empty." };
  const diffCommand = `git diff ${fixedPoint}...HEAD`;
  await call.files.write("/diff.patch", text("diff --git a/src/limiter.ts b/src/limiter.ts\n+const limit = () => 0;\n"));
  return {
    outputs: { diffStatus: "ok", diffCommand, commits: COMMITS },
    summary: diffCommand,
  };
}

export async function FindSpec(call: Call) {
  requireRepo(call.prompt);
  const commits = String(input(call.prompt, "commits") ?? "");
  const tracker = input(call.prompt, "tracker");
  const specPath = input(call.prompt, "specPath");
  if (tracker && /#12\b/.test(commits)) {
    await call.files.write("/spec.md", text(ISSUE_12));
    return { outputs: { specSource: "issue #12" }, summary: "Spec from issue #12." };
  }
  if (specPath && SPECS[specPath]) {
    await call.files.write("/spec.md", text(SPECS[specPath]));
    return { outputs: { specSource: specPath }, summary: `Spec from ${specPath}.` };
  }
  return { outputs: { specSource: "none" }, summary: "No spec found." };
}

export async function ReadSpec(call: Call) {
  requireRepo(call.prompt);
  const path = String(input(call.prompt, "specPathAsked"));
  const readRound = input(call.prompt, "specRound");
  const spec = SPECS[path];
  if (spec === undefined) return { outputs: { specRead: "unreadable", readRound }, summary: `${path} not found.` };
  await call.files.write("/spec.md", text(spec));
  return { outputs: { specRead: "ok", readRound }, summary: `Read ${path}.` };
}

export async function FindStandards(call: Call) {
  requireRepo(call.prompt);
  await call.files.write(
    "/standards.md",
    text("- CONTRIBUTING.md: commit style, tests required for every change\n- docs/CODING_STANDARDS.md: naming, no default exports, errors as values\n"),
  );
  return { outputs: { standards: "CONTRIBUTING.md\ndocs/CODING_STANDARDS.md" }, summary: "Two standards files." };
}
