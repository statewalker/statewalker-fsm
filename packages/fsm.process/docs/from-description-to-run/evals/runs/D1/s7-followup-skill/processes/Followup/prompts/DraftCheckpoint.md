Follow "Checkpoints" in docs/agents/issue-tracker.md in workspace. From lanes.md and releases.md write progress.md: a `Progress:` line, a table issue → pull request → release, and one `Waiting on human:` line per wait with its exact step. An issue a stopped lane never started waits on the human too. Return the waits in waitingList, empty when there are none.

## What to read

- `workspace` (a start parameter, through `read_data`): The folder holding the process documents and this skill's briefs.
- the file `lanes.md` (`Read` it): What every lane handed back: its issues, pull requests, waiting lines and release state.
- the variable `setAside` (through `read_data`): The issues set aside, each `owner/repo#n: reason`. It may be absent: then go on without it.
- the file `progress.md` (`Read` it): The checkpoint: a `Progress:` line, the issue, pull request and release table, and `Waiting on human:` lines. It may be absent: then go on without it.
- the file `releases.md` (`Read` it): One line per repository: released, or held and why.

## What to produce

- Write the file `progress.md`: The checkpoint: a `Progress:` line, the issue, pull request and release table, and `Waiting on human:` lines. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `waitingList` through `submit_outputs`: What is blocked on the human, one exact step each; empty when nothing is. A JSON list of strings.
- Return the variable `event` through `submit_outputs`, one of:
  - `checkpointDrafted`: The session's checkpoint passed the check. It needs `progress.md`. The run checks: `has(outputs.waitingList) && (files["progress.md"].contains("Progress:") && (size(outputs.waitingList) == 0 || files["progress.md"].contains("Waiting on human:")) && (size(outputs.waitingList) > 0 || (!files["lanes.md"].contains("Waiting on human") && !files["releases.md"].contains("Waiting on human"))))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
