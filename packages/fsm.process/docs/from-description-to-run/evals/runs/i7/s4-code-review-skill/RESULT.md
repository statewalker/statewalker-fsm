# RESULT — s4 code-review skill → CodeReview process library

Library: `processes/CodeReview` (root), `processes/StandardsReview`, `processes/SpecReview` (the two parallel sub-agents). Mapping: `MAPPING.md`.

## Scripted run (`logs/check/summary.txt`)

```
PASS       ask-tracker-and-fixed-point (reported)
PASS       bad-ref (notPinned)
PASS       empty-diff (notPinned)
PASS       fixed-point-declined (notPinned)
PASS       issue-spec (reported)
PASS       repo-missing (failed)
PASS       spec-answered (reported)
PASS       spec-child-failed (childFailed)
PASS       spec-declined (reported)
PASS       spec-none (reported)
PASS       spec-path-param (reported)
PASS       spec-wrong-path-twice (reported)
PASS       standards-too-long (reported)
PASS       tracker-declined (notConfigured)
```

14/14 PASS, no AMBIGUOUS, no NOTE.

| Path | What it shows |
| --- | --- |
| issue-spec | the main route: spec from issue #12 via the tracker doc, both sub-agents, `review.md` with both headings and the summary line (`vars.summary`) |
| ask-tracker-and-fixed-point | tracker and fixed point missing → both asked; the tracker form carries the `/setup-matt-pocock-skills` notice |
| tracker-declined | `notConfigured` end |
| fixed-point-declined / bad-ref / empty-diff | the three routes into `notPinned` (`pinStatus` declined / badRef / emptyDiff), no sub-agent spawned |
| repo-missing | `Pin` agent fails (repository missing) → `failed` |
| spec-path-param | spec from the `specPath` argument, no ask |
| spec-answered | AskSpec "path" with no path (`unusable`, asked again) → path given → found |
| spec-wrong-path-twice | the person-driven loop repeated with unchanged data (same missing path twice), then "none" |
| spec-none / spec-declined | no spec: Spec sub-agent skipped, "No spec available" in the report |
| standards-too-long | the sub-agent check loop: report over 400 words once → sent back → reviewed |
| spec-child-failed | the bound: a 60-requirement spec keeps the Spec report over 400 words 3 times → child `failed` → `childFailed` |

## Real agent (`logs/check/summary-claude.txt`)

```
PASS       real-issue-spec (reported)
```

Path `paths/real-issue-spec.json` (fixed point `main`, tracker given), 54 s, five claude agent jobs. No loop was taken (no rejection reason to quote). What the files showed, against MAPPING's outcomes:

- `Pin`: `pinStatus` ok, `diffCommand` `git diff main...HEAD`, the three commits: same as the stand-in.
- `FindSpec`: `specSource` issue, `specRef` `#12`, `spec.md` = the issue body fetched through `TRACKER.md`: same as the stand-in.
- `FindStandards`: `["CONTRIBUTING.md", "docs/STYLE.md"]` (CONTRIBUTING.md on the list as the source requires): same as the stand-in.
- Standards report: 5 hard violations citing file + rule (CONTRIBUTING.md and docs/STYLE.md), 2 smells labelled "possible …, Judgement call"; the repo's STYLE.md naming rule replaced the baseline's Mysterious Name for `doIt` (the "repo overrides" rule, applied without being forced). Stand-in: 3 violations + 2 smells; the real reviewer also found the missing JSDoc on `doIt` and a Mysterious Name on `n`.
- Spec report: quotes the spec line for each finding; finds `remaining()` missing, the boolean return instead of `RateLimitError`, and scope creep (retry wrapper, log timestamps, console.log). It kept to the spec axis.
- `review.md`: `## Standards`, `## Spec`, unmerged, and a summary line per axis with no cross-axis winner. Both reports under 400 words, so the send-back loop was not needed.

Where the real agent went another way than the stand-in: only in the number and wording of findings (7 + 5 against 5 + 3); route, end and every pinned value were the same.

## Effort

- validate runs (explicit): 4 (`logs/01`, `02`, `03`, `06`); the only failures were the expected P1 gate (step 2) and one P3 false positive (LOG.md FRICTION).
- check.sh runs: 4 (3 scripted: `logs/04`, `05`, `07`, all 14/14 PASS; 1 real: `logs/08`).

## Outside resources and fakes

| Resource | Parameter | Fake |
| --- | --- | --- |
| the git repository under review | `repo` | `fixtures/repo`, built by `fixtures/setup.sh` from `processes/CodeReview/scripted/repo.json` (fixed dates, so stable SHAs): `main` + branch `feature/throttle` with tags `v1`, `v2`; CONTRIBUTING.md, docs/STYLE.md, specs under `notes/` |
| the issue tracker + tracker doc | `tracker` (doc path) | `fixtures/tracker/TRACKER.md` + `issues/12.md`, from `scripted/tracker.json` |
| a spec path passed as an argument | `specPath` | files in the fake repo (`notes/limiter-requirements.md`, `notes/full-api-spec.md`) |
| `/setup-matt-pocock-skills` (another skill) | — | named in the AskTracker form message only; the user runs it |

## Untested routes

- `timedOut` of each agent leaf (20 min): unrouted, so it becomes `failed`, which the source does not distinguish.
- `FindSpec` / `FindStandards` `failed` (agent result outside the outcome, or tracker unreadable): no honest input makes them fail once the repository resolved; they lead to the same root `failed` end that `repo-missing` tests.
- The Standards sub-agent exhausting its 3 tries: same `childFailed` place as `spec-child-failed`.
- The send-back loops are taken by stand-ins only (a too-long report); the real agent kept under 400 words.

## Where the source was ambiguous, and what I decided

1. **The tracker** ("should have been provided … if not, tell the user to run /setup-matt-pocock-skills"): a start parameter `tracker`; when missing, a form with that notice asks for it; a decline ends `notConfigured` (patterns.md, "A notice").
2. **Declining the fixed-point form**: ends `notPinned` with `pinStatus: "declined"`, beside bad ref / empty diff ("should fail here").
3. **Declining the spec question**: treated as "there isn't one": the Spec axis is skipped, "no spec available" is reported, `specStatus: "declined"`. The source's only no-spec outcome is to skip, so no new end.
4. **A spec path the user gives that does not exist**: searched again by `FindSpec`; not found → asked again with "<path> was not found" (asked until given).
5. **"Under 400 words"**: enforced by the child triggers, plus the brief's (a)/(b)/(c) parts as fixed headings; a bounded loop (3 tries) then `failed`.
6. **A failed sub-agent**: the source says nothing; the parent ends `childFailed` (no partial report).
7. **"Start every sub-agent with a fresh context"**: each axis is its own child process with its own agent, so its context is fresh by construction.
8. **"Present … verbatim or lightly cleaned"**: copied verbatim under `## Standards` / `## Spec`; the summary line is code over each child's `findingCount` and `worst`.
9. **"Why two axes"**: explanation only, out of scope.
