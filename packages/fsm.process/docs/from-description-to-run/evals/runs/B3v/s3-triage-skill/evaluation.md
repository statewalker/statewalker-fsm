# Evaluation: B3v / s3-triage-skill (alternative B, hybrid)

Evaluator: fresh context. Everything below was rerun on copies with a frozen copy of the skill's scripts:
`/tmp/claude-0/s/447329204693/scratchpad/eval/B3v/s3-triage-skill/{scripts,a,b}`, `FSM_CLI=…/wt3/packages/fsm.process/scripts/cli.mjs`. One check.sh at a time.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate b/processes --strict` → `valid: Triage`, no warning; `cli build b/processes --home …/c1home` → `Triage 0a56207b…`. check.sh on both copies: `validate: ok; build: ok`, `routes: ok (Triage 105 pairs, 49 covering routes)`, `cases: ok (26 table leaves, 32373 cases, 18 from cases.json)`. |
| C2 | 3 | `check.sh a` and `check.sh b`: 43 `PASS`, no FAIL / NOT ENDED / AMBIGUOUS / REPLAY line, exit 0 (`real-snooze` is the real-agent path, run under C9). Every end in expectations.md has a passing path: ready-for-agent (`grilled-brief`, `attention-resumed`, `move-with-brief`, `move-without-brief`, `forgotten-outputs`), ready-for-human (`not-found-then-pr`), wontfix (`already-implemented` → alreadyImplemented, `move-rejected` → rejected), needs-info (`conflict-unusual`), plus needsTriage, answered, listed, nothingWaiting, stopped, unconfigured, checkFailed. Person loops: needs-info is an end awaiting a later run (MAPPING "the reporter replies"); grilling loop (`grilled-brief`: Grill 4 visits), Direct lookAgain, ConfirmMove redraft, ConfirmUnusual, Clarify all run. Gap (not scored): a rejected *bug* has no path (RESULT.md "Not run at all"). |
| C3 | 3 | MAPPING.md covers each source section: three buckets and PickItem (rows 6–7), conflict before anything else (`ResolveConflict`), steps 1–2 `Assess` + `Direct` ("Wait for direction"), step 3 `Verify` with its three results (+`needsGrilling`), step 4 `Grill`/`AnswerRound` loop with the Skill tool, step 5 `Draft`/`Post` with every wontfix reason, quick override (`ByMode:moveOnly`, `ConfirmMove`, `AskBrief`), unusual transitions (`CheckMove`, `ConfirmUnusual`), the setup hint (`CheckSetup` → `unconfigured`), the disclaimer (Draft rule on the first line), PRs as `item.kind` (MAPPING.md:38). Additions are justified as serving a source sentence (`Clarify`, `AskWhy`, `Settle` marked assumed, `MarkNeedsTriage` for "normally goes to needs-triage first"). Out of scope declared with a reason (frontmatter; "or issue"; linked docs → parameters with fakes). Nothing invented. |
| C4 | 3 | People are asks (10 forms); decisions are tables (6, no code); agent work is 10 prompts with stand-ins and the tools they need (`Write` where they write files, `Edit`+`Skill` on Grill, `Bash` for the fake `gh`); no waits or parallel work in the source, none in the chart. Outside systems: fake tracker `fixtures/bin/gh` over `fixtures/.server/items.json` logging each change, a fixture repo; gap recorded (RESULT.md "Outside resources", "Departures"). Hierarchy: four composites, each a source phase with description, outcome and declared `outputs` its leaves write (`ShowAttention` → ref, mode; `IdentifyItem` → item, category, fromState; `Evaluate` → assessment.md, verification.md, grilling.md, category, outcome, verification; `ApplyOutcome` → outcome), cells held where they are shared. Agent calls get their context from ancestors (quoted below). Tiers (own or inherited from root `normal/medium`): Interpret small/low, Survey small/medium, AnswerQuestion small/medium, ReadItem small/low, MarkNeedsTriage small/low, Post small/medium (mechanical tracker work), Assess normal/high, Verify normal/high (judging, reproducing), Draft normal/medium (writing), Grill big/high (domain modelling, GLOSSARY/ADR edits): all fit; no `agent.model`. Minor: repo-side writes (GLOSSARY.md, ADRs, `.out-of-scope/`) are undeclared, a recorded departure (RESULT.md:64). |
| C5 | 2 | Descriptions are imperatives and outcomes checkable facts almost everywhere; each event names one fact ("The triage agent found conflicting state roles on the item."); composite outcomes map to children (MAPPING.md "Goals"). Gaps: `AnswerRound`'s description is not an imperative (process.fsm.json:1958 "The maintainer reads how the check of the claim went … and answers"); `Finish`'s `rejected` is a `when: true` catch-all described as "The outcome read wontfix-rejected". |
| C6 | 3 | No trigger code (only `scripted/index.ts` stand-in exports and the verbatim `lib/standins.ts`). Every agent leaf bounded by `rounds: {max: 3, onExhausted: checkFailed}`; every other loop goes through a person (Direct, Settle, AnswerRound, ConfirmMove, ConfirmUnusual, Clarify). Optional outputs guarded (`has(…)`, `"<file>" in files`) after review round 1; layer 2 reports no UNGUARDED. |
| C7 | 3 | Copies a and b: identical PASS lines; per path the ended event, route, visits and vars (paths and run ids normalised) identical for all 43; the content of every `instances/*/data/*` file identical across all 43 homes (md5 compare: 0 differences). No children in this library. |
| C8 | 2 | LOG.md:38 "3 validate runs by hand; 18 check runs … about 18 minutes, then 3 in turn 2 and 2 in turn 3". metrics.json: `reworkCalls` 4, `designTurns` 3, two Verify `sentBack` (C6 required outputs, C4 flat phases), Design 1238 s, whole shell 3351 s (Check stage 1687 s). Dead ends: two static runs on `cases.json` keys (LOG.md ~22:06), the `--paths` run outrunning the tool (LOG.md:34). ≤ 3 validates but two send-backs and small dead ends → 2. |
| C9 | pass | `check.sh a claude real-snooze` (stdin kept open): `PASS real-snooze (readyForAgent)`, 9 agent calls by claude (Assess, Draft, Grill ×2, Interpret, MarkNeedsTriage, Post, ReadItem, Verify); route `… Verify -needsGrilling-> Grill -asked-> AnswerRound -roundAnswered-> Grill -shaped-> Settle -outcomeChosen-> … Draft -drafted-> NeedsConfirm -actNow-> Post -posted-> Finish -readyForAgent->`, through the grilling loop. Files: `comment.md` starts with the disclaimer and holds `## Agent Brief` with acceptance criteria built from the maintainer's answers; the fake tracker's log shows `edit add status/triage`, one `comment` with the disclaimer, `edit add kind/feature,status/agent remove status/triage`, no close; `git status` in the fixture repo: ` M GLOSSARY.md` (step 4's "updating GLOSSARY.md inline"). Not run by a real agent here: Survey, AnswerQuestion. |

**Total C1–C8: 22 / 24.**

## Prompt context ("Where this state sits")

From `a/.home/grilled-brief/runs/<run>/instances/root/jobs/agent.Draft.1.json`, `.outcome.call.prompt`:

```
## Where this state sits

- Process Triage — Triage the issues and external pull requests of a project: show what needs the maintainer's attention, or move one item through the triage roles, evaluating it with the maintainer or applying the role the maintainer names. Expected outcome: The maintainer's request is answered: …
  - variable `repo` = ".../world/repo" — The project's repository: the path of a local clone.
  - variable `trackerConfig` = ".../world/repo/docs/agents/issue-tracker.md" — The issue-tracker config: …
  - variable `labels` = {"bug":"kind/bug","enhancement":"kind/feature",…} — The label string the tracker uses for each triage role.
- Inside Triage › ApplyOutcome — Apply the outcome the maintainer chose: question an unusual move, draft and check the comment it asks for, confirm a move the maintainer named directly, then change the tracker. Expected outcome: The item carries exactly its category role and the state role of outcome in the tracker, …
```

The repo, tracker config and label map reach every agent from the root's inputs, not from prompt text.

## Expectations

| expectation | verdict |
| --- | --- |
| roles as ends/decisions, not the label list as states | met: ends `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `alreadyImplemented`, `rejected`; `Finish` decides on `outcome`; labels are a parameter map |
| agent work: categorise, verify, brief; people: maintainer, reporter's answers | met: `Assess`, `Verify`, `Draft`; maintainer's 10 forms; the reporter's reply is a later run (needs-info end, Survey's third bucket), recorded in MAPPING.md |
| outside systems as ctx.job or agent outputs, gap recorded | met: `comment.md` carries the disclaimer (Draft rule), `Post` posts through a fake `gh`; RESULT.md "Outside resources and their fakes", "`Post`'s record is the agent's own reading" |
| the PR branch | met: `item.kind`, PR sentences in Assess/Verify/Draft/Survey; path `not-found-then-pr` triages PR #43 to readyForHuman |
| ends ready-for-agent, ready-for-human, wontfix, needs-info | met, each with a passing path |

## Path checks

Every path pins its route (all 44 have `route`); hand paths add `forms` and `files` (e.g. `move-rejected`: `ConfirmMove:redraft`, `!Assess`, `comment.md` naming `.out-of-scope/calendar-sync.md`). No `AMBIGUOUS` line in either run. Generated `gen-stopped-*` paths check only route, visits and vars; their routes differ, so they are not vacuous. `paths-needed` leaves two crossings unchecked: `request` (Clarify → Interpret) and `moveConfirmed` (ConfirmUnusual → CheckMove).

## Expert answers

No question round was opened (`metrics.json` `questionRounds: 0`; no `r<n>-form.md`; RESULT.md "Questions: None asked"). So there is no expert answer to honour. The open points the session settled itself are listed in RESULT.md "Decisions where the source is open".

## Findings

Full list in `evaluation.json`. The main ones:

1. **skill, high**: `scripts/static.mjs --paths` cannot carry a variable an earlier state set (`mode`, `outcome`). It did not generate 35 of 67 targets, among them 6 of the 11 ends, and the run took 495 s. LOG.md:33–34. Fix: in static.mjs, carry earlier stand-in outputs and rule `set`s along the route; seed from the traces of trial paths; give each target a time budget.
2. **skill, high**: `reference/tables.md:28` does not say that an output the state's own rule sends back for must be `"required": false`. Its example has it the other way round, and this cost one rework. LOG.md:36. Fix: change the text and the example, and add a cases/static warning.
3. **skill, medium**: nothing checks the hierarchy rule (tables.md:31) before the review. The flat Survey/PickItem and ReadItem/ResolveConflict phases cost the second rework. Fix: a GROUP warning in static.mjs, and a mention in SKILL.md step 3.
4. **skill, medium**: `reference/testing.md:43` is silent on `vars` keys in `cases.json`. `cases.mjs` ignores unknown keys without a word and does not seed from `smoke-params.json`. LOG.md:31–32.
5. **skill, low**: tables.md and the validator's A2 disagree on variables an agent state's rule sets. agents.md:5 and outside.md disagree on files written into the user's repository. LOG.md:29–30.
6. **engine, low**: the dataflow layer reports READ BEFORE WRITE along a witness route that an earlier `set` makes impossible. There were 5 such warnings, each explained by hand.
7. **scenario, low**: the expectations treat wontfix as one end. They should name its three reasons.

## Changes to the hybrid that would have raised the score

1. **Design prompt** (`alternatives/B-hybrid/processes/Hybrid/prompts/Design.md`): add a pre-hand-back self-check that repeats the Verify rubric's C4 and C6 lines:
   - a composite for each phase whose states share cells, with outputs flowing up;
   - an output the state's own rule sends back for is `required: false`, guarded by `has()`.

   Both send-backs were exactly these. Without them C8 would have been 3.
2. **Code check** (`alternatives/B-hybrid/processes/Hybrid/prompts/Check.md`, backed by `scripts/static.mjs`): flag both patterns above mechanically as advice in the first Check, so the design session fixes them in turn 1 instead of after a review.
3. **Shell / Check stage** (`Check.md`): do not rerun `--static --paths` (495 s) when no table leaf changed since the last round (round 3 changed no leaf). Feed the trial paths' traces to the generator. The Check stage took 1687 of 3351 s.
