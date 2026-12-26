Read the variables `reference`, `request` and `trackerRepo` with `read_data`. `reference` is what the user passed as the argument: a spec path, an issue number (`#12`) or a URL.

Fetch it and read its full body and comments:
- a path: read the file;
- an issue number: `gh issue view <number> -R <trackerRepo> --comments` (always name the repository with `-R`);
- a URL: fetch it.

Write `context.md` (read it first if it exists: `Write` refuses to replace a file it has not read):

```
## Body

<the reference's full body, as it reads>

## Comments

<each comment, one bullet per comment, author first when shown>
```

`## Comments` is required for an issue (write `- none` when it has none); leave it out for a file or a page without comments. Copy what the reference says; do not add your own plan.

If the reference cannot be found or read, write nothing.
