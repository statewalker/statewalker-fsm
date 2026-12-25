List the items that are ready for an AFK agent to pick up: open items carrying the label the `labels` variable maps `ready-for-agent` to, oldest first.

Use `tracker <tracker> list --label <label>` (`<tracker>` is the `tracker` variable; it prints JSON). If the tracker cannot be read, write nothing.

Write `ready.md`:

```
# Ready for agents

Count: <n>

- #<number> <one-line summary>
```

Return the variable `readyItems`: a JSON array of the item numbers as strings of digits, in the order listed. When done, `ready.md` and `readyItems` exist.
