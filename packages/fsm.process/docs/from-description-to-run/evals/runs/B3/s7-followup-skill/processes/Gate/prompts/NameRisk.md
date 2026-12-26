Prepare the review of `pr` in `repo` (head commit `headNow`).

1. Read the diff (`gh pr diff`), the issue `ticket` when there is one, `note`, and `docs/process/merging.md` under the folder `docs`.
2. Name the risk the change carries. `areas` lists what it touches: identity and credentials, revocation, a storage format (rubric class c), a published API (class b), the release path (class e), a production deploy; `none` alone when it touches none. `text` says in one or two sentences what would go wrong, and where.
3. Write `reviewer-brief.md` from `REVIEWER-BRIEF.md` in the folder `skill`: the pull request, its head commit, the risk (`text` word for word, on one line) and the request to try to break the change exactly there. When the file is already there, read it before you rewrite it.

Do not review the change yourself and post nothing. Name the repository in every `gh` command (`-R <repo>`). Return `risk` and `event` `riskNamed`.
