Some repositories of the lanes could not be prepared: `unprepared` names each one, with the reason
and the step a human takes to unblock it. Hold the issues they block. The other issues go on.

Hold:

1. every issue in the lane of an unprepared repository;
2. every issue in another lane that needs an unreleased change from an unprepared repository: its
   `buildsOn` names a held issue (directly or through other held issues), or its notes say it needs
   that change.

On each held issue:

- comment `Waiting on human:` with the reason and the exact step that unblocks it. For a held issue
  of another repository, name the repository it waits for and that repository's step;
- release the session's claim on it when there is one, as `docs/agents/issue-tracker.md` describes;
- do not post a comment that is already there.

Return `event` `held` with `held`: one entry per held issue, with `issue` (`owner/repo#n`, as the
lanes write it), `repository`, `reason`, `humanSteps` and `comment` (the URL of the comment).
