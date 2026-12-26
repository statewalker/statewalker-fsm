Read the tracker config at `trackerConfig` first: it says how to query the tracker, whether external PRs are a request surface, and who counts as external. Query the repository `repo`, naming it in every command (`gh … -R <repo>` on GitHub). `labels` gives the tracker's label for each role. Change nothing on the tracker.

Find the open items `view` asks for:

- `attention`: three buckets. `unlabeled`: items with no state role (never triaged). `needs-triage`: items carrying that role. `needs-info`: items carrying that role whose reporter wrote or pushed something after the last triage notes (the comment headed `## Triage Notes`); return their times as `notesAt` and `replyAt`. Leave out a `needs-info` item still waiting on its reporter.
- a state role: the items carrying it, whatever else is true of them; their `bucket` is that role.

When the config makes PRs a request surface, include PRs too, but only external ones: a collaborator's PR in flight is not triage work. Otherwise list issues only.

Return `entries`, one object per item: `ref` (`#<number>`), `kind` (`issue` or `pr`), `bucket`, `created` (the ISO date-time it was opened, as the tracker gives it), `summary` (one line saying what it asks for, not only its title) and `external` (whether the config counts its author as external). Return an empty list when nothing matches, and `event`: `found`.

When the tracker or the config cannot be reached, return nothing: do not guess.
