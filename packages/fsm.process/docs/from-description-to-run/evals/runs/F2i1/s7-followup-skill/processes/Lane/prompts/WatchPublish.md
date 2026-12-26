Read your inputs with `read_data`. Wait for the `publish` job on the commit `versionMergeSha` of `repo` with a background until-loop and a long timeout; `mechanics` says which job it is.

When it fails, find out why:

- a flake: re-run only the failed jobs, file the flake in the tracker, and go on waiting;
- a 404 for a package that already exists on npm (`npm view <name>` knows it): npm has no trusted publisher for this repository, and the job holds back that package's dependents too. No code change is needed: `trustMissing`;
- a defect in the code or the release path: file it as an issue of `repo` after a duplicate check, and change nothing else: `defectFiled`;
- anything else: `jobFailed`.

Return the variables:

- `event`: `jobGreen`, `trustMissing`, `defectFiled` or `jobFailed`;
- `jobUrl`: the job's full URL;
- `jobSeen`: how it ended, with its error, on one line;
- `trustCommands`: with `trustMissing`, the `npm trust github …` command of each package, on one line, joined with ` && `; else an empty string;
- `defectIssue`: with `defectFiled`, the issue as `owner/repo#n`; else an empty string.
