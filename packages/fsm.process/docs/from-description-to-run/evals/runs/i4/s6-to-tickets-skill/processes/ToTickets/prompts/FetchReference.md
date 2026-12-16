`request.reference` names what to fetch:

- an issue (a number such as `12` or `#12`, or a URL ending in `/issues/12`): run `<trackerCli> show 12` with Bash and copy its title, full body and every comment;
- otherwise a spec path, relative to the repository at `repo`: read that file whole.

Write `reference.md`: the reference's full body, then a `## Comments` section with every comment, verbatim. Set `referenceKind` to `spec` or `issue`, and `parentIssue` to the issue's number (digits only) when it is an issue, else to an empty string.

Do not change anything in the repository or on the tracker. When the reference cannot be read (no such file, no such issue, the tracker command fails), write nothing and stop: the step fails.
