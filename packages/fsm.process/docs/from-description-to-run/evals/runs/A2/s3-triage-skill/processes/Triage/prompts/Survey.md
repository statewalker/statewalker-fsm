Query the issue tracker for the items the variable `view` asks for. Change nothing on it.

1. Read `<repo>/<trackerConfig>`: the commands to use, whether external pull requests are triaged here, who counts as external. Name the repository in every command (`-R <tracker>`). `labels` gives the tracker's label for each canonical role; return canonical names, never the tracker's labels.
2. When `view` is `attention`, find the open items of three buckets:
   - `unlabeled`: no state role, never triaged;
   - `needs-triage`: evaluation in progress;
   - `needs-info`: only those whose reporter was active (a comment, an edit) after the last comment holding `## Triage Notes`.

   Otherwise find the open items carrying the state role `view`, the bucket being that role.
3. Include pull requests only when the config has them triaged, and then only external ones: a collaborator's pull request is not triage work.

Return `listed`: one entry per item with `number`, `kind` (`issue` or `pr`), `title`, `summary` (one line of your own on what it is about), `bucket` and `created` (the ISO date it was opened), sorted by `created` within each bucket, oldest first; an empty list when nothing matches. Return `prsInScope`, whether the config has pull requests triaged, and `event`: `surveyed`, or `unreachable` when the config or the tracker cannot be read (then `listed` empty and `prsInScope` false).
