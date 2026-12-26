Collect the follow-up issues named by `request`. You only read here: change nothing in any tracker.

First read, under the folder `project`: `docs/process/README.md` (the landing order and the release), `docs/process/merging.md` (the gate), `docs/process/prevention.md` (tests first), `docs/agents/issue-tracker.md` (what a claim is and when it is live), and `docs/projects.md` (the layer of each repository). If one is missing, go on with the others and say so in the notes.

1. Find the issues. When `request` names a root ticket, read it (`gh issue view <n> -R <owner/repo>`) and its comments (the same with `--comments`) and take every follow-up issue the comments link; return that ticket as `rootTicket`. When `request` is a list of `owner/repo#n`, those are the issues and `rootTicket` is `""`. The root ticket is not itself a follow-up.
2. For each issue, read it with its comments and check: it is open; it has no live claim; it is not a duplicate of another issue.
3. An issue failing a check goes to `setAside`. The others go into lanes, one per repository.
4. Order the lanes by the layer `docs/projects.md` gives, lowest first. In a lane, order the issues: bugs before features; an issue another one builds on before that other one; then by number. When a bug builds on a feature, that feature goes first.

Return the variables:

- `event`: `collected`, or `nothingToDo` when every issue is set aside.
- `found`: every issue found, as `owner/repo#n`.
- `lanes`: a list of `{ id, repo, layer, issues }`: `id` a short name of lower-case letters, digits and hyphens, unique; `repo` as `owner/name`; `layer` an integer. Each issue is `{ ref, number, title, kind, buildsOn, open, claim, duplicateOf, note }`: `ref` as `owner/repo#n`; `kind` `bug` or `feature`; `buildsOn` the refs it builds on; `open` true; `claim` `""` (else who holds the live claim); `duplicateOf` `""` (else the ref); `note` the risk to watch, or `""`.
- `setAside`: a list of `{ ref, cause, reason }`, `cause` one of `closed`, `claimed`, `duplicate`, `other` and `reason` one sentence with the evidence.
- `rootTicket`: as above.
