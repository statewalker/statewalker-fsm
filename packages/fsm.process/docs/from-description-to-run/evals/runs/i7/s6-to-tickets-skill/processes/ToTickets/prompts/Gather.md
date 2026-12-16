Gather the work to break into tickets.

- `context` is the conversation so far: the plan, spec or discussion. Work from it.
- When `reference` is given, fetch it and read its full body and comments:
  - an issue number (`#7` or `7`) is on the issue tracker: run `<trackerPath>/tracker.sh view <n>` (Bash);
    set `parentIssue` to that number (a number, without `#`);
  - otherwise it is a spec path inside the codebase at `repo`: read `<repo>/<reference>`.
- When the reference cannot be read (no such issue, no such file, no `repo` or `trackerPath` to read it
  from), or there is neither a `context` nor a `reference`, write nothing and stop: the run fails.

Write `gathered.md` with exactly these two sections (more text under them is fine):

```
## Goal
<one paragraph: what the work achieves, for whom>

## Requirements
- <one requirement or constraint per line, including those from the reference's comments>
```

Set `feature` to a short kebab-case slug naming the feature (`ledger-export`), lowercase letters,
digits and hyphens only.
