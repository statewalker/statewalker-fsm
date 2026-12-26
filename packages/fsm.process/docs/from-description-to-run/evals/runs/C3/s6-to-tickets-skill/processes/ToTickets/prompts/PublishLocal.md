Write the approved `tickets` as local files in the code base at `codebase`: one file per ticket, never a single combined file, at `.scratch/<feature-slug>/issues/<NN>-<slug>.md`. `<feature-slug>` is a short kebab-case name of the work, `<slug>` one of the ticket's title, `<NN>` the ticket's number with two digits, from `01`.

**Never overwrite an earlier file.** When `.scratch/<feature-slug>/issues/` already holds files, take a new feature slug (for example with a `-2` suffix) and number from `01` there.

Write the tickets in their order, blockers first. Each file:

```
# <NN>: <Ticket title>

**What to build:** <the end-to-end behaviour this ticket makes work, from the user's perspective, not a layer-by-layer implementation list>

**Blocked by:** <the numbers and titles of the tickets that gate it, or "None (can start immediately)">

**Status:** ready-for-agent

- [ ] <each acceptance criterion>
```

Publish what was approved, adding nothing. Avoid specific file paths and code snippets, except a prototype's snippet the ticket already holds.

**The record.** Write `published.json` with `[]` before the first ticket, and again after each ticket, so that it is true at any moment: a JSON list, in ticket order, of

```
{ "number": 1, "title": "…", "ref": ".scratch/<feature-slug>/issues/01-<slug>.md", "blockedBy": ["<the ref of each blocker>"] }
```

Return the variable `event`: `published` when every ticket is written. When one cannot be written, stop there: leave the rest, delete and retry nothing, and return `publishingStopped` with `stopped`, one sentence saying what stopped it.

When you are sent back, the files are already written: write no ticket again, look at the folder, and correct `published.json` only.
