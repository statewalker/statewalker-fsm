`currentRepo` holds the repository, its version pull request (`pr`, `headSha`, already through the gate), its
checkout and `newPackages` (packages never published). The forge is `<workspace>/bin/forge`, npm is
`<workspace>/bin/npm-view`, the tracker `<workspace>/bin/tracker`; run each without arguments for help.

- **A brand-new package** (in `newPackages`): a human must publish its first version and add its npm trusted
  publisher. Leave the version pull request open (its publish would 404) and comment on it
  `Waiting on human: first publish of <package>` followed by the repository's own steps (from its PUBLISHING.md).
  Return `status: "firstPublish"`.
- Otherwise post the gate record on the version PR first (`forge pr comment`): every `currentRepo.verdict.fixes[].row`
  exactly and each `gateLine`, or the clean-pass record of `<workspace>/docs/process/merging.md` when there are no
  fixes. Then merge the version PR with its expected head SHA, then wait for the `publish` job on the merge commit
  (`forge job <repo> publish <merge sha>`; poll until it ends). Confirm the new versions with `npm-view`: a
  green job is not proof that npm serves the versions. Return `status: "released"` with the versions npm serves.
- **A 404 for a package that already exists** means npm has no trusted publisher for this repository: comment on
  the version PR the `npm trust github …` commands and "re-run the failed publish job". No code change. Return
  `status: "trustMissing"`.

Return the variable `releaseResult`:
`{ "status": "released" | "firstPublish" | "trustMissing", "versions": ["@scope/name@x.y.z"], "recordPosted": true | false, "comment": "the exact comment you posted, or empty", "steps": "what the human must do, or empty" }`.

When the repository has no release mechanics you can follow (no PUBLISHING.md, no publish job), do nothing and
return nothing.
