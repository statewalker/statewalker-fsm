Draft a blameless postmortem of this incident in `postmortem.md`, from the `alert` variable,
the file `diagnosis.md` (read it) and the engineer's mitigation notes in the `mitigation` variable.

Use exactly these Markdown sections, in this order:

```
# Postmortem: <short title>
## Summary
## Alert
## Cause
## Impact
## Mitigation
## Follow-up
```

`## Alert` quotes the alert; `## Cause` and `## Impact` come from diagnosis.md (cause, affected
services, the severity); `## Mitigation` gives what the engineer did, from the notes; `## Follow-up`
lists at least one action to keep it from happening again. Do not invent facts the inputs do not
give: write "unknown" instead.

If `diagnosis.md` is missing or unreadable, write nothing.
