Read REVIEWER-BRIEF.md in the skillDir folder and docs/process/merging.md in the processRepo folder, then review the whole diff of the pull request at headSha. Try to break it on the named risk. Reproduce the change through the shipped dependencies and the production path: a test that calls a handler directly is not evidence. Work in your own scratch clone, never in the checkout; use port 0; stop only processes you started yourself, never by name. Return in findings, as text, each finding with its place, how you reproduced it and the evidence, and separately any problem outside the scope of the pull request; when you find nothing, say so with what you tried.

## What to read

- `repository` (a start parameter, through `read_data`): The repository, owner/repo.
- `pullRequest` (a start parameter, through `read_data`): The pull request's number.
- `headSha` (a start parameter, through `read_data`): The head commit handed back, its CI green.
- `ticket` (a start parameter, through `read_data`): The issue the pull request resolves, owner/repo#n; blank for a version pull request.
- `risk` (a start parameter, through `read_data`): The risk the change carries, which the reviewer tries to break.
- `skillDir` (a start parameter, through `read_data`): The folder of this skill, holding LANE-BRIEF.md and REVIEWER-BRIEF.md.
- `processRepo` (a start parameter, through `read_data`): The checkout of the root project, holding docs/projects.md, docs/process/ and docs/agents/.

## What to produce

- Return the variable `findings` through `submit_outputs`: The reviewer's findings, each with where it is, how it was reproduced and the evidence; says so when there are none. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `reviewed`: The reviewer's findings passed the check. It needs `findings`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).
