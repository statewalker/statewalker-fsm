The issue tracker is the folder named by `tracker` (`config.json`, `items/<n>.json`); `labels` maps canonical roles to the tracker's label strings. List the open items whose labels include the `ready-for-agent` role, oldest first, tagging each `[issue]` or `[PR]`. Write `ready.md` in this shape:

```
## Ready for agents (<n>)
- [issue] #53 (2026-10-01) <title>
```

Set `readyCount` to n (a number). If the tracker cannot be read, write nothing.
