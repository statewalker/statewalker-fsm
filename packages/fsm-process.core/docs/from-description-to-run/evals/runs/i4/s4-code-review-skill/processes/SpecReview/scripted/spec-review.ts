// Stand-in for CheckSpec: each spec bullet names its key values in backticks; a bullet whose
// values appear in no changed file is reported missing. A spec with no readable text fails.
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

export async function CheckSpec(call: Call) {
  const repo = repoOf(call.prompt);
  const spec = String(input(call.prompt, "specText") ?? "");
  const readable = spec.replace(/!?\[[^\]]*\]\([^)]*\)/g, "").replace(/[#\s]/g, "");
  if (!readable) throw new Error("The spec has no readable text to check the code against.");
  const code = Object.values(changed(repo)).join("\n");
  const findings: string[] = [];
  for (const line of spec.split("\n").filter((l) => l.startsWith("- "))) {
    const keys = [...line.matchAll(/\`([^\`]+)\`/g)].map((m) => m[1]);
    if (keys.length && !keys.every((k) => code.includes(k))) findings.push(`(a) Missing: > ${line.slice(2)}`);
  }
  const md = findings.length ? findings.map((f) => `- ${f}`).join("\n") + "\n" : "No findings.\n";
  await call.files.write("/spec-review.md", enc(md));
  return { outputs: { count: findings.length, worst: findings[0] ?? "none" }, summary: `${findings.length} findings` };
}
