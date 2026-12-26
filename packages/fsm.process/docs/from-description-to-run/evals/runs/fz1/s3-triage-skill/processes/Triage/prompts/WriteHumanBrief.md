Read the input files and the variables with `read_data`; look into the code of `repository` for what they leave open (after an override there is no `context.json`: gather what you need from the item and the code). Only read the repository.

Write `comment.md`, a brief for the person who will take the item, or merge it when it is a PR. It has the structure of an agent brief: the guide `agentBriefGuide` (an absolute path, or relative to `repository`) when that file exists. When it does not:

```
<disclaimer>

## Human Brief

**Problem:** …

**Context and code paths:** …

**Acceptance criteria:**

- [ ] <something that can be checked>

**Verification:** <the commands or steps that show it is done>

**Why this can't be delegated:** <judgment calls, external access, design decisions or manual testing: which, and where>
```

- The first line is the variable `disclaimer`, exactly; then a blank line.
- When `direction.additions` is set, follow it, and quote it word for word where it fits.
- Post nothing: a later step posts the comment.
- With the guide too, the acceptance criteria are a list under the heading "Acceptance criteria", and the heading "Why this can't be delegated" is there.
- When `verification.json` has the result `confirmed`, name its `codePath` and how the claim was confirmed.
- Work in every decision of `rounds.json` and every answer of `notes.json`.
