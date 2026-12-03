# Dumps, restores, alternatives and migrations

## What is committed

With git dumps on (the CLI's default; `runProcess({git: true})`), the workspace is a git
repository and the engine commits:

| Commit | When | Subject |
|---|---|---|
| `start` | the run starts (step 0) | `MetricsAnalysis start` |
| `step` | a leaf finished: its trigger yielded the event, before the event is dispatched | `MetricsAnalysis step 7: FillTab ⇒ questionsRaised` |
| `end` | the root finished | `MetricsAnalysis completed` |
| `edit` | a resume found uncommitted changes (the alternative's inputs) | `MetricsAnalysis inputs edited after step 3` |
| `migrate` | a resume carried the dump to another definition | `MetricsAnalysis migrated to definition 9c2cbb8cc35d` |
| `resume` | a resumed run starts | `MetricsAnalysis resume after step 13` |

Each commit holds everything in the workspace that changed:
- the data the step wrote (`.qa/…`);
- `.process/state.json`, the runtime's dump (below);
- the stage record `.process/stages/NNN-<State>/` (request, prompt, agent output, input request and
  response, result, changes, event);
- `.process/journal.jsonl` (every bus event) and `.process/run.log` (the console log);
- `.process/chart.json`, the chart the run used, which migrations diff against;
- when needed, a copy of the definition in `.process/definition/`.

Trailers make the history queryable (`git log --format='%(trailers:key=State)'`):

```
Kind: step
Step: 7
State: MetricsAnalysis/FillTabs/FillTab
Event: questionsRaised
Process: MetricsAnalysis
Process-Version: 1
Process-Definition: a8af2f6460de19c69c55a45677c7388ac1dd6b2d   ← content hash of the definition folder
Definition-Repo: <the definitions repository>
Definition-Commit: 62065ad54401c1059a8cd2f5c9f01fa9deaea08b
Definition-Tree: 6d705233316eb834f91e6620add4a08b10c74c48      ← git tree of processes/metrics-analysis
Definition-Path: processes/metrics-analysis
```

### The dump (`.process/state.json`)

```json
{
  "format": 1,
  "definition": { "name": "MetricsAnalysis", "version": 1, "hash": "a8af2f64…", "git": { "repo": "…", "commit": "62065ad…", "tree": "6d70523…", "path": "processes/metrics-analysis", "dirty": false } },
  "status": "running",
  "step": 7,
  "at": { "mode": "after", "stack": ["MetricsAnalysis", "FillTabs", "FillTab"], "event": "questionsRaised", "reason": "backlog_alder_ridge_labs_product_iii" },
  "entered": { "MetricsAnalysis": "", "FillTabs": "documentsFound", "FillTab": "tabSelected" },
  "counters": { "attempts": { "FillTab": 1 }, "visits": { "FillTab": 2 }, "lastLeaf": "FillTab", "reasons": { } },
  "vars": { "documents": ["documents/spec.md", "…"], "currentTab": "release_history", "passedOver": [] }
}
```

The fields:
- `at` is the resume point.
- `entered` holds the event that entered each state on the stack. Handlers read it as `ctx.event`,
  and some depend on it: `NextTab` on `tabPassedOver`, `Handover` on `findingsRemain`.
- `counters` hold what triggers read through `ctx.attempt`, `ctx.visits` and `visitsOf()`.

A dump needs nothing else because process state lives in only two places, by design: the files
and the variables. Triggers decide from what is on disk.

## Where the definition lives — decision

**The definitions live in their own repository (this one). A dump references them by content
hash, plus git commit and tree. The definition is embedded in the dump only when that reference
cannot bring it back.**

- The content hash (sha1 over the folder's files, without `examples/`) is the identity: two runs
  with the same hash ran the same chart, triggers, handlers, prompts and migrations, whatever
  repository or commit they came from.
- The git commit and tree say where to fetch it: `git -C <repo> archive <tree>`, or a checkout of
  `<commit>` at `<path>`.
- `--embed-definition auto` (the default) copies the definition into `.process/definition/`, in
  every commit, when the folder is not committed and clean in git. A run made with uncommitted or
  local changes is therefore still self-sufficient. `always` makes every dump self-sufficient;
  git stores identical files once, so the cost is small.

Why not always embed? Embedding mixes two histories that change at different speeds and for
different reasons:
- process changes are reviewed and released like code, have their own tests, and are shared by
  every run;
- run histories are data, one per product or case.

Keeping them apart has three benefits:
- a definition change is one commit, not one in every workspace;
- a run's history shows only the run;
- "which runs used definition X" is a query on one trailer.

Embedding remains for what a reference cannot give: runs from a modified working copy, or a
workspace sent to someone without access to the definitions repository.

**A long-lived host must load each definition from its own path** (for example, a checkout per
definition commit). Node caches modules by path, so a changed definition loaded again from the
same path keeps its old triggers and handlers. The CLI runs one process per command and is not
affected.

## Restore and alternatives

```sh
engine history  <ws>                         # steps, kinds, definition per commit; branches
engine restore  <ws> --step 3 --branch alt/x # check out the end of step 3 on a new branch
#   … edit inputs (documents/, answers, …)
engine resume   <process-dir> --workspace <ws>            # run on from the checked-out dump
engine resume   <process-dir> --workspace <ws> --redo 8   # step 8 again, on a new branch
engine resume   <process-dir> --workspace <ws> --after 13 --var 'faults={…}' --input questions=agent
```

- **Resume point.** The commit of step *n* records that its leaf yielded event *E*. To resume, the
  engine enters the chart along the dumped stack: an extra initial transition on `$resume` in each
  composite of the path. The leaf re-yields *E* without running anything, and the real chart
  decides what follows. Nothing about the next state is stored, so a changed chart naturally
  takes its new path.
- **Redo** step *n* means resuming after step *n−1*. `--redo 1` resumes from the start commit,
  which has no resume point, so the process starts from its initial state.
- **Alternatives are branches.** A restore checks out a new branch, and the original history
  stays as it was.
- **What can change in an alternative:**
  - inputs: files edited before resuming, committed as an `edit`;
  - variables: `--var` overrides the dump's;
  - who answers: `--input …`, another input provider layer;
  - which agent or model: `--agent`, `--model`;
  - the process itself (below).
- **Redo the step that reads what you changed.** A step already done does not run again.
  `CheckCollection` lists `documents/` into `$documents`, so after adding a document, redo it
  (`--redo 3`); continuing after it keeps the old list.

## Migrations: a dump made with another definition

When the definition's hash differs from the dump's, `resume` migrates the dump before running.
Like a database migration, this is versioned, scripted and reviewed:

1. **Same hash:** nothing to do.
2. **Scripted:** `processes/<name>/migrations/*.ts`, applied in file order. Each migration takes
   the dump from its `from` (a version number, or a definition-hash prefix) to its `to` version:

   ```ts
   import type { MigrateFn } from "../../../contract/context.ts";
   export const from = 1;                       // or "a8af2f6460de" (a definition hash prefix)
   export const to = 2;                         // bump "version" in process.fsm.json with it
   export const description = "RuleFindings is now RuleExceptions";
   export const states = { "MetricsAnalysis/Audit/RuleFindings": "MetricsAnalysis/Audit/RuleExceptions" };
   export const events = { "RuleExceptions:findingsFound": "needsRefinement" };
   export const migrate: MigrateFn = (dump, { files }) => dump;  // anything else: vars, files, the resume point
   ```

   The `states` map renames the stack, `entered` and the counters, by the longest mapped prefix,
   so a renamed composite carries its children. Like triggers, migrations import nothing but
   types (P6 checks them).
3. **Automatic:** if the resume point is still not valid and its leaf's key appears exactly once
   in the new chart, the leaf moves to that path. This covers a state moved into another
   composite.
4. **Check:**
   - the stack is a path of the new chart and ends at a leaf;
   - for an `after` point, the leaf declares the event and its parent has a transition for it;
   - counters of states that no longer exist are dropped.
5. **LLM-assisted:** `--migrate agent`. An agent receives:
   - the problems;
   - the dump;
   - outlines of the old chart (from `.process/chart.json`) and the new one;
   - the migration contract.

   It writes `migrations/NNN-from-<hash>.ts` into the process folder. The engine checks the file
   by migrating the dump, and retries once with what is still wrong. The file stays in the folder
   for the author to review and commit, as with a generated database migration.
6. A migration that leaves problems stops the resume with the list. Nothing runs.

A migration can also choose to run a state again rather than pass through it: set
`dump.at = {mode: "enter", stack, enteredBy}`. Use this when a state was split, or its work
changed so that its old outputs no longer fit.
