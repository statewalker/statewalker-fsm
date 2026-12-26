# RESULT: code-review skill as an FSM process library

Processes: `CodeReview` (root), `StandardsReview`, `SpecReview` (children, spawned at once by `CodeReview/Reviews`).

## Runs

`logs/check/summary.txt` (scripted, every path):

```
PASS ask-fixed-point (reported)      PASS bad-ref (unpinned)          PASS empty-diff (unpinned)
PASS fixed-point-declined (unpinned) PASS main (reported)             PASS no-spec (reported)
PASS repo-missing (failed)           PASS spec-answer (reported)      PASS spec-argument (reported)
PASS spec-declined (reported)        PASS spec-file (reported)        PASS spec-review-bound (childFailed)
PASS standards-bound (checkFailed)   PASS standards-review-bound (childFailed)   PASS unconfigured (unconfigured)
```

15/15 PASS, no AMBIGUOUS, no MAPPING.md line.

`logs/check/summary-claude-real-main.txt`: `PASS real-main (reported)`; all five agent states (`Pin`, `FindSpec`, `FindStandards`, `StandardsReview/Review`, `SpecReview/Review`) ran with claude. No "not run by a real agent here" line.

Counts: validate 7 runs by hand (3 saved: `logs/01`, `02`, `04`; 4 intermediate runs piped through grep, unsaved), plus one inside each check.sh run; check.sh 5 runs (`--mapping` once, scripted full twice, scripted `real-main` once, claude `real-main` once).

## The real agent (5b)

Path `real-main` (repository `shop`, fixed point `main`): the main chain. Every loop guards a rule no honest input breaks (a 40-hex SHA, CONTRIBUTING.md on the list, a smell marked as a judgement call, a quote from the spec), so no loop was forced (agents.md: then take the main chain). No loop taken.
- `Pin`: `pinStatus` ok, base `690d554…`, one commit, `diffCommand` `git -C <repo> diff main...HEAD`, branch `feature/discount`: as the stand-in.
- `FindSpec`: read the tracker doc, called `tracker show 12 -R <repo>` (the fake's `log.jsonl` has the one call), wrote `spec.md` as the tracker printed it; `specSource` issue, `specFrom` `#12`.
- `FindStandards`: `["CONTRIBUTING.md"]`, `checked` correct.
- Standards: the same three findings as the stand-in (two hard, citing CONTRIBUTING.md with the rule in quotes; one `possible Mysterious Name`), in another order; worst = the missing test (the stand-in picks the default export).
- Spec: the same two findings (missing expiry, unknown code not refused), worst = missing expiry, as the stand-in.
- `review.md` met the outcome: both headings, reports verbatim, the summary line. The summary line is long because `worst` copies a whole finding line (as the prompt asks). Nothing of the fake's mechanics (`.server/`) leaked into what the user is shown.

## Outside resources and their fakes

| resource | parameter | fake |
| --- | --- | --- |
| the repository under review | `repo` | `fixtures/repos/<case>` (8 cases: shop, cart, search, blog, legacy, lint, promo, empty), git repositories built by `fixtures/setup.sh` → `.server/build.mjs` from `processes/CodeReview/scripted/world.json` (fixed dates: fixed SHAs, kept in `world.json` `derived`). Read only: no origin. |
| the issue tracker | `trackerDoc` | `fixtures/docs/tracker.md` (the tracker doc, a linked document the source does not give: written from what the source says of it) and `fixtures/bin/tracker` → `.server/tracker.mjs` (`tracker show <n> -R <repo>`, refuses a call with no `-R`, logs to `.server/log.jsonl`, issues in `.server/issues/`) |
| the spec files | (in the repository) | `notes/cart-spec.md`, `specs/search.md`, `.scratch/lint.md`, `drafts/blog-plan.md` in the fakes |
| `/setup-matt-pocock-skills` | — | not run: the `unconfigured` end tells the user to run it (`todo`) |

## Ambiguities and decisions

1. **The tracker not provided** ("If not, tell the user to run `/setup-matt-pocock-skills`"): read as a setup the source asks first → decision `Tracker`, end `unconfigured`, `todo` naming the command. The other reading (people.md: "a value one option uses: go on without that option", the tracker only serving spec alternative 1) would review without issue lookup; not chosen, since the source puts the setup before the process.
2. **The fixed-point form declined**: the source names no end for it; sent to the source's non-success end for "no diff to review", shared with a bad ref and an empty diff: `unpinned`, `status` `declined` / `badRef` / `emptyDiff` (one end, several causes).
3. **The spec form declined**: a form asking for something the work can do without → on without a spec, `specStatus` "no spec available", `status` declined (path `spec-declined`).
4. **The user's spec path** (alternative 4): an answer feeding an earlier step goes back to it: `AskSpec` `pathGiven` → `FindSpec` with `userSpecPath`; a path not found goes back to `AskSpec` with the reason naming it (asked until given, path `spec-answer`).
5. **The worst issue within each axis** is picked by that axis' sub-agent (`worst`), not the aggregating agent: keeps `Aggregate` code, which cannot merge or rerank. The count is code (lines starting `- `).
6. **"verbatim or lightly cleaned"**: verbatim.
7. **"in the foreground"**: the source's runtime; out of scope (the parent leaf waits on both children).
8. **No timeouts**: the source gives none; agents fail only by the engine's own rules. No `timedOut` routes.
9. **Order of the spec search**: the source's order, "issue, then the path passed, then a file under docs/, specs/, .scratch/", is kept as written although a passed path coming second is surprising (a commit with an issue ref wins over an explicit argument).
10. **"When CODING_STANDARDS.md or CONTRIBUTING.md exists"**: read at the repository root; checked through the evidence `checked` the agent returns (a fact only the repository shows).
11. **Roles**: `user`, `reviewer` (the skill's agent), `standardsReviewer`, `specReviewer` (the source names the sub-agents apart). `unusable` events are the check's (assumed sender), not the user's.
12. **A sub-agent failing**: `childFailed` end; the other axis' report is not kept (the source says nothing of a partial report).

## Checks, loops and their paths

- Root agent checks share one helper `bounded` (`Pin`, `FindSpec`, `FindStandards`): one bound path, `standards-bound`; `FindStandards` wrong once on `spec-file`. Wrong-once of `Pin` and `FindSpec`: untested (no honest input; over three checks, agents.md).
- `StandardsReview/Review`: wrong once on `spec-file`, bound on `standards-review-bound` (→ `GiveUp` → `childFailed`).
- `SpecReview/Review`: wrong once on `spec-argument`, bound on `spec-review-bound`.
- `failed`: `Pin` on `repo-missing`; `FindSpec`, `FindStandards` failing: no path (nothing honest makes them fail once `Pin` read the repository). A child's `failed` (an agent's own failure) leads to the same `childFailed` route as the bound paths.
- Untested by any check: that quoted hunks in the Standards report are in the diff (the trigger cannot read the repository); "under 400 words" and "skip anything tooling enforces" (soft rules, prompts only).
