The version pull request of `current.repository` is merged as `mergedAs`. Wait for the publish job on that commit, then find out what npm serves.

1. Find the run of the publish job on `mergedAs` (`current.mechanics` names the job): `gh run list -R <owner/repo> --commit <mergedAs> --json databaseId,name,status,conclusion`. Wait for it with a background until-loop with a long timeout; a poller in the foreground hits the 10-minute limit.
2. When the job failed on a flake, run again only the failed jobs (`gh run rerun <id> -R <owner/repo> --failed`), once. When the same flake fails on `main` and skips a deploy, say so on the flake's issue. Never push an empty commit.
3. For each package of `current.version.packages`, run `npm view <name> versions --json`. A green job is no proof: only what npm shows counts.

Return:

- `confirmedRepository`: `current.repository`.
- `served`: `{ name, version }` for each new version that `npm view` shows; `[]` when none.
- `publishEvidence`: the lines of the job's log (`gh run view <id> -R <owner/repo> --log`) and of `npm view` that show the result, quoted.
- `event`: `versionsServed` when npm shows every package of `current.version.packages` at its new version; `trustMissing` when the publish job got a 404 for a package that npm already has (npm has no trusted publisher for this repository); `notServed` for anything else.
