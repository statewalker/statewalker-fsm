Follow REVIEWER-BRIEF.md under projectRoot. Try to break the change on the risk named: identity and credentials, revocation, storage formats (class c), published APIs (class b), the release path (class e), production deploys. The first pass reviews the pull request at headSha. When verdict.md exists, this is a re-verification: review only the fix diff from reviewedSha to head, with verdict.md as the earlier records. Reproduce the fix through the shipped dependencies and the real path. Work in your own scratch clone, never the lane's checkout; use port 0 and stop only processes you started. List under Findings each finding with its evidence and problems outside the scope, or `none`; return the commit you reviewed.

## What to read

- `repo` (a start parameter, through `read_data`): The repository, owner/name.
- `pr` (a start parameter, through `read_data`): The pull request's number.
- `headSha` (a start parameter, through `read_data`): The head SHA handed back.
- `risk` (a start parameter, through `read_data`): The risk the change carries.
- `projectRoot` (a start parameter, through `read_data`): The folder holding the process documents and REVIEWER-BRIEF.md.
- the variable `head` (through `read_data`): The pull request's current head. It may be absent: then go on without it.
- the variable `reviewedSha` (through `read_data`): The last reviewed commit. It may be absent: then go on without it.
- the file `verdict.md` (`Read` it): The verdict: every pass's findings with judged severity and reason, the record rows with the gate line, the issues filed. It may be absent: then go on without it.

## What to produce

- Write the file `findings.md`: The reviewer's findings on this pass. It has the headings `## Findings`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `reviewedSha` through `submit_outputs`: The last reviewed commit. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `reviewed`: The reviewer's findings passed the check. It needs `findings.md`, `reviewedSha`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI, reached with gh. is reached with the `gh` command (Bash), on the resource the start parameter `reposDir` names.
