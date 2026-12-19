// The link of an alternative's run folder to the run repository it is a branch of, read and
// written only here. It is git's linked-worktree layout, so native git follows it:
//   <repo>/.git/worktrees/<name>/HEAD       `ref: refs/heads/<branch>`
//   <repo>/.git/worktrees/<name>/commondir  `../..` (the repository's .git)
//   <repo>/.git/worktrees/<name>/gitdir     the worktree's `.git` file, relative
//   <repo>/.git/worktrees/<name>/locked     present: git's maintenance never prunes the link
//   <dir>/.git                              a file: `gitdir: <the worktree folder, relative>`
import { type RunFiles, utf8Text } from "../../history/index.ts";

const encoder = new TextEncoder();

const trimSlashes = (path: string) => path.replace(/^\/+|\/+$/g, "");

/** `path` (relative or absolute) resolved from the folder `from`, `.` and `..` folded. */
function resolvePath(from: string, path: string): string {
  const parts = path.startsWith("/") ? [] : trimSlashes(from).split("/").filter(Boolean);
  for (const part of path.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return `/${parts.join("/")}`;
}

/** `to` relative to the folder `from` (both absolute FilesApi paths). */
function relativePath(from: string, to: string): string {
  const a = trimSlashes(from).split("/").filter(Boolean);
  const b = trimSlashes(to).split("/").filter(Boolean);
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return [...a.slice(i).map(() => ".."), ...b.slice(i)].join("/") || ".";
}

async function readText(files: RunFiles, path: string): Promise<string | undefined> {
  if (!(await files.exists(path))) return undefined;
  return utf8Text(files.read(path));
}

/** The `.git` file's content naming the worktree folder. */
const formatGitFile = (admin: string) => `gitdir: ${admin}\n`;
const parseGitFile = (text: string) => /^gitdir: (.+)$/m.exec(text)?.[1].trim();
const formatHead = (branch: string) => `ref: refs/heads/${branch}\n`;
const parseHead = (text: string) => /^ref: refs\/heads\/(.+)$/.exec(text.trim())?.[1];
const LOCK_REASON = "an alternative run of the engine: its history lives here\n";

/** Where a linked run folder's repository is: the run folder holding its `.git`, and its branch. */
export type WorktreeLink = { repoDir: string; branch: string };

/** The link of the run folder `dir`; undefined when it has a `.git` folder of its own, or none. */
export async function readWorktreeLink(
  files: RunFiles,
  dir: string,
): Promise<WorktreeLink | undefined> {
  const base = `/${trimSlashes(dir)}`;
  const dotGit = `${base}/.git`;
  if (!(await files.exists(dotGit)) || (await files.exists(`${dotGit}/HEAD`))) return undefined;
  const target = parseGitFile((await readText(files, dotGit)) ?? "");
  if (!target) throw new Error(`${dotGit} is neither a git folder nor a gitdir file`);
  const admin = resolvePath(base, target);
  const common = resolvePath(admin, ((await readText(files, `${admin}/commondir`)) ?? ".").trim());
  const head = (await readText(files, `${admin}/HEAD`)) ?? "";
  const branch = parseHead(head);
  if (!branch) throw new Error(`the worktree HEAD of ${base} names no branch: ${head.trim()}`);
  if (!common.endsWith("/.git")) throw new Error(`the common git folder ${common} is not a .git`);
  return { repoDir: common.slice(0, -"/.git".length) || "/", branch };
}

/**
 * Links the run folder `dir` to the repository of the run folder `repo` on `branch`, as the
 * worktree `name`, every path relative, and locked.
 */
export async function writeWorktreeLink(
  files: RunFiles,
  dir: string,
  options: { repo: string; branch: string; name: string },
) {
  const base = `/${trimSlashes(dir)}`;
  const repoBase = `/${trimSlashes(options.repo)}`;
  if (await files.exists(`${base}/.git`)) throw new Error(`${base} already has a .git`);
  const admin = `${repoBase}/.git/worktrees/${options.name}`;
  if (await files.exists(admin)) throw new Error(`worktree ${options.name} exists in ${repoBase}`);
  const put = (path: string, text: string) => files.write(path, [encoder.encode(text)]);
  await put(`${admin}/HEAD`, formatHead(options.branch));
  await put(`${admin}/commondir`, "../..\n");
  await put(`${admin}/gitdir`, `${relativePath(admin, `${base}/.git`)}\n`);
  await put(`${admin}/locked`, LOCK_REASON);
  await put(`${base}/.git`, formatGitFile(relativePath(base, admin)));
}

/**
 * Removes the link of the run folder `dir` (its `.git` file and its worktree folder in the
 * repository it names) and gives where it pointed; undefined when `dir` is not linked. The branch
 * stays: its owner removes it.
 */
export async function removeWorktreeLink(
  files: RunFiles,
  dir: string,
): Promise<WorktreeLink | undefined> {
  const link = await readWorktreeLink(files, dir);
  if (!link) return undefined;
  const base = `/${trimSlashes(dir)}`;
  const target = parseGitFile((await readText(files, `${base}/.git`)) ?? "") as string;
  const admin = resolvePath(base, target);
  // Only a worktree folder of the repository's own `.git/worktrees/`: never anything else.
  if (!admin.startsWith(`${link.repoDir === "/" ? "" : link.repoDir}/.git/worktrees/`)) {
    throw new Error(`the worktree folder ${admin} of ${base} is not in its repository`);
  }
  await files.remove(admin);
  await files.remove(`${base}/.git`);
  return link;
}
