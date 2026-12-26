Decide whether the next session needs a handoff note. Read `docs/process/handoffs.md` in the folder `docs`, "When to write a note", then `progress.md` (already posted on the root ticket) and `waiting.md`. A note is written only when the issues cannot hold what is left; without `handoffs.md`, use that sentence as the rule.

Return `noteReason`, one sentence saying why, and `event`:

- `noNoteNeeded`: the issues and pull requests hold everything. Write no file.
- `noteWritten`: write `handoff.md`, keeping to what the next session needs to continue and linking what the pull requests and issues already say. It holds:
  - the table of issue, pull request and release;
  - `## Gate findings fixed`: the findings fixed before merging (`fixes` in `reports`);
  - `## Issues filed`: every issue in `filed`;
  - `## Waiting on human`: the numbered list of `waiting.md`.

  Write "None." in a section with nothing to say. Do not commit it: the next step does.
