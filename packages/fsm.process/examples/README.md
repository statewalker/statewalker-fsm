# Example processes

Processes that run on their own, without the debugger, and talk to the user through forms
(statewalker-root#769). Each is a folder of `processes/`, with a README (what it shows, how to run
it, what the user sees) and `examples/answers.json`, its scripted answers.

| Example | Shows |
|---|---|
| [Expense](processes/Expense/README.md) | two forms in a row, an approval |
| [LeaveRequest](processes/LeaveRequest/README.md) | a loop: a rejected request goes back to its author, the same form opening again |
| [TeamPoll](processes/TeamPoll/README.md) | sub-processes: one child per voter, all asking at once, counted when all ended |
| [Trip](processes/Trip/README.md) | sub-processes: two different children in parallel, then a decision |
| [Summarize](processes/Summarize/README.md) | an LLM through a CLI agent writes a file, a person sends it back with a reason |
| [Triage](processes/Triage/README.md) | an LLM through a CLI agent asks the user a question in the middle of its call |
| [Proposal](processes/Proposal/README.md) | no process code: an agent state, a form and a decision, each an events table in the chart (CEL conditions, a bounded send-back) |
| [Newsletter](processes/Newsletter/README.md) | no process code with a fan-out: form texts from the run's data, one sub-process per section, a join, a compose step writing a document from the children's results, a revisit that spawns only what was sent back |
| [DocSite](processes/DocSite/README.md) | a documentation site from a source folder: agents plan it, one sub-process per section (three at a time), a link check, a review that sends sections back, an approval; with debugger screenshots |

`Ballot`, `Travel` and `Stay` are the children TeamPoll and Trip spawn; `DocSection`, DocSite's; `NewsSection`, Newsletter's.

## Run one

From `packages/fsm.process`:

```sh
pnpm example                  # lists the examples and the options
pnpm example Expense          # asks each form in the terminal, field by field
pnpm example Expense --answers
pnpm example Triage --agent claude
```

`pnpm example` runs `fsm-process run <Name> --library examples/processes` with a new home, and
`--forms` (or `--answers examples/answers.json`). At a prompt, an empty line takes the default,
`:decline <reason>` declines the request, and `:pause`, `:step`, `:continue`, `:quit` drive the run.
The same with the CLI itself: `fsm-process run Expense --library examples/processes --forms`.

The agent examples play their `scripted/` stand-ins unless `--agent` names an agent CLI (`claude`,
`codex`, or a command template). `--fake claude|codex` stands the fake agent
(`scripts/fake-agent.mjs`) in for that CLI, playing the example's `examples/agent.json`.

## Where they run

- **Node**: every example, from the tests (`test/examples/`: the portable runner, and
  `pnpm example` with its scripted answers; the agent examples also with the fake as `claude` and as
  `codex`).
- **The browser** and **workerd**: the deterministic and sub-process examples, with the same runner
  (`test/browser/examples.browser.test.ts`, `test/workerd/examples.workerd.test.ts`). Agent CLIs run
  only where processes can be spawned.
- **statewalker-platform's examples application**: every example, its agent states played by
  their stand-ins ([apps/processes](https://github.com/statewalker/statewalker-platform/tree/main/apps/processes), `tests/process-examples.test.ts`; the explorer and
  debugger apps moved there, statewalker/statewalker-fsm#470).

`catalog.ts` lists the examples, how each ends with its scripted answers, and the paths of their
own files; everything else reads them through it.
