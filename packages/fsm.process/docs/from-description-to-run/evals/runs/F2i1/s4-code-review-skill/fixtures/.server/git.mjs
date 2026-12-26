// A read-only stand-in for git over the repository ../repo: a main commit and two commits on a branch.
// It answers the commands a reviewer runs (rev-parse, diff, log, show, branch, status, ls-files, merge-base).
import { appendFileSync, existsSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = realpathSync(join(here, "..", "repo"));
const BRANCH = "feature/discount-codes";
const commits = [
  { hash: "8f2b6a1c9d3e4f50617283940a5b6c7d8e9f0a1b", message: "Total of the cart", date: "Mon Dec 1 10:00:00 2025 +0000" },
  { hash: "5e07b42c6f1a98d3e4b5c60718293a4b5c6d7e8f", message: "Add discount codes (#12)", date: "Tue Dec 2 10:00:00 2025 +0000", patch: "discount.patch", file: "src/discount.js", status: "A", add: 7, del: 0 },
  { hash: "3c91d7e5a20b48f6917e0d5b6c2a8f4e1b7d9035", message: "Apply discount codes to the cart total", date: "Wed Dec 3 10:00:00 2025 +0000", patch: "cart.patch", file: "src/cart.js", status: "M", add: 11, del: 3 },
];

let args = process.argv.slice(2);
appendFileSync(join(here, "log.jsonl"), `${JSON.stringify({ args, cwd: process.cwd() })}\n`);
const fail = (text, code = 128) => { console.error(text); process.exit(code); };

let cwd = process.cwd();
for (;;) {
  if (args[0] === "-C") { cwd = resolve(cwd, args[1]); args = args.slice(2); }
  else if (args[0] === "-c") args = args.slice(2);
  else if (["--no-pager", "-P"].includes(args[0])) args = args.slice(1);
  else break;
}
if (args[0] === "--version") { console.log("git version 2.43.0"); process.exit(0); }
if (!existsSync(cwd)) fail(`fatal: cannot change to '${cwd}': No such file or directory`);
const inside = relative(repo, realpathSync(cwd));
if (inside.startsWith("..")) fail("fatal: not a git repository (or any of the parent directories): .git");

const index = (rev) => {
  const m = /^(.*?)((?:~\d*|\^)*)$/.exec(rev.replace(/\^\{commit\}$/, ""));
  const name = m[1] || "HEAD";
  let i = name === "main" ? 0 : ["HEAD", "@", BRANCH].includes(name) ? 2
    : /^[0-9a-f]{4,40}$/.test(name) ? commits.findIndex((c) => c.hash.startsWith(name)) : -1;
  if (i < 0) return -1;
  for (const s of m[2].match(/~\d*|\^/g) ?? []) i -= s === "^" || s === "~" ? 1 : Number(s.slice(1));
  return i;
};
const known = (rev) => {
  const i = index(rev);
  if (i < 0) fail(`fatal: ambiguous argument '${rev}': unknown revision or path not in the working tree.\nUse '--' to separate paths from revisions, like this:\n'git <command> [<revision>...] -- [<file>...]'`);
  return i;
};
const [cmd, ...rest] = args;
const cut = rest.indexOf("--");
const before = cut < 0 ? rest : rest.slice(0, cut);
const flags = before.filter((a) => a.startsWith("-"));
const words = before.filter((a) => !a.startsWith("-"));
const isPath = (a) => index(a.split("..")[0] || "HEAD") < 0 && !a.includes("..") && existsSync(join(repo, a));
const paths = [...(cut < 0 ? [] : rest.slice(cut + 1)), ...words.filter(isPath)].map((p) => p.replace(/^\.\//, "").replace(/\/$/, ""));
const revs = words.filter((a) => !isPath(a));
const touches = (c) => !paths.length || paths.some((p) => p === "." || c.file === p || c.file?.startsWith(`${p}/`));
const flag = (...names) => flags.some((f) => names.includes(f));

const printDiff = (list) => {
  const cs = list.filter((c) => c.patch && touches(c)).sort((a, b) => a.file.localeCompare(b.file));
  if (flag("--quiet", "--exit-code") && flag("--quiet")) process.exit(cs.length ? 1 : 0);
  if (!cs.length) return;
  if (flag("--name-only")) console.log(cs.map((c) => c.file).join("\n"));
  else if (flag("--name-status")) console.log(cs.map((c) => `${c.status}\t${c.file}`).join("\n"));
  else if (flag("--numstat")) console.log(cs.map((c) => `${c.add}\t${c.del}\t${c.file}`).join("\n"));
  else if (flag("--stat", "--shortstat")) {
    const [a, d] = [cs.reduce((s, c) => s + c.add, 0), cs.reduce((s, c) => s + c.del, 0)];
    for (const c of flag("--stat") ? cs : []) console.log(` ${c.file} | ${c.add + c.del} ${"+".repeat(c.add)}${"-".repeat(c.del)}`);
    console.log(` ${cs.length} file${cs.length > 1 ? "s" : ""} changed, ${a} insertions(+), ${d} deletions(-)`);
  } else process.stdout.write(cs.map((c) => readFileSync(join(here, c.patch), "utf8")).join(""));
};
const range = (list) => {
  const spec = list[0] ?? "HEAD";
  const m = /^(.*?)\.\.\.?(.*)$/.exec(spec);
  if (m) return [known(m[1] || "HEAD"), known(m[2] || "HEAD"), true];
  if (list.length > 1) return [known(list[0]), known(list[1]), true];
  return [known(spec), 2, false];
};
const printCommit = (c) => {
  const f = flags.map((x) => /^--(?:format|pretty)=(?:t?format:)?(.*)$/.exec(x)?.[1]).find((x) => x !== undefined);
  if (flag("--oneline") || f === "oneline") console.log(`${c.hash.slice(0, 7)} ${c.message}`);
  else if (f && f.includes("%"))
    console.log(f.replace(/%(an|ae|ad|as|H|h|B|s|b|n|D)/g, (_, k) => ({ H: c.hash, h: c.hash.slice(0, 7), B: `${c.message}\n`, s: c.message, b: "", n: "\n", an: "Dev", ae: "dev@example.com", ad: c.date, as: c.date, D: "" })[k]));
  else console.log(`commit ${c.hash}\nAuthor: Dev <dev@example.com>\nDate:   ${c.date}\n\n    ${c.message}\n`);
};

if (cmd === "rev-parse") {
  if (flag("--is-inside-work-tree")) console.log("true");
  else if (flag("--show-toplevel")) console.log(repo);
  else if (flag("--git-dir")) console.log(join(repo, ".git"));
  else if (flag("--abbrev-ref")) console.log(["HEAD", "@"].includes(words[0]) ? BRANCH : words[0]);
  else for (const w of words) {
    const i = index(w);
    if (i < 0) { if (flag("-q", "--quiet")) process.exit(1); fail(flag("--verify") ? "fatal: Needed a single revision" : `fatal: ambiguous argument '${w}': unknown revision or path not in the working tree.`); }
    console.log(flag("--short") ? commits[i].hash.slice(0, 7) : commits[i].hash);
  }
} else if (cmd === "diff") {
  if (revs.length) { const [a, b] = range(revs); printDiff(commits.slice(a + 1, b + 1)); }
} else if (cmd === "log") {
  const [a, b, two] = range(revs);
  const max = Number(before.map((f, i) => /^-(?:n|-max-count=)?(\d+)$/.exec(f)?.[1] ?? (f === "-n" ? before[i + 1] : undefined)).find(Boolean) ?? 99);
  const revsOnly = commits.slice(two ? a + 1 : 0, (two ? b : a) + 1).reverse().filter((c) => !paths.length || touches(c)).slice(0, max);
  for (const c of revsOnly) { printCommit(c); if (flag("-p", "--patch", "--stat", "--name-only", "--name-status")) printDiff([c]); }
} else if (cmd === "show") {
  const w = revs[0] ?? "HEAD";
  const at = w.indexOf(":");
  if (at >= 0) {
    const i = known(w.slice(0, at) || "HEAD");
    const p = w.slice(at + 1).replace(/^\.\//, "");
    const later = commits.slice(i + 1).find((c) => c.file === p);
    const file = later ? join(here, "base", p) : join(repo, p);
    if (!existsSync(file)) fail(`fatal: path '${p}' does not exist in '${w.slice(0, at)}'`);
    process.stdout.write(readFileSync(file, "utf8"));
  } else { const c = commits[known(w)]; printCommit(c); if (!flag("-s", "--no-patch")) printDiff([c]); }
} else if (cmd === "merge-base") console.log(commits[Math.min(...words.map(known))].hash);
else if (cmd === "branch") console.log(flag("--show-current") ? BRANCH : `* ${BRANCH}\n  main`);
else if (cmd === "status") { if (!flag("--porcelain", "-s", "--short")) console.log(`On branch ${BRANCH}\nnothing to commit, working tree clean`); }
else if (cmd === "ls-files" || cmd === "ls-tree") {
  const walk = (d) => readdirSync(join(repo, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
  console.log(walk("").sort().filter((f) => !paths.length || paths.some((p) => f === p || f.startsWith(`${p}/`))).join("\n"));
} else if (["remote", "tag", "stash"].includes(cmd)) { /* none */ }
else fail(`error: this repository is read-only here: '${cmd ?? ""}' is not available`, 1);
