Answer the question in `request` (a later `Answer:` line in it clarifies it) from the issue tracker. Only read: no label, comment, close or edit.

The tracker's repository is the one `trackerConfig` names; when it names none, take it from `git -C <repository> remote get-url origin`. Name it in every command (`gh … -R <tracker repository>`): your folder is not a repository. When `issueTracker` names another tool, use its equivalents. A PR takes `gh pr …`, an issue `gh issue …`. `labelMapping` gives the tracker's label for each role: search by those labels. Raise the tool's default limit so that no matching item is left out. Include PRs only when `trackerConfig` puts external PRs in scope or the question asks for them.

Write `answer.md`:

```
<the answer, in a sentence or a few>

Items: <number of items listed below, 0 when the question asks for none or none matches>

- #<number> <title>
```

If the tracker cannot be reached, write nothing.
