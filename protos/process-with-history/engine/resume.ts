// Restoring a run at a step and running it on, possibly as an alternative scenario.
//
//   1. Check out the commit that ended the step (`after`, or `redo` = the step before) on a new
//      branch: the original history stays as it was.
//   2. Commit what changed in the workspace since (edited inputs: the alternative's data) as an
//      "edit" commit, so the scenario's history says what differs.
//   3. Read .process/state.json. If the definition changed, migrate the dump (migrations, the
//      automatic remap, or an agent that writes a migration) and commit the migration.
//   4. Run from the dump, committing each step as a normal run does.

import type { ProcessDump } from "../contract/context.ts";
import type { AgentCli } from "./agents/cli.ts";
import { CHART_FILE, GitStore, STATE_FILE } from "./git.ts";
import { type RunOptions, runProcess } from "./index.ts";
import { definitionTrailers, type GitDumpOptions } from "./layers/git-dump.ts";
import { loadProcess } from "./loader.ts";
import { type MigrationResult, migrateDump, writeMigrationWithAgent } from "./migrate.ts";
import type { RunResult } from "./runtime.ts";
import type { ProcessDefinition, ProcessStateConfig } from "./types.ts";
import { Workspace } from "./workspace.ts";

export type ResumeOptions = Omit<RunOptions, "resume" | "git"> & {
  /** Continue after step n (check out its commit on a new branch). */
  after?: number;
  /** Run step n again (check out step n-1). */
  redo?: number;
  /** The new branch's name (default alt/step-<n>-<time>). */
  branch?: string;
  /** How to carry the dump over a changed definition: automatic only (default), never, or with an agent. */
  migrate?: "auto" | "none" | { agent: AgentCli };
  git?: GitDumpOptions;
};

export type ResumeResult = RunResult & {
  branch: string;
  migration?: MigrationResult & { file?: string };
};

export async function resumeProcess(options: ResumeOptions): Promise<ResumeResult> {
  const store = new GitStore(options.workspace, options.git?.author);
  if (!store.isRepo() || !store.hasCommits())
    throw new Error(`${options.workspace} holds no dumped run (no git history)`);

  const target = options.redo !== undefined ? options.redo - 1 : options.after;
  if (target !== undefined) {
    if (target < 0)
      throw new Error(
        "There is no step before step 1: to run the process from the start, use --redo 1 on the start commit",
      );
    const at = store.stepCommit(target);
    store.branchAt(at.commit, options.branch ?? `alt/step-${target}-${Date.now().toString(36)}`);
  }
  const branch = store.branch();

  const def: ProcessDefinition =
    typeof options.process === "string" ? await loadProcess(options.process) : options.process;
  const dumped = store.readDump();
  if (!dumped) throw new Error(`${STATE_FILE} is missing: not a dumped run`);

  if (store.isDirty()) {
    const changed = store.git("status", "--porcelain");
    store.commit(`${def.name} inputs edited after step ${dumped.step}`, changed, {
      Kind: "edit",
      Step: dumped.step,
      ...definitionTrailers(dumped.definition),
    });
  }

  const ws = new Workspace(options.workspace);
  let dump: ProcessDump = dumped;
  let migration: ResumeResult["migration"];
  const mode = options.migrate ?? "auto";
  migration = await migrateDump(dumped, def, ws, { auto: mode !== "none" });
  if (migration.problems.length && typeof mode === "object") {
    const oldChart = ws.readJson<ProcessStateConfig>(CHART_FILE);
    migration = await writeMigrationWithAgent({
      cli: mode.agent,
      def,
      dump: dumped,
      files: ws,
      oldChart,
      problems: migration.problems,
    });
  }
  if (migration.problems.length)
    throw new Error(
      `Cannot resume ${def.name} with this definition:\n${migration.problems.map((p) => `  - ${p}`).join("\n")}\n` +
        "Add a migration (processes/<name>/migrations/), or resume with an agent writing one (--migrate agent).",
    );
  if (migration.changed) {
    dump = migration.dump;
    ws.writeJson(STATE_FILE, dump);
    store.commit(
      `${def.name} migrated to definition ${dump.definition.hash.slice(0, 12)}`,
      migration.notes.join("\n"),
      {
        Kind: "migrate",
        Step: dump.step,
        "Migrated-From": dumped.definition.hash,
        Migrations: migration.applied.map((f) => f.split("/").at(-1)).join(", ") || "automatic",
        ...definitionTrailers(dump.definition),
      },
      true,
    );
  }

  const result = await runProcess({
    ...options,
    process: def,
    resume: dump,
    git: options.git ?? true,
  });
  return { ...result, branch, migration };
}
