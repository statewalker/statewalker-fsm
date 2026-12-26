Reach the tracker at `tracker`, the way `trackerConfig.access` says. Labels there are the strings of `trackerConfig.labels`; translate them to the canonical role names. This only reads: change nothing.

Find the item `itemRef` names; `trackerConfig.resolve` says whether a bare number is an issue or a PR.
A PR named here is read whoever its author is. When there is no such item, write in
`item.md` where you looked, and return `event`: `notFound` without `item`.

Read all of it and write `item.md`:

- `# <ref> <title>`, then the author, the dates, the labels and whether it is open;
- `## Body`, in full;
- `## Comments`, each with its author and date, in full;
- `## Diff`, for a PR only, in full;
- `## Prior triage notes`: "None.", or, from earlier comments holding "## Triage Notes", what is already
  resolved, each question that was outstanding, and whether the reporter has answered it since.

Return `item`: `ref`, `kind` (`issue` or `pr`), `title`, `author`, `stateRoles` and `categoryRoles`
(every one it carries, canonical names, conflicting ones included), `priorNotes` (true when there are
prior triage notes) and `reporterReplied` (true when the reporter commented after the last ones).
Return `event`: `itemRead`. If the tracker cannot be reached, submit nothing.
