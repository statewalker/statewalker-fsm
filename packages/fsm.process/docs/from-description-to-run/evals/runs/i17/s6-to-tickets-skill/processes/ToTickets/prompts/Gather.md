Read the variables `request`, `reference`, `tracker` and `trackerRepo` with `read_data`.

`request` is what the user asked, in their words. `reference`, when given, is one of:
- an issue: a number (`12`, `#12`) or an issue URL. Fetch it with `gh issue view <number> -R <trackerRepo> --comments` and read its full body and every comment;
- a path to a spec file: read the whole file.

Write `context.md` (read it first if it exists: `Write` refuses to replace a file it has not read):

```
## Request

<the request, as given>

## Reference

<the reference's full body, as fetched; or the word none when no reference was given>

## Comments

<only for an issue: each comment, its author first; leave this heading out for a spec or no reference>
```

Return the variable `sourceIssue`: the issue's number as bare digits (`12`) when the reference is an issue, else an empty string.

If the reference cannot be fetched or read (no such file, no such issue, no such repository), write nothing and return nothing.
