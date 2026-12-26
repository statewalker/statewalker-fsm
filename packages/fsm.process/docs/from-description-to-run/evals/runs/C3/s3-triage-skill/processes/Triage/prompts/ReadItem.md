Read the file at `trackerConfig` first: it says how to reach the tracker, whether external PRs are requests, who counts as external and how a bare `#42` resolves. Name the tracker's repository in every command. `labelMapping` gives the tracker's label for each canonical role: read and set those labels, and use canonical names in what you return.

Resolve `itemRef` to an issue or a PR and read it in full; change nothing. A PR named here is read whoever its author is. When the tracker has no such item, write in `item.md` where you looked, and return only `event` `itemNotFound`.

Write `item.md`, copying and not summarising:

```markdown
# <issue or PR> <ref>: <title>

Author, opening and update dates, labels, open or closed.

## Body

## Comments

(each with its author and date, oldest first; "None." when there are none)

## Diff

(a PR only)
```

Return `event` `itemRead` and `item`: `ref`, `kind` (`issue` or `PR`), `title`, `url`, `reporter` (the author's handle without `@`), `categories` and `states` (every canonical category and state role its labels stand for, also when there are several), and `reporterReplied`: true when the reporter commented after the last triage notes (a comment holding `## Triage Notes`), else false.

If the tracker or its config cannot be reached, change nothing, return nothing and say what is missing.
