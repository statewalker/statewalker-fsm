// Stand-in for CheckStandards: reads the documented standards and the changed files from the
// fake repository (repos.json) and reports default exports (when a standard forbids them) and
// mysterious names (the baseline).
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

export async function CheckStandards(call: Call) {
  const repo = repoOf(call.prompt);
  const sources = String(input(call.prompt, "standardsSources") ?? "").split("\n").filter(Boolean);
  const files = tree(repo);
  const hard: string[] = [];
  const judgement: string[] = [];
  const noDefault = sources.find((s) => /no default exports/i.test(files[s] ?? ""));
  for (const [path, text] of Object.entries(changed(repo))) {
    if (noDefault && /export default|import \w+ from/.test(text)) {
      hard.push(`**Hard** \`${path}\`: default export/import, against ${noDefault}: "No default exports: use named exports."`);
    }
    for (const m of text.matchAll(/function (doIt|fmt|tmp|data|handleStuff)\(/g)) {
      judgement.push(`**Judgement** \`${path}\`: possible Mysterious Name: \`function ${m[1]}(\` does not say what it does.`);
    }
  }
  const findings = [...hard, ...judgement];
  const md = findings.length ? findings.map((f) => `- ${f}`).join("\n") + "\n" : "No findings.\n";
  await call.files.write("/standards.md", enc(md));
  return { outputs: { count: findings.length, worst: findings[0] ?? "none" }, summary: `${findings.length} findings` };
}
