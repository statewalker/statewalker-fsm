Collect the follow-up issues the human named and check each one. This step only reads: claim nothing, comment nothing.

First read `docs/process/README.md`, `docs/process/merging.md`, `docs/process/prevention.md` and
`docs/agents/issue-tracker.md`.

The named issues are every reference in `issueRefs`, together with every follow-up issue linked from
the comments of `rootTicket` (when it is not empty). List each issue once, as `owner/repo#n`. Add no
issue the human did not name this way.

For each one, record in `checkedIssues`:

- `issue`, `repository` (`owner/repo`), `title`;
- `kind`: `bug` or `feature`;
- `status`: the first of these that applies.
  - `notOpen`: it is closed. An issue that cannot be found is not open;
  - `claimed`: someone else holds a live claim, as the issue tracker document defines it. A claim this
    session already holds does not count;
  - `duplicate`: it duplicates another issue. When two named issues duplicate each other, mark only one
    of them;
  - `free`: none of the above;
- `duplicateOf`: the issue it duplicates, else empty;
- `evidence`: what shows it is not open or is claimed (the closing event, who claimed it), else empty;
- `buildsOn`: the issues it builds on, else an empty list;
- `notes`: the risk to watch while fixing it, or "first publish needed", else empty.

Return `event`: `issuesEligible` when at least one issue is `free`, else `nothingToResolve` (also when no
issue was named). Return `checkBlockedBy` empty. When a document, the root ticket or the tracker could not
be read, name it in `checkBlockedBy` instead. Never guess a fact you could not read.
