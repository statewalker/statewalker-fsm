# RESULT: to-tickets skill → `ToTickets`

## Scripted runs (`check.sh <work>`, logs/check/summary.txt)

```
PASS       draft-fixed-once (published)
PASS       draft-limit (failed)
PASS       local-approve (published)
PASS       plan-asked (published)
PASS       plan-decline (cancelled)
PASS       quiz-decline (cancelled)
PASS       quiz-unclear (published)
PASS       reference-missing (failed)
PASS       revise-same (published)
PASS       revise-split (published)
PASS       tracker-asked (published)
PASS       tracker-declined (notConfigured)
PASS       tracker-issue (published)
```

13/13 PASS, no AMBIGUOUS.

## Real agent (`check.sh <work> claude real-tracker-issue`, logs/check/summary-claude.txt)

```
PASS       real-tracker-issue (published)
```

Path: tracker `github` (the fake tracker), reference `#1`, no plan; the user revises once ("Too coarse: naming the CSV file after the account and the period should be its own slice."), then approves.

- Route: CheckTracker → CheckInput → Gather → Explore → Draft → Quiz `revise` → Draft → Quiz `approved` → RouteTracker `remote` → PublishIssues `published`.
- `context.md`: issue #1's full body and both comments (ana's date-range filter, ben's integer cents).
- `exploration.md`: Glossary (Account, Entry "never a transaction", Statement, Period), ADRs 0001 and 0002 with what they require, four prefactoring opportunities.
- Draft round 1: 6 tickets (4 prefactors, 2 slices). Round 2 kept them and split the file naming into its own slice (7 tickets, `Choose the period` now blocked by 5 and 6). The reason for the loop came from the user's feedback, which the real agent followed exactly.
- The Draft check never sent work back: the real agent's breakdown passed the first time. The `draft-fixed-once` and `draft-limit` stand-in paths test that loop.
- Tracker (`fixtures/tracker/log.jsonl` in the run's copy): 7 `create` operations, all with `parent: 1`, label `ready-for-agent`, and native blocked-by links matching the tickets. There were no operations on #1, which is still `open` and unchanged. The issue bodies have no "Blocked by" section (native links were used instead) and no file paths.
- Where the real agent differed from the stand-in: it found 4 prefactors and named tickets in the glossary's terms (stand-in: 1 prefactor). The structure was the same.

## Attempts

- `validate`: 2 direct runs (#1: only P1, as step 2 expects; #2: `valid:`). check.sh validated 2 more times.
- `check.sh`: 2 runs (1 scripted, 13/13 at once; 1 real-agent).

## Outside resources and their fakes

| Resource | Parameter | Fake |
| --- | --- | --- |
| The codebase (glossary, ADRs, spec, code) | `repo` | `fixtures/repo`, a git repo built by `fixtures/setup.sh` from `scripted/fake.json` |
| The issue tracker (issues, comments, native blocked-by, labels, sub-issues) | `trackerDir` | `fixtures/tracker/tracker.mjs` (CLI) + `issues/<n>.json`, issue #1 built from `scripted/fake.json`; every change is logged to `log.jsonl` |
| The referenced spec / issue | `reference` | `docs/specs/csv-export.md` in the repo, issue `#1` on the tracker |
| The tracker configuration from `/setup-matt-pocock-skills` | `tracker`, `readyLabel` | start parameters |

The stand-ins cannot change the fake tracker, because their `call.files` is the agent's own folder. Publishing to the tracker (sub-issues, links, label, parent left untouched) is therefore checked only by the real run. The scripted `tracker-issue` path checks the `issues` mapping and `parentIssue`.

## Ambiguities and decisions

- **"tracker … should have been provided; if not, tell the user to run /setup"**: a start parameter `tracker`, a data decision, and a form whose message carries the notice. If the user declines, the run ends at `notConfigured`.
- **"Work from whatever is already in the conversation context"**: the conversation is the `plan` parameter. When neither `plan` nor `reference` is given, `AskPlan` asks for one (an engine row). The source names no end for nothing to break down, so a decline ends at `cancelled` with `status: "noPlan"`.
- **The Quiz decline**: the source names no end other than success, so it goes to a new `cancelled` end with `status: "withdrawn"`. The declines of AskPlan and Quiz share that end, and `quiz-decline` / `plan-decline` both test it.
- **"Explore the codebase (optional)"**: optional "if you have not already explored". A run never has, so `Explore` always runs.
- **"Iterate until the user approves"**: an unbounded loop driven by the person. "Revise" without saying what to change is asked again (`unclear`).
- **Check implied by blocking edges and "dependency order"**: blockers have lower numbers, so there is no cycle; prefactors come first; expand → migrate → contract/integrate. Failures are sent back to Draft, at most 3 tries, then `failed`.
- **"Work the frontier"**: treated as the publish order (blockers first), not as a step.
- **The `ready-for-agent` label "unless instructed otherwise"**: the `readyLabel` parameter. It is also used as the local template's Status.
- **Local publish**: done by a code state (`WriteFiles`) from the approved tickets. The files go under `.scratch/<featureSlug>/issues/NN-<slug>.md` in the run's files.
- **Real tracker**: done by agent work (`PublishIssues`) through the tracker's CLI. If an issue is missing from `issues`, the run fails rather than being sent back, because a second publish could duplicate issues.
- **Untested routes**:
  - Gather, Explore and PublishIssues checks that go to `failed`. These lead to the same root end as the tested `failed` paths (`reference-missing`, `draft-limit`).
  - The PublishIssues stand-in throwing on `trackerDir` ending `/missing`.
  - Every agent's `timedOut` route.
- **Out of scope**: the `disable-model-invocation` front matter.
