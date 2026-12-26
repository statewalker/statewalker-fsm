Answer the maintainer's `request` from the issue tracker. Run tracker commands only on the repository `repo` (`cd` there, and name the repository where the tool takes it: `gh … -R <owner/name>`, taken from the config). The tracker config is `trackerConfig` inside `repo`. Change nothing in the tracker or the repository.

`labels` gives the label string of each canonical role ("ready for agents" is `ready-for-agent`). Write `listing.md`:

```markdown
## Items

Count: <count>

- [issue] #<number>: <one-line summary>
```

Tag each line `[PR]` or `[issue]`, oldest first. With no item, the count is 0 and one line says so. Return `event`: `listed`.
