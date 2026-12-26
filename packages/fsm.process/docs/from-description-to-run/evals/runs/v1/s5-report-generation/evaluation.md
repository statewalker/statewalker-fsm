# Evaluation: v1 / s5-report-generation (Formalize v1, ended `formalized`)

The work folder was copied to `eval/s5-report-generation/{a,b,c}`, without `logs/check` and `.home`. Copies `a` and `b` were checked with frozen-v1's CLI and a copy of its `check.sh`, one after the other.

## Rerun

```
validate: ok; build: ok
routes: ok (TechnicalReport 25 pairs, 11 covering routes; WriteSection 13 pairs, 6 covering routes; 6 ms)
cases: ok (11 table leaves, 3801 cases, 11 from cases.json; 194 ms)
  paths-needed: 16 crossings, 15 covered, 1 no path checks; keep 5 of 10 paths: accepted-as-is, outline-repeat, real-changes, real-happy, report-repeat
  NEEDED      TechnicalReport: parameter maxFixRounds of WriteSection (WriteSections → WriteSection/ReviewSection): no path checks it where it is used
PASS       accepted-as-is (approved)
PASS       assembly-never-right (checkFailed)
PASS       cancel-at-brief (abandoned)
PASS       happy (approved)
PASS       outline-never-right (checkFailed)
PASS       outline-repeat (approved)
PASS       report-repeat (approved)
PASS       review-fix (approved)
  unproved  TechnicalReport: 10 of 25 pair(s) no path's trace takes, each on a covering route: Brief:reask, …, Outlining/ApproveOutline:abandoned, …, ApproveReport:abandoned, ApproveReport:reask
  unproved  WriteSection: 7 of 13 pair(s) …
```

- Copy `b` gives the same lines, timings aside. All 8 `*.trace.json` are equal between `a` and `b` once times and ids are dropped.
- There is no `AMBIGUOUS` line.
- `check.sh --mapping` gives `MAPPING.md: ok`.

**The repository's new `check.sh --static`, run on copy `c`:**

```
static: ok, 1 warning(s) (2 processes, 15/15 states reached, 10 ends witnessed; 11 table leaves, 3801 cases; 24 reads checked)
warn  RULE  AGENT EVENT   WriteSection/ReviewSection: its `event` enum lists "acceptedAsIs", which no rule its transitions need accepts as a claim …
```

- It agrees with my rerun: no errors.
- Its one warning is real but minor. `acceptedAsIs` is taken on the agent's claim `sendBack` once `fixRounds >= maxFixRounds`. An agent that itself returns `acceptedAsIs` is sent back as malformed.
- It does not see the two cancel ends left unrun, nor the `maxFixRounds` crossing. Those come from the snapshot's `paths-needed` layer and from the trace replay.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate: ok; build: ok`. Strict is clean too (the static check's validate passes). |
| C2 | 2 | All 8 scripted paths pass in both copies. **Covered:** `happy`; outline sent back (`outline-repeat`, two send-backs, `visits {Outline: 3}`); one fix round (`review-fix`); accepted as-is after the bound (`accepted-as-is`); final changes to named sections, re-spawning only them (`report-repeat`, `children {WriteSection: 4}`); `abandoned` (`cancel-at-brief`). **Lost:** the two cancels the source names, at the outline and at the final approval, are not run. They are only on covering routes (`ApproveOutline:abandoned`, `ApproveReport:abandoned` unproved). "A section that needs two fix rounds" runs only with `params.maxFixRounds: 1`, never at the source's 2: `NEEDED … maxFixRounds … no path checks it`. |
| C3 | 3 | MAPPING.md traces every source sentence. Brief, Outline↔ApproveOutline, the per-section children, Draft↔Review bounded at `maxFixRounds` = 2 with notes kept, JoinSections (code), Assemble (agent intro and conclusion), ComposeReport with the notes appendix, ApproveReport with approve, changes or cancel. The brief's decline → `abandoned` is the expert's `states:decline:Brief`. Nothing is invented; `residue.json` is empty. |
| C4 | 3 | `asks` for the people and CEL decisions. `spawn` `forEach` over `vars.outline.sections`, keyed `"section-" + item.id + "-v" + string(state.visit)`, with `skipIf` on the unnamed sections. Hand-back through shared `sections/<id>.md` and `.notes.md`. `write` for joining and composing (no copying agent). Agent states have `Read`/`Write`. Hierarchy: `Outlining` (cell `outlineComments`) and `Assembly` are composites with outcomes and outputs. `WriteSection` declares every parameter, so the review prompt shows the values (quoted below). Tiers: Outline, Assemble, DraftSection and ReviewSection are all normal/medium, inherited from the roots; that fits writing and judging. No vendor `agent.model`. |
| C5 | 3 | Imperative descriptions, checkable outcomes ("outline.json holds a title and one section per question …"), and one fact per event. Every expert answer is honoured (below). |
| C6 | 3 | No code beyond the scripted stand-ins. Loops without a person are bounded: Draft↔Review by `maxFixRounds`; agent `revise` by `rounds.max: 3`. |
| C7 | 3 | Same summary and the same traces in both copies. |
| C8 | 3 | `formalized` in 1120 s machine time (1137 wall less 17 expert) = 18.7 min, $5.13, 20 agent calls, 3 rework calls. There was one design send-back (step 37, Validate: `layers: RULE NO CASE … ApproveOutline: outlineApproved`, `RULE SET FAILS … ReviewSection: sendBack … No such key: section.md`). There were 2 Validate rounds and 1 Verify round, with no dead end. It is slower and dearer than fz8 (24 in 15 min, $4.79). |
| C9 | pass | `check.sh a claude real-happy` → `PASS real-happy (approved)`, with 6 real agent calls (Outline, 2×DraftSection, 2×ReviewSection, Assemble). Its `report.md` has the title, `## Introduction`, the two sections, and `## Conclusion`. There is no appendix, since both reviews accepted. |

**Total: 23 / 24. C9: pass.** Baselines: skill i16 23, i17 24; fz8 24 in 15 min for $4.79.

"Where this state sits" from `b/.home/happy/…/root.1/jobs/agent.ReviewSection.1.json`:

> - Started by its state TechnicalReport › WriteSections — Write every section at the same time, each by its own writer; after a change request, only the named sections. Expected outcome: Every section of the outline has its accepted text in the shared data, with any remaining reviewer notes beside it.
> - Process WriteSection — Write one section of the report, have it reviewed and revise it until it is accepted. … variable `heading` = "Running costs" … variable `audience` = "homeowners" … variable `comment` = "" … variable `maxFixRounds` = 2

**Path checks.** Each path pins its distinguishing route; no check is vacuous.

- `accepted-as-is`: `ReviewSection:acceptedAsIs` plus a notes file.
- `review-fix`: `ReviewSection:sendBack` → `accepted`.
- `report-repeat`: `children {WriteSection: 4}`, `visits {ApproveReport: 3}`.
- `cancel-at-brief`: `!Outline`, var `cancelledAt`.

## Expert answers (5)

- `data:section-changes`: honoured. The `comment` and `current` spawn parameters are filled from `changes` lines prefixed by the section id.
- `states:condition:Brief`: honoured (`size(...) >= 1`).
- `states:decline:Brief`: honoured (`Brief abandoned`, `cancelledAt = "brief"`).
- `states:bound:Outline = 3`: honoured (`rounds.max: 3`, `onExhausted: checkFailed`).
- `states:bound:ReviewSection`: honoured. There is one last review after the second fix, and its notes are kept: `acceptedAsIs` fires on that review's `sendBack` when `fixRounds >= maxFixRounds`.

## Findings

1. **skill (medium).** The cancels the source names are never run.
   - Problem: Paths skipped the two cancels the source names ("abandoned when the requester cancels at the outline or at the final approval") and ran a cancel at the brief, which the source does not name. It also ran the two-fix bound only with `maxFixRounds: 1`, though `paths-needed` printed `NEEDED … maxFixRounds`.
   - Fix: `formalize/processes/Paths/prompts/WritePaths.md` (in v1.1, `formalize/processes/Paths/prompts/WriteCases.md` and the generator `check.sh --static --paths`) should give one path per end-producing person state of each end the source names. Have `formalize/processes/Paths/handlers/main/paths.ts` refuse to finish while a `NEEDED` parameter line stands, instead of overriding the parameter.
2. **skill (low).** The layers section in RESULT.md is stale.
   - Problem: RESULT.md's `## Verification layers` quotes `logs/layers.txt` from before the paths and cases existed ("paths-needed: 16 crossings, 0 covered"), then says so. This is the same staleness as s1.
   - Fix: `formalize/processes/Formalize/prompts/Report.md` should quote `logs/check/summary.txt` only, or Check should rewrite `out/logs/layers.txt`.
3. **skill (low).** The `acceptedAsIs` event is offered to the agent.
   - Problem: `ReviewSection`'s `event` enum includes `acceptedAsIs`, which the agent must never claim (the static check's `RULE AGENT EVENT`). A real reviewer returning it is sent back. Also, `sequence` draws one `actor Person` for the requester (fixed in the v1.1 engine).
   - Fix: `formalize/processes/Detail/prompts/WritePhase.md` (agent leaf) should say that an event taken from data on another claim (`acceptedAsIs` on `sendBack`) is left out of the agent's `event` enum.
4. **skill (low).** Formalize is slower and dearer than fz8: 18.7 min and $5.13 against fz8's 15 min and $4.79.
   - Problem: the extra time is the Validate→Detail round for layer findings in two leaves (~$0.6), plus GapReview's $0.56, which found nothing that changed the library.
   - Fix: `formalize/processes/Formalize/triggers/formalize.ts` (`validated`) should skip GapReview when the plan has one phase per process and every seam is a spawn's parameters, as it already does for one-workflow libraries.
