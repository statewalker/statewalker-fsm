Gather everything the tickets will be cut from.

1. Start from the `request` variable: it is the conversation so far.
2. When `reference` is not empty, fetch it and read its full body and all its comments: a file with `Read`, a URL with `WebFetch`, an issue as the tracker's document, `setup.tracker`, says. Only read: change nothing outside your folder.
3. When `sourceAnswer` is given, it replaces `reference`, by its `choice`: `another reference` (fetch the one in its `text`), `the content itself` (its `text` is the content), `the conversation alone` (use `request` only).

When a reference you have to fetch cannot be read, do not go on without it: write no file, return `event` `unreadable`, `sourceIssue` as an empty string and `problem`, one or two sentences saying what could not be read and why.

Otherwise write `context.md` (read it first if it exists), on every visit, with exactly these sections:

```
## Plan
<the plan, spec or idea to break down: nothing of it left out>

## Reference
<the reference as the user passed it, then its full body; "None." when there is none>

## Comments
<every comment of the reference, with its author; "None." when there are none>
```

Do not turn guesses into facts: mark an assumption as one. Then return `event` `gathered` and `sourceIssue`: when what you read is an existing issue of the tracker, its identifier exactly as the tracker writes it (such as `#12`), else an empty string.
