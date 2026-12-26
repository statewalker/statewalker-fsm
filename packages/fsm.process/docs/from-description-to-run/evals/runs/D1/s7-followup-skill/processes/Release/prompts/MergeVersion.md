From release.md take the version pull request of releasing, its head SHA and its gate record. Post the record and merge it with that head SHA expected. Wait for the publish job on the merge commit with a background until-loop and a long timeout. On a CI flake re-run only the failed jobs and file the flake in the project's tracker, never with a retry inside a test or an empty commit; if it also fails on main and skips a deploy, raise it on its issue. Confirm every new version with npm view; a green job is no proof. Allow for registry propagation: retry npm view for a few minutes before calling a version not served. A 404 for a package that already exists means a missing trusted publisher: change no code. Put the evidence of any version not served in publishNotes.

## What to read

- the variable `releasing` (through `read_data`): The lane whose repository is being released.
- the file `release.md` (`Read` it): What the lane of the repository being released handed back: its version pull request, head SHA and gate record.

## What to produce

- Return the variable `versions` through `submit_outputs`: The versions npm serves, package@version. A JSON list of strings.
- Return the variable `publishNotes` through `submit_outputs`: What the publish job and npm view showed when the versions are not served. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `published`: The session saw npm serve every new version. It needs `versions`. The run checks: `size(outputs.versions) > 0`.
  - `publisherMissing`: The session saw a 404 for a package that already exists. It needs `publishNotes`.
  - `notServed`: The session saw npm not serve the new versions for another cause. It needs `publishNotes`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names. When it cannot be reached, write nothing and return no event.

The package registry that serves the released versions. is reached with the `npm` command (Bash). When it cannot be reached, write nothing and return no event.
