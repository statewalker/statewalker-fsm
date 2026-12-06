// The workspace as a git repository: one commit per step, each a self-contained dump of the run
// (the data, .process/state.json, the stage records, the journal and log), with trailers that
// say which step, state, event and definition it is.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ProcessDump } from "../contract/context.ts";

export const STATE_FILE = ".process/state.json";
export const CHART_FILE = ".process/chart.json";
export const DEFINITION_DIR = ".process/definition";

const IGNORED = [".process/prompt.tmp.md", "node_modules/"];

export type StepCommit = {
  commit: string;
  step: number;
  kind: string;
  state?: string;
  event?: string;
  definition?: string;
  subject: string;
};

export class GitStore {
  readonly root: string;
  private readonly author: { name: string; email: string };

  constructor(root: string, author = { name: "process-fsm", email: "process-fsm@localhost" }) {
    this.root = root;
    this.author = author;
  }

  git(...args: string[]): string {
    return execFileSync("git", args, {
      cwd: this.root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      env: {
        ...process.env,
        GIT_AUTHOR_NAME: this.author.name,
        GIT_AUTHOR_EMAIL: this.author.email,
        GIT_COMMITTER_NAME: this.author.name,
        GIT_COMMITTER_EMAIL: this.author.email,
      },
    }).trimEnd();
  }

  isRepo(): boolean {
    return existsSync(join(this.root, ".git"));
  }

  /** Make the workspace a repository (branch main) with the engine's ignore rules. */
  init(): void {
    if (!this.isRepo()) this.git("init", "-q", "-b", "main");
    const file = join(this.root, ".gitignore");
    const current = existsSync(file) ? readFileSync(file, "utf8") : "";
    const missing = IGNORED.filter((l) => !current.split("\n").includes(l));
    if (missing.length)
      writeFileSync(
        file,
        `${current}${current && !current.endsWith("\n") ? "\n" : ""}${missing.join("\n")}\n`,
      );
  }

  hasCommits(): boolean {
    try {
      this.git("rev-parse", "--verify", "-q", "HEAD");
      return true;
    } catch {
      return false;
    }
  }

  isDirty(): boolean {
    return this.git("status", "--porcelain") !== "";
  }

  head(): string {
    return this.git("rev-parse", "HEAD");
  }

  branch(): string {
    return this.git("branch", "--show-current");
  }

  /** Commit everything in the workspace; an empty commit only when `allowEmpty`. Returns the hash. */
  commit(
    subject: string,
    body: string,
    trailers: Record<string, string | number | undefined>,
    allowEmpty = false,
  ): string | undefined {
    this.git("add", "-A");
    if (!allowEmpty && !this.isDirty() && this.hasCommits()) return undefined;
    const lines = Object.entries(trailers)
      .filter(([, v]) => v !== undefined && v !== "")
      .map(([k, v]) => `${k}: ${v}`);
    const message = [subject, body, lines.join("\n")].filter(Boolean).join("\n\n");
    this.git(
      "commit",
      "-q",
      "--no-verify",
      ...(allowEmpty ? ["--allow-empty"] : []),
      "-m",
      message,
    );
    return this.head();
  }

  /** The steps committed on the current branch (or a ref), oldest first. */
  steps(ref = "HEAD"): StepCommit[] {
    if (!this.hasCommits()) return [];
    const sep = "\u001f";
    const out = this.git(
      "log",
      "--reverse",
      `--format=%H${sep}%s${sep}%(trailers:key=Step,valueonly,separator=)${sep}%(trailers:key=Kind,valueonly,separator=)${sep}%(trailers:key=State,valueonly,separator=)${sep}%(trailers:key=Event,valueonly,separator=)${sep}%(trailers:key=Process-Definition,valueonly,separator=)`,
      ref,
    );
    return out
      .split("\n")
      .filter(Boolean)
      .map((line) => {
        const [commit, subject, step, kind, state, event, definition] = line.split(sep);
        return {
          commit,
          subject,
          step: Number(step || 0),
          kind: kind || "other",
          state: state || undefined,
          event: event || undefined,
          definition: definition || undefined,
        };
      })
      .filter((c) => c.kind !== "other");
  }

  /** The commit that ended step `n` on the current branch (step 0: the start). */
  stepCommit(n: number, ref = "HEAD"): StepCommit {
    const all = this.steps(ref).filter(
      (c) => c.step === n && (c.kind === "step" || (n === 0 && c.kind === "start")),
    );
    const found = all.at(-1);
    if (!found) throw new Error(`No commit for step ${n} on ${ref}`);
    return found;
  }

  /** Check out a commit on a new branch: the start of an alternative scenario. */
  branchAt(commit: string, branch: string): void {
    if (this.isDirty())
      throw new Error(
        "The workspace has uncommitted changes: commit or discard them before restoring a step",
      );
    this.git("checkout", "-q", "-b", branch, commit);
  }

  readDump(): ProcessDump | undefined {
    const file = join(this.root, STATE_FILE);
    return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as ProcessDump) : undefined;
  }

  branches(): string[] {
    return this.git("branch", "--format=%(refname:short)").split("\n").filter(Boolean);
  }
}
