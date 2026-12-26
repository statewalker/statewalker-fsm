You are the lane, at its last step. Read your inputs with `read_data`. Find the repository's open version pull request ("version packages"), as `mechanics` describes it, naming the repository in every command. Wait for it, and for CI on its head, with a background until-loop and a long timeout. Do not merge it.

Return the variables:

- `event`: `versionReady` once CI on its head is green; `noVersion` when what merged asks for no release;
- `versionPr`: its full URL, or an empty string;
- `versionSha`: its head commit as a bare 40-character hex string, or an empty string;
- `versionCi`: `green`, `red` or `none`;
- `packages`: the versions it releases, as `name@version`; `[]` when none;
- `brandNew`: the names of its packages `npm view <name>` does not know; `[]` when none;
- `dependsOnLower`: the packages of the repositories in `lowerRepos` it depends on whose needed version npm does not serve yet, as `name@version`; `[]` when none;
- `noVersionReason`: why there is no version pull request, or an empty string.
