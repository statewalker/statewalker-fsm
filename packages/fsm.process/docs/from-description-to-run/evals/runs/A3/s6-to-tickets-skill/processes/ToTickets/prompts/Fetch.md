Fetch what the `reference` variable names and copy it in full to `source.md`.

- A number (`12`, `#12`) or an issue URL is an issue on the tracker `tracker`, project `trackerRepo`. Read it with its comments; the document at `trackerDoc`, when that is set, says how. On GitHub: `gh issue view <number> -R <trackerRepo> --json number,title,body,comments`. Name the project in every command. Only read: change nothing on the tracker.
- A path is a file: absolute, or relative to `repo`.
- Any other URL is a page: fetch it.

Write `source.md` in this shape:

```markdown
# <title>

## Body

<the full text, as it stands>

## Comments

<every comment, in order, with its author; "None." when there are none>
```

Return the variable `parent`: the bare issue number, in the form `#12`, when the reference is an issue on the tracker; an empty string for a file, a page or a reference you could not read.

Return the variable `event`: `fetched` once `source.md` is written. When the reference does not exist or cannot be read, write no `source.md`, return `unreadable`, and return `problem`: one or two sentences for the user saying what you looked up and why it could not be read.
