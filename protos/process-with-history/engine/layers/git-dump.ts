// Dumps the run into the workspace's git history: a commit at the start, one at the end of every
// step, and one at the end. Each commit holds the data the step changed, .process/state.json (the
// runtime's dump), the stage record, the journal and log, the chart, and — when the definition
// cannot be brought back from its own repository — a copy of the definition. Its trailers name
// the step, the state, the event and the definition (hash, and git commit/tree when it has one).

import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import type { DefinitionRef } from "../../contract/context.ts";
import { copyDefinition, reproducibleFromGit } from "../definition.ts";
import { CHART_FILE, DEFINITION_DIR, GitStore, STATE_FILE } from "../git.ts";
import type { Layer, RuntimeApi } from "../types.ts";

export type GitDumpOptions = {
  /** Copy the definition into each commit: always, never, or when it is not clean in git (default). */
  embedDefinition?: "auto" | "always" | "never";
  author?: { name: string; email: string };
  /** A label for this run or scenario, recorded as a trailer. */
  scenario?: string;
};

export function definitionTrailers(
  ref: DefinitionRef,
): Record<string, string | number | undefined> {
  return {
    Process: ref.name,
    "Process-Version": ref.version,
    "Process-Definition": ref.hash,
    "Definition-Repo": ref.git?.repo,
    "Definition-Commit": ref.git
      ? `${ref.git.commit}${ref.git.dirty ? " (dirty)" : ""}`
      : undefined,
    "Definition-Tree": ref.git?.tree,
    "Definition-Path": ref.git?.path,
    "Definition-Embedded": ref.embedded ? DEFINITION_DIR : undefined,
  };
}

export function gitDumpLayer(options: GitDumpOptions = {}): Layer {
  return {
    name: "git-dump",
    setup(rt: RuntimeApi) {
      const store = new GitStore(rt.workspace.root, options.author);
      store.init();
      const ref = rt.definition;
      const embed =
        options.embedDefinition === "always" ||
        (options.embedDefinition !== "never" && !reproducibleFromGit(ref));
      const defDir = join(rt.workspace.root, DEFINITION_DIR);
      if (embed) {
        copyDefinition(rt.process.dir, defDir);
        ref.embedded = true;
      } else if (existsSync(defDir)) rmSync(defDir, { recursive: true, force: true });

      const name = rt.process.name;
      const write = () => {
        rt.workspace.writeJson(STATE_FILE, rt.dump());
        rt.workspace.writeJson(CHART_FILE, rt.process.config);
      };
      const commit = (
        subject: string,
        body: string,
        trailers: Record<string, string | number | undefined>,
        allowEmpty = false,
      ) =>
        store.commit(
          subject,
          body,
          { ...trailers, ...definitionTrailers(ref), Scenario: options.scenario },
          allowEmpty,
        );

      rt.on("process:start", ({ resumed }) => {
        write();
        if (!resumed) commit(`${name} start`, "", { Kind: "start", Step: 0 }, true);
        else
          commit(
            `${name} resume ${resumed.at ? `after step ${resumed.step}` : "from the start"}`,
            resumed.at
              ? `${resumed.at.mode === "after" ? "after" : "re-entering"} ${resumed.at.stack.join("/")}`
              : "",
            {
              Kind: "resume",
              Step: resumed.step,
              "Resumed-From": store.hasCommits() ? store.head() : undefined,
            },
            true,
          );
      });
      rt.on("step:end", ({ step, key, path, event, reason }) => {
        write();
        commit(
          `${name} step ${step}: ${key} ⇒ ${event}`,
          reason ?? "",
          { Kind: "step", Step: step, State: path.join("/"), Event: event },
          true,
        );
      });
      rt.on("process:end", ({ status }) => {
        write();
        commit(
          `${name} ${status}`,
          "",
          { Kind: "end", Step: rt.dump().step, Status: status },
          true,
        );
      });
    },
  };
}
