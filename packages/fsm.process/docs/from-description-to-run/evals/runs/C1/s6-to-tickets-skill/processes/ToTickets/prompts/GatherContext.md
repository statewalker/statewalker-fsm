Collect what is to be broken into tickets. Read the variables with `read_data`.

1. Start from `conversation`, when given: it may hold a plan, a spec or a discussion.
2. When `reference` is given, fetch it and read its **full body and all its comments**:
   - a path: read the file, in the folder `repository` when it is relative;
   - an issue number, or the URL of an issue on the configured tracker: use the operations in the tracker doc (`tracker.doc`, a path in `repository`), naming `tracker.project` in every command (GitHub: `gh issue view <number> -R <project> --comments`);
   - another URL: fetch it.
   Only read: never change, close or comment on what you fetch.
3. Write `context.md` (read it first if it exists):

```
# Context

## Source

<the conversation and the reference's full body, complete; say which is which when both are given>

## Comments

<the reference's comments in full, or "None">
```

Return:
- the variable `sourceIssue`: the issue's identifier as the tracker writes it (`#12`, `ENG-12`) when the reference is an existing issue on the configured tracker, else an empty string;
- the event `gathered`.

When neither `conversation` nor `reference` is given, or a given reference cannot be read (even beside a conversation), write in `context.md` only a line `# Context` and one sentence saying so, and return the event `sourceUnavailable` with `unavailableReason`: one sentence naming what was missing or could not be read, and why. Do not work around an unreadable reference.
