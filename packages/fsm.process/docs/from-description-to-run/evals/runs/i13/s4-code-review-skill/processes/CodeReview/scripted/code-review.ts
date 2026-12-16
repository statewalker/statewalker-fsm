// Stand-ins for CodeReview's agents. They read the same fake the fixtures are built from (fake.json),
// keyed by the repository folder's name (repos/<case>), the one input the real agent also reads.
import fake from "./fake.json";

type Call = { prompt: string; inputs: Record<string, any>; files: { write(p: string, c: Iterable<Uint8Array>): Promise<void> } };
type Repo = { branch: string; mainSha: string; log: string; diffFiles: string[]; main: Record<string, string>;
  commits: { message: string; files: Record<string, string> }[]; spec: Record<string, string>;
  requiredPresent: string[]; standardsFiles: string[]; missOnce?: string; missAlways?: string };

const enc = (s: string) => [new TextEncoder().encode(s)];
const repoOf = (call: Call): Repo => {
  const name = String(call.inputs.repo ?? "").replace(/\/+$/, "").split("/").pop() ?? "";
  const r = (fake.repos as Record<string, Repo>)[name];
  if (!r) throw new Error(`repository ${call.inputs.repo} cannot be read`);
  return r;
};
const docEnding = (p: unknown) => Object.keys(fake.docs).find((k) => p && String(p).endsWith(k));

export async function PinPoint(call: Call) {
  const r = repoOf(call);
  const fp = String(call.inputs.fixedPoint ?? "").trim();
  if (![" main", " " + r.mainSha, " " + r.mainSha.slice(0, 7)].includes(" " + fp)) return { outputs: { pinStatus: "badRef" }, summary: `${fp} does not resolve` };
  if (!r.log) return { outputs: { pinStatus: "emptyDiff", baseSha: r.mainSha }, summary: "empty diff" };
  return {
    outputs: { pinStatus: "ok", baseSha: r.mainSha, diffCommand: `git diff ${fp}...HEAD`, commitLog: r.log, diffFiles: r.diffFiles },
    summary: `${fp} resolves to ${r.mainSha}`,
  };
}

// The source's order: an issue via the tracker, the path passed, a file under docs/, specs/ or .scratch/, the place the user named.
export async function FindSpec(call: Call) {
  const r = repoOf(call);
  const { tracker, specPath, specHint } = call.inputs;
  const docs = fake.docs as Record<string, string>;
  const write = async (source: string, ref: string, text: string) => {
    await call.files.write("/spec.md", enc(text));
    return { outputs: { specSource: source, specRef: ref }, summary: `spec from ${source}: ${ref}` };
  };
  if (r.spec.source === "issue" && tracker) return write("issue", r.spec.ref, docs[r.spec.doc]);
  const passed = docEnding(specPath);
  if (passed) return write("path", String(specPath), docs[passed]);
  if (r.spec.inRepo) {
    const text = r.commits.map((c) => c.files[r.spec.inRepo]).find(Boolean) ?? "";
    return write("file", r.spec.inRepo, text);
  }
  const hinted = docEnding(specHint);
  if (hinted) return write("asked", String(specHint), docs[hinted]);
  return { outputs: { specSource: "none" }, summary: "no spec found" };
}

export async function FindStandards(call: Call) {
  const r = repoOf(call);
  const revisit = /## How the previous visit ended/.test(call.prompt);
  const skip = r.missAlways ?? (revisit ? undefined : r.missOnce);
  const files = [...new Set([...r.standardsFiles, ...r.requiredPresent])].filter((f) => f !== skip);
  return { outputs: { standardsFiles: files, requiredPresent: r.requiredPresent }, summary: files.join(", ") || "none" };
}
