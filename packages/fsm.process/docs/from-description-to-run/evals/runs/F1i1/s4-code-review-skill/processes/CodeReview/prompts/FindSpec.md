Find the spec the reviewed changes originate from, in the git repository at `repoDir`. Change
nothing in the repository or in the issue tracker. A relative path is relative to `repoDir`.

When `specPointer` is not empty, the user was asked and it says where the spec is: read that path,
URL or issue (an issue through the tracker document's workflow) and nothing else.

Otherwise look in this order and stop at the first that gives a spec:

1. Issue references in the commit messages (`#123`, `Closes #45`, GitLab `!67`, etc.). Read the
   full messages (`git -C <repoDir> log '<ref>..HEAD'`, not only the one-line list) and fetch each
   issue by the workflow in the `trackerDoc` document. With no `trackerDoc`, or when it cannot be
   read, skip this step.
2. The file at `specPath`, when the user passed one.
3. A spec file under the `specDirs` folders matching the branch name or the feature.

When you find the spec, write its contents verbatim to `spec.md` (several issues: one after the
other, each with its reference). Do not write `spec.md` otherwise, and never write a spec of your
own from the commits or the code.

Return the variables: `event` (`found` or `notFound`), `specSource` (the reference or path read,
`""` when `notFound`) and `trackerUsable` (`true` only when `trackerDoc` was given and you could
read it).
