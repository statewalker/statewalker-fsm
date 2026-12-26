The user approved `tickets`. Write one file per ticket, blockers first (in the order of `n`), at
`<localTicketsRoot>/<featureSlug>/issues/<NN>-<slug>.md` inside the project (`codebase`), `NN` being
`n` on two digits (`01`, `02`, ...). Never one combined file. Change nothing else.

Each file:

```
# <NN>: <title>

**What to build:** <build>

**Blocked by:** <the numbers and titles of the blocking tickets, or "None (can start immediately)">

**Status:** <readyLabel>

- [ ] <criterion>
```

Use another status only when the user instructed it. Return `event`: `published` and `localFiles`: one
`{ n, path }` per ticket, the path as given above.
