Write the approved `tickets` as files in the folder `repository`: one file per ticket, never a single combined file, blockers first (by `number`). Read the variables with `read_data`. Publish exactly these tickets, with their approved content.

Each file is `<repository>/.scratch/<featureSlug>/issues/<NN>-<slug>.md`: `<NN>` is the ticket's number in two digits (`01`), `<slug>` its title in lower case with hyphens. Look first whether the file is already there from an earlier visit: then only complete it if needed, never write a second one. Its content:

```
# <NN>: <title>

**What to build:** <delivers>

**Blocked by:** <the numbers and titles of the tickets in blockedBy, or "None (can start immediately)">

**Status:** ready-for-agent

- [ ] <acceptance criterion>
- [ ] <acceptance criterion>
```

Add no file paths or code snippets of your own; keep a prototype's snippet that `delivers` holds. Change nothing else in the repository.

Stop at the first ticket that cannot be written; leave those already written in place.

Return:
- the variable `publication`: one entry per ticket of `tickets`, written or not:
  `{ "number", "title", "published", "location", "edges", "label", "subIssue" }`. For a file you wrote and read back: `published` true, `location` its path from the repository's root (`.scratch/…`), `edges` `"text"`, `label` `"ready-for-agent"` (its status), `subIssue` false. For one not written: `published` false, `location`, `edges` and `label` empty, `subIssue` false;
- the event `published` when every ticket is written, else `publishingStopped` with the variable `stopReason`: one sentence saying why.
