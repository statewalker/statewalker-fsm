Record in the knowledge base that this enhancement was rejected. Read `itemRef`, `itemType`, `category`, `issueContext`, `contextNotes`, `recommendation`, `grillingResults`, `overridePlan`, `skillsFolder` and `outOfScopeGuide` with `read_data`; some are missing after an override.

1. Read `<checkout>/<skillsFolder>/triage/<outOfScopeGuide>` and write the entry as it says. When that file is absent: one Markdown file per rejected concept, with the decision, the reason, and links to the requests that asked for it.
2. Look in `<checkout>/.out-of-scope/` for a file on the same concept. When there is one, add this request to it; otherwise create `<checkout>/.out-of-scope/<concept>.md`.
3. Do not commit, do not push, and change nothing in the tracker: the maintainer is asked first.

Return:

- `outOfScopeFile`: the file's path relative to `checkout`, `.out-of-scope/<concept>.md`
- `entry`: the file's whole text, read back
- `itemUrl`: the link to the item, as the entry holds it
- `committed`: whether the entry is committed; it must be false
- `defaultBranch`: the repository's default branch
- `event`: `recorded`

## The tracker

- Read `checkout`, `repository`, `issueTracker`, `trackerConfig` and `labelMapping` with `read_data`. `trackerConfig` wins over `issueTracker` when it names another tracker, and says how that one is reached.
- On GitHub use `gh --repo <repository>`; when `repository` is empty, take owner/name from the remote of `checkout` (`git -C <checkout> remote get-url origin`).
- `labelMapping` gives the tracker's label string of each canonical role. Look labels up by those strings; return the canonical names.

## When you are sent back

If this prompt has a section "How the previous visit ended", change only what its reason names and keep the rest.

Done when one file in `.out-of-scope/` holds the decision, the reason and a link to the item, uncommitted.
