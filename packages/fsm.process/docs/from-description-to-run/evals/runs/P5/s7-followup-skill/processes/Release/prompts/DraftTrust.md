npm has no trusted publisher for this repository, and no code change is needed. Write comment.md: it starts with "Waiting on human:", then gives the complete npm trust github command for each package problem names (npm trust github --help shows its options; the workflow file is the one in the checkout that holds the publish job), the dependents held back, and "re-run the failed publish job". Only draft: do not run npm trust. Return the same steps in waitingSteps, one line each: "- <owner/repo>#<pull request>: <the exact step>".

## What to read

- `repository` (a start parameter, through `read_data`): The repository, owner/repo.
- `checkout` (a start parameter, through `read_data`): The path of the repository's checkout.
- the variable `packages` (through `read_data`): Each package the version pull request releases, its new version, and whether it is brand-new to npm.
- the variable `pullRequest` (through `read_data`): The version pull request's number.
- the variable `problem` (through `read_data`): What stopped the release: the failed job or refused merge, and its error.
- the file `comment.md` (`Read` it): The Waiting on human comment for the version pull request. It may be absent: then go on without it.

## What to produce

- Write the file `comment.md`: The Waiting on human comment for the version pull request. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `waitingSteps` through `submit_outputs`: The steps the human must take, one line each: - <owner/repo#n>: <step>. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `trustDrafted`: The session's npm trust comment passed the check. It needs `comment.md`, `waitingSteps`. The run checks: `files["comment.md"].contains("Waiting on human:") && files["comment.md"].contains("npm trust github") && files["comment.md"].contains("re-run the failed publish job") && outputs.waitingSteps.startsWith("- ") && lines(trim(outputs.waitingSteps)).all(l, l.startsWith("- "))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The npm registry, reached with npm. is reached with the `npm` command (Bash).
