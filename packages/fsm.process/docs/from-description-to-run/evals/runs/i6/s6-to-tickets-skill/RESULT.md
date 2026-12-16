# RESULT: ToTickets (from the to-tickets skill)

## Scripted run (`check.sh <work>`, logs/check/summary.txt)

```
PASS       ask-tracker-unusable (published)
PASS       gather-failed (failed)
PASS       local-csv (published)
PASS       not-configured (notConfigured)
PASS       quiz-cancel (cancelled)
PASS       revise-merge (published)
PASS       revise-same-twice (published)
PASS       tangled-limit (failed)
PASS       tangled-once (published)
PASS       tracker-issue (published)
PASS       wide-refactor (published)
```

There were no AMBIGUOUS or VACUOUS lines.

## Real agent (`check.sh <work> claude real-tracker-revise`, logs/check/summary-claude.txt)

`PASS real-tracker-revise (published)`. The route was Configure → Gather → Scope:explore → Explore → Draft → CheckEdges:ordered → Quiz:revise → Draft → CheckEdges:ordered → Quiz:approve → PublishRoute:remote → PublishTracker.

- The loop was taken because the person asked for it ("Merge the last two tickets into one."). The real agent's second breakdown has 2 tickets: a prefactor (split entry query from formatter) and a CSV slice blocked by 1, which holds the period picker and the background job.
- Explore wrote the three sections. The glossary has "avoid: account", it lists ADR 0003 and ADR 0004, and Prefactoring names the split asked for in the spec in `repo` (the agent found the spec even though the reference was issue #12).
- PublishTracker created `issues/13.json` and `issues/14.json`. Both have `parent: 12` and the label `ready-for-agent`, and 14 has a native `blockedBy: [13]`. The bodies have Parent / What to build / Acceptance criteria and no Blocked by section, as the template says when the edges are native. `issues/12.json` (the parent) is byte-identical to the fake.
- Where the real agent differed from the stand-in:
  - Its tickets are richer: tests, integer-cent formatting from ADR 0004, and an invalid period.
  - It merged differently. The stand-in merges the last two of its 3 tickets. The real agent's first draft is not kept (breakdown.md is overwritten each round), so how many tickets it had before the merge is unknown.
- CheckEdges was never sent back with real input, as expected: the edges were consistent each time. The tangled loop is taken only by the stand-in (paths tangled-once and tangled-limit), on specs written to push it.

## Effort

- Validate runs: 2. The first was on the chart alone and gave only P1 errors; the second gave `valid:` with no warnings.
- check.sh runs: 2 (1 scripted, all PASS on the first try; 1 with the real agent).

## Outside resources and their fakes

| Resource | Parameter | Fake |
| --- | --- | --- |
| Codebase (glossary, ADRs, specs) | `repo` | `fixtures/repo/`, written by `fixtures/setup.sh` from `processes/ToTickets/scripted/fake.json` |
| Issue tracker (GitHub/Linear) | `tracker`, `trackerLocation` | `fixtures/tracker/`: one JSON per issue, with a README stating the operations (create, native `blockedBy`, `parent` sub-issue, labels) |
| Tracker setup skill `/setup-matt-pocock-skills` | none | Not run. It is named in the AskTracker notice, and its result is the parameters `tracker`, `trackerLocation` and `readyLabel` |
| The conversation | `context` | Text in the path's params |

## Untested

- `Draft:timedOut`, and the `failed` exits of Explore, Draft and PublishTracker. No honest input makes these fail: Explore with a readable repo, Draft with a gathered context, and PublishTracker with a reachable tracker. Each one goes to the same `failed` end that gather-failed and tangled-limit already cover.

## Ambiguities in the source and what I decided

- **"tracker and triage label vocabulary should have been provided"**: they are start parameters. When they are missing, a form (AskTracker) carries the notice to run /setup-matt-pocock-skills. Declining it ends at `notConfigured`. A real tracker given without a location is asked again (`unusable`).
- **Quiz declined**: the source names no end for it, so it ends at a new `cancelled` end.
- **"numbered … blockers first"**: I added CheckEdges (an engine step) for this. It checks that every blocker exists and has a lower number, that prefactoring comes first, that each migrate batch is blocked by the expand, and that contract/integrate are blocked by every batch. A problem sends the draft back; after 3 tries the run fails.
- **"Explore the codebase (optional)" / "if you have not already"**: the process explores exactly when a `repo` is given.
- **Local publishing**: the files are written from the approved tickets by code (PublishLocal) under the run's `.scratch/<slug>/issues/`, with the label as `Status`.
- **A reference that is an issue number or URL**: `#<id>` on the tracker. Anything else is a spec path relative to `repo`. URLs are not modelled.
- **"Work the frontier"**: treated as the order of publishing (blockers first), not as a separate step.
- **`disable-model-invocation`**: out of scope.
