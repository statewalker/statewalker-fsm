Write reviewer-brief.md from skill/REVIEWER-BRIEF.md in the workspace. Name the risk the change carries and ask the reviewer to try to break it: identity and credentials, revocation, storage formats (rubric class c), published APIs (class b), the release path (class e), production deploys. When verdict.md exists this is a re-verification: the scope is only the fix diff from reviewedSha to fixedSha, with the earlier records from verdict.md attached.

## What to read

- `repo` (a start parameter, through `read_data`): The repository.
- `pullRequest` (a start parameter, through `read_data`): The pull request's number.
- `headSha` (a start parameter, through `read_data`): The head SHA handed back.
- `ticket` (a start parameter, through `read_data`): The issue the pull request resolves, or the version pull request itself.
- `workspace` (a start parameter, through `read_data`): The folder holding the process documents (docs/), the skill's templates (skill/) and the checkouts (repos/).
- the variable `fixedSha` (through `read_data`): The head SHA after the fixes, with green CI. It may be absent: then go on without it.
- the variable `reviewedSha` (through `read_data`): The last commit reviewed. It may be absent: then go on without it.
- the file `verdict.md` (`Read` it): The session's verdict and record: each finding's severity and reason, each fix's record row, the gate line and the decision. It may be absent: then go on without it.

## What to produce

- Write the file `reviewer-brief.md`: The reviewer's brief, naming the risk the change carries. It has the headings `## Risk`, `## Scope`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `reviewerBriefed`: The session's reviewer brief passed the check. It needs `reviewer-brief.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, issues, pull requests and CI runs on GitHub. is reached with the `gh` command (Bash).
