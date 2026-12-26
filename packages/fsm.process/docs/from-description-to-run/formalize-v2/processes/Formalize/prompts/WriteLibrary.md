Read `workFolder`, `questions`, `assumptions`, `fault`, `unhandledEvents` and `defaultLoopLimit`
with `read_data`. In `workFolder`, read the design (the joined chart with each phase's inside),
the model and the inventory.

The engine's formats (chart, rule tables, prompts, stand-ins, path files, and the work-folder layout the check script reads: `processes/`, `paths/`) are documented in `skillDir` (read it with `read_data`): read its `SKILL.md`, the `reference/` files it names for this work, and `example/`, and follow them. The check script reads the library at `<workFolder>/processes`: make that a link to `library` (`ln -sfn library <workFolder>/processes`). The stand-in player (`scripts/standins.ts` of `skillDir`, copied verbatim to `<Name>/lib/standins.ts`, and `<Name>/scripted/index.ts` naming each agent state, as `reference/tables.md` says) is the engine's fixed player of the stand-in data, not code of the library: write it for every process with agent steps, and leave it out of `codeFiles`.

Write `library/` in `workFolder`, one folder per process, each with:

- its chart: states, events, transitions;
- the event rules of every state that picks between events, as tables;
- a short prompt for every agent step: what it reads, what it must produce, which events it may
  report; the step names its model kind and its effort;
- a stand-in for every person step and every agent step: scripted answers, written as data.

Group states in a composite only where they share data: every state declares what it reads (`inputs`) and writes (`outputs`), a variable or file two states use is declared in the `cells` of their nearest common parent, and a child process declares its `exports` (`reference/chart.md` of `skillDir`); the library must pass the engine's `validate --strict`.

Follow the design and the answers in `questions`; add no state, event, rule or end of your own.
A loop with no limit from the source or the owner gets `defaultLoopLimit`; record each use as an
assumption. When `unhandledEvents` is not empty, write the last joined chart as it stands, adding
no handler for those events.

When `fault.kind` is `data`, mend the library already there from `fault.reason`, leaving the rest
as it is. When it is `route` or `rule`, the design has been mended: bring the library in line with it.

Before you report, list the files of `library/` and check each point below against them. Return:

- `event`: `libraryWritten`;
- `library`: per process folder, `process`, `chart` (its file's path), `agentSteps`, `peopleSteps`,
  `prompts` (the steps that have one), `standIns` (the steps that have one);
- `untabledStates`, `unnamedSteps` (no model kind, else no effort), `vendorModels`, `codeFiles`:
  what you found of each; all must be empty, so mend them first;
- `newAssumptions`: the assumptions you made that `assumptions` does not hold yet, else `[]`.

## How the previous visit ended

When it names a reason, change only what the reason names.

Done when the library holds one folder per process with its chart, its rule tables, a prompt for
every agent step and a stand-in for every person and agent, with no program code.
