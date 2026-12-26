Something waits on a human: flag the root ticket `rootRef` (`owner/repo#n`).

- `wayfinder` false: add the label `ready-for-human` (`gh issue edit <n> -R <owner/repo> --add-label ready-for-human`) and return `flag`: `label`.
- `wayfinder` true: the ticket takes no triage label. Comment `Waiting on human: …` on it, summing up `waiting.md` in one line per item, and return `flag`: `comment`.

Return `event`: `flagged`.
