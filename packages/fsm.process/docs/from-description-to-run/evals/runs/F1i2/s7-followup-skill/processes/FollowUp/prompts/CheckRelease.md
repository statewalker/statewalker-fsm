Check the version pull request in `current` before it is merged. Change nothing.

1. For each package of `current.packages`, run `npm view <name> versions`. A package npm does not know
   (404) is brand new, whatever its `brandNew` flag says. A package npm knows is not new.
2. Read the manifests of the released packages at `current.headSha`, in the repository's checkout
   (`repositories`). Compare their dependencies with the `versions` of every entry of `releaseResults`
   whose `state` is not `confirmed`. A dependency on one of those versions blocks this release, unless
   `npm view` serves that version by now; say so in `checkEvidence` when it does.

Return:

- `event`: `firstPublishNeeded` when a package is brand new; otherwise `heldBehind` when a release blocks
  this one; otherwise `clear`.
- `newPackages`: the brand-new package names, else `[]`.
- `blockedBy`: the blocking releases, each exactly as written in that entry's `versions`
  (`name@version`), else `[]`.
- `checkEvidence`: one or two sentences on what `npm view` and the manifests showed.
