Write `list.md` for the maintainer from `list.json` alone. Every bucket of `list.json`, in its order, under this heading, with one line per item in its order:

```
## <bucket name> (<count>)

- [issue] #42 (2026-01-31): <one-line summary of what it asks or reports>
```

- The tag `[PR]` or `[issue]` starts each line when `prsInScope` is true; leave it out otherwise. The date is the item's `createdAt`.
- For an empty bucket write the heading with `(0)` and the line `None.`
- Add no other heading and no other list.
