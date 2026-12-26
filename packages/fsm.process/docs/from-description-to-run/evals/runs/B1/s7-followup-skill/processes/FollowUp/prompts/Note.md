Decide whether the issues can hold what is left. Read `docs/process/handoffs.md` under `projectRoot`, section "When to write a note", and `results.json` with `progress.md`. Write a handoff note only when the issues can't hold what is left.

- When they can: return `event` `noteNotNeeded` and write nothing.
- When they cannot: write `handoff.md`, keeping it to what the next session needs to continue. Link what the pull requests and issues already say instead of repeating it. It has these four headings:

```markdown
## Issues
<a table: issue, pull request, release>
## Gate findings fixed before merging
<from `fixed` in results.json; "None." when empty>
## Issues filed along the way
<every one, from `filed` in results.json; "None." when empty>
## Waiting on human
<the numbered list, from `waiting` in results.json; "None." when empty>
```

Then return `event` `noteWritten` and `notePath`: where it belongs in the checkout at `projectRoot`, in its subject's `handoffs/` folder (`<subject>/handoffs/<name>.md`). Do not commit it here.
