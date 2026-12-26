Before anything else, read these four documents in `rootRepo`: `docs/process/README.md` (landing order, release), `docs/process/merging.md` (the gate), `docs/process/prevention.md` (tests first), `docs/agents/issue-tracker.md` (claims). Then read `docs/projects.md` for the project table and its layers. If one is missing, say so in your summary and work from the others.

Start from `request`: a root ticket whose comments link the follow-ups (`gh issue view <n> --comments -R <owner/repo>`), or a list of `owner/repo#n` references. Return `rootTicket` as `owner/repo#n`, or `""` when `request` is a list. List every issue it leads to in `found`.

Check three things for each issue: it is open; it has no live claim (as `docs/agents/issue-tracker.md` defines one); it is not a duplicate. An issue failing a check goes in `setAside` with its `reason` (the claim's holder, the issue it duplicates, that it is closed). Do not comment on it.

Group the others by repository, one entry of `plan` each, lowest layer first (`layer` is the number in the project table, 1 the lowest). Within a repository order the issues:

1. bugs before features;
2. an issue that another one builds on before that other one;
3. by issue number.

Each issue is `{ "ref": "owner/repo#n", "title", "kind": "bug" or "feature", "buildsOn": [refs of the issues in the same lane it builds on], "risk", "note" }`. `risk` names what the change could break: identity and credentials, revocation, storage formats, published APIs, the release path, production deploys, or "none of the named risks". `note` is anything else a lane must watch, or `""`.

Last, claim each issue of `plan` for this session the way `docs/agents/issue-tracker.md` says, and list it in `claimed`. An issue someone claimed meanwhile goes to `setAside`. When you are sent back, read the tracker again and correct the lists; never claim twice.

Return `event`: `collected`, or `nothingToFix` when `plan` is empty.
