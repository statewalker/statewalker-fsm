List what needs the maintainer's attention, from the issue tracker. Only read: change nothing on it.

The tracker's repository is the one `trackerConfig` names; when it names none, take it from `git -C <repository> remote get-url origin`. Name it in every command (`gh … -R <tracker repository>`): your folder is not a repository. When `issueTracker` names another tool, use its equivalents. A PR takes `gh pr …`, an issue `gh issue …`. `labelMapping` gives the tracker's label for each role. Raise the tool's default limit so that no open item is left out.

The three buckets hold open items only:

1. Unlabeled: no state role, never triaged.
2. needs-triage.
3. needs-info with activity of the reporter after the last triage notes (the last comment holding `## Triage Notes`).

PRs count only when `trackerConfig` says that external PRs are a request surface, and then only external ones, as it defines external; a collaborator's PR is not listed. Otherwise list issues only.

Write `attention.md` in exactly this form, each bucket oldest first by the date opened, all three headings present even with a count of 0:

```
## Unlabeled (<count>)

- #<number> [issue] <title>: <one-line summary> (opened <YYYY-MM-DD>)

## needs-triage (<count>)

## needs-info with reporter activity (<count>)
```

The tag is `[issue]` or `[PR]` on every line when PRs are in scope; leave it out when they are not.

Return `attentionItems`: a JSON list of the numbers shown, such as `[42, 48]`, or `[]` when nothing needs attention.

If the tracker cannot be reached, write nothing and return nothing.
