The version pull request stays open: its publish would 404. For each package of packages with firstPublish true, write in comment.md the line "Waiting on human: first publish of <package>", then the repository's own steps from releaseMechanics and its PUBLISHING.md: a human publishes the first version and adds the npm trusted publisher. End with the step that follows them: run this release again. Return the same steps in waitingSteps, one line each: "- <owner/repo>#<pull request>: <the exact step>".

## What to read

- `repository` (a start parameter, through `read_data`): The repository, owner/repo.
- `checkout` (a start parameter, through `read_data`): The path of the repository's checkout.
- `releaseMechanics` (a start parameter, through `read_data`): How the repository releases: the version pull request, the publish job, a first publish.
- the variable `packages` (through `read_data`): Each package the version pull request releases, its new version, and whether it is brand-new to npm.
- the variable `pullRequest` (through `read_data`): The version pull request's number.
- the file `comment.md` (`Read` it): The Waiting on human comment for the version pull request. It may be absent: then go on without it.

## What to produce

- Write the file `comment.md`: The Waiting on human comment for the version pull request. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `waitingSteps` through `submit_outputs`: The steps the human must take, one line each: - <owner/repo#n>: <step>. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `firstPublishDrafted`: The session's first-publish comment passed the check. It needs `comment.md`, `waitingSteps`. The run checks: `vars.packages.filter(p, p.firstPublish).all(p, files["comment.md"].contains("Waiting on human: first publish of " + p.name)) && outputs.waitingSteps.startsWith("- ") && lines(trim(outputs.waitingSteps)).all(l, l.startsWith("- "))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
