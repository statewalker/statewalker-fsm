Gather the work that is to be broken into tickets.

- Work from `context`, whatever the conversation already holds.
- When `reference` is not empty, fetch it and read its **full body and comments**: a path is a file of the code base at `codebase` (or an absolute path); an issue number or URL is read with the tracker's own tool, as `tracker.doc` (a path in the code base) describes, naming `tracker.location` in every command (for GitHub: `gh issue view <number> -R <tracker.location> --json title,body,comments`); any other URL is fetched.
- Only read: never change, comment on or close an issue.

Write `work.md`:

```
## Work

<what is to be built, in full: every requirement and decision the sources hold, nothing added>

## Source

<the reference exactly as given, or "conversation">

<its full body, then each comment with its author>
```

Keep a prototype's snippet when it encodes a decision (a state machine, a schema, a type shape), and note that it came from a prototype.

Return the variable `parentIssue`: the issue's identifier (such as `#12`) when the reference is an existing issue on the configured `tracker`, an empty string otherwise (a file, another URL, a local tracker).

Return the variable `event`: `gathered` when `work.md` holds work to break up. When the reference cannot be read, or neither the context nor the reference holds any work, write in `work.md` only a `## Source` section naming what you tried and what came back, return `sourceUnusable`, and in `problem` one sentence telling the user what is wrong. Never pass on a source you could not read, even when the context holds something.
