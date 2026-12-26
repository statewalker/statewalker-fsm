Read the variable `sourceRef`: a path, an issue number or a URL.

1. Find it: a path is a file (a relative one belongs to the folder `repository` names); an issue number or URL is an issue of the tracker `trackerDoc` describes, read with the operation it gives; any other URL is fetched.
2. Read all of it: the full body and every comment. Do not summarise, shorten or judge it.
3. Write `source.md`:

```
## Body

<the full body, as it is>

## Comments

<every comment, in order, with its author; "None." when there are none>
```

Change nothing in the tracker or the repository.

Return the variables:
- `event`: `fetched`, or `unreadable` when the reference is missing, refused or empty (then write no `source.md`);
- `parent`: when the reference is an issue, its identifier as the tracker names it (`#12`), else an empty text;
- `fetchProblem`: only when `unreadable`, one sentence saying what you tried and why it failed, without a final period.
