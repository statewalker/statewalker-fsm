Query the tracker for the items `request` asks for. Read `request` and `prsInScope` with `read_data`. Change nothing in the tracker.

When the maintainer asks what needs attention, put each open item in one of three buckets:

- `unlabeled`: it carries no triage role, it was never triaged;
- `needs-triage`: evaluation is in progress;
- `needs-info`: it carries needs-info **and** its reporter was active since the last triage notes. Without such activity, leave it out.

When they ask for anything else ("What's ready for agents to pick up?"), list exactly those items, all in the bucket `asked`.

PRs: when `prsInScope` is false, list none. When it is true, list external PRs only; the tracker config says who counts as external. A collaborator's PR is not triage work.

Return:

- `items`: one entry per item: `ref` (`#42`), `type` (`issue` or `pr`), `external` (whether its author is external), `bucket`, `createdAt` (the ISO date it was created), `summary` (one line)
- `event`: `listed`, or `answered` when `items` is empty

Fetch all pages: the counts shown to the maintainer are taken from `items`. In your final message say how many items each bucket has.

## The tracker

- Read `checkout`, `repository`, `issueTracker`, `trackerConfig` and `labelMapping` with `read_data`. `trackerConfig` wins over `issueTracker` when it names another tracker, and says how that one is reached.
- On GitHub use `gh --repo <repository>`; when `repository` is empty, take owner/name from the remote of `checkout` (`git -C <checkout> remote get-url origin`).
- `labelMapping` gives the tracker's label string of each canonical role. Look labels up by those strings; return the canonical names.

## When you are sent back

If this prompt has a section "How the previous visit ended", change only what its reason names and keep the rest.

Done when `items` holds every item asked for, each with its ISO creation date and a one-line summary, and no PR that is out of scope.
