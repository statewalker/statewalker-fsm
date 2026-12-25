// Stand-ins of CodeReview's agent states. They read what the real agent reads: the repository named by
// `repo` (its case is the last path segment, the fake's copy in fake.json), the fixed point, the tracker doc.
import fake from "./fake.json";

type Call = { prompt: string; inputs: Record<string, any>; files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
const enc = (s: string) => [new TextEncoder().encode(s)];
const caseOf = (repo: unknown) => String(repo ?? "").replace(/\/+$/, "").split("/").pop() ?? "";
const flavorOf = (c: string) => ((fake.aliases as Record<string, string>)[c] ?? c) as "issue" | "file" | "none";
const reasonOf = (prompt: string) => /## How the previous visit ended\n\n(.*)/.exec(prompt)?.[1];

export async function Pin(call: Call) {
  const c = caseOf(call.inputs.repo);
  if (c === "missing" || !(c in fake.repos) && !(c in fake.aliases)) throw new Error(`${call.inputs.repo} is not a git repository`);
  const fp = String(call.inputs.fixedPoint ?? "").trim();
  if (fp === "HEAD") return { outputs: { pinStatus: "emptyDiff" }, summary: "The diff is empty." };
  if (fp !== "main") return { outputs: { pinStatus: "badRef" }, summary: `${fp} does not resolve.` };
  const rec = (fake.recorded as Record<string, { mainSha: string; commitList: string }>)[flavorOf(c)];
  // pin-loop: this agent keeps returning the short SHA (the loop's bound)
  const baseSha = c === "pin-loop" ? rec.mainSha.slice(0, 7) : rec.mainSha;
  return { outputs: { pinStatus: "ok", baseSha, diffCommand: `git diff ${fp}...HEAD`, commitList: rec.commitList }, summary: "Pinned." };
}

export async function FindSpec(call: Call) {
  const c = caseOf(call.inputs.repo);
  if (!(c in fake.repos) && !(c in fake.aliases)) throw new Error(`${call.inputs.repo} is not a git repository`);
  // spec-loop: this agent keeps answering a kind outside the list
  if (c === "spec-loop") return { outputs: { specKind: "issue-or-file", specRef: "#12" }, summary: "Unsure." };
  const flavor = flavorOf(c);
  const found = async (kind: string, ref: string, text: string) => {
    await call.files.write("/spec.md", enc(text));
    return { outputs: { specKind: kind, specRef: ref }, summary: `Spec from ${kind} ${ref}.` };
  };
  if (flavor === "issue" && call.inputs.tracker) return found("issue", "#12", fake.issues["12"]);
  const specPath = String(call.inputs.specPath ?? "");
  if (/tidy-spec\.md$/.test(specPath)) return found("path", specPath, fake.specPathDoc);
  if (flavor === "file") return found("file", "specs/rate-limit.md", fake.repos.file.files["specs/rate-limit.md"]);
  const hint = String(call.inputs.specHint ?? "");
  if (/tidy-spec\.md$/.test(hint)) return found("path", hint, fake.specPathDoc);
  return { outputs: { specKind: "none" }, summary: "No spec found." };
}

export async function FindStandards(call: Call) {
  const c = caseOf(call.inputs.repo);
  if (!(c in fake.repos) && !(c in fake.aliases)) throw new Error(`${call.inputs.repo} is not a git repository`);
  const sentBack = reasonOf(call.prompt) !== undefined;
  // smelly: misses CONTRIBUTING.md once; std-loop: every time
  const miss = c === "std-loop" || (c === "smelly" && !sentBack);
  const files = miss ? ["docs/CODING_STANDARDS.md"] : ["CONTRIBUTING.md", "docs/CODING_STANDARDS.md"];
  return {
    outputs: { standardsFiles: files.join("\n"), requiredPresent: { "CODING_STANDARDS.md": "docs/CODING_STANDARDS.md", "CONTRIBUTING.md": "CONTRIBUTING.md" } },
    summary: `${files.length} standards files.`,
  };
}
