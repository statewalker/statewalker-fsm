# Evaluation: fz6 / s3-triage-skill (Formalize export, commit 761fd7fc, style `tables`)

I reran everything on two fresh copies, `a` and `b`, in `/tmp/claude-0/s/095379950585/scratchpad/fzi/fz6/s3-triage-skill/eval/s3-triage-skill/`. I used the frozen snapshot `/tmp/claude-0/s/095379950585/scratchpad/frozen-fz6`: its CLI as `FSM_CLI`, and a copy of its `scripts/` (`…/eval/s3-triage-skill/scripts`). The real-agent path ran on a third copy, `c`. There is no `LOG.md`. C8 is scored from `logs/metrics.json`, `logs/formalize-history.txt` and the run home (`scratchpad/fzi/fz6/s3-triage-skill/home/runs/ac25d640…`), whose step facts hold the full send-back reasons.

The library is one process, `Triage`. It has 27 table leaves, 51 rules, 21 `${}` forms and 2 `write` rules. It has no `spawn`, trigger, handler or coded stand-in. `logs/residue.json` is `{"states": []}`, and the stand-ins are 47 rows in `scripted/standins.json`, played by `lib/standins.ts`.

**Scores:** C1 3 · C2 3 · C3 2 · C4 2 · C5 3 · C6 3 · C7 3 · C8 1. **Total 20/24.** **C9: pass** (`real-grilling`, an agent loop: Grill ×2, 159 s).

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh a`: `validate: ok; build: ok`. `a/logs/check/validate.txt` is the single line `valid: Triage`. There are no lint lines. |
| C2 | 3 | **26/26 PASS** on both copies, with no AMBIGUOUS, FAIL or lint line (`a.out`, `b.out`). The ends in `expectations.md` are all covered: ready-for-agent with a brief (`ready-for-agent`, `grilling-repeat`, `sendback-grill`), and without one in an override (`override-no-brief`); ready-for-human (`ready-for-human`); wontfix for each reason (`wontfix-implemented`, `wontfix-rejected-enhancement`, `override-conflict-wontfix`); needs-info (`picked-grilling-needs-info`, `unconfirmed-repeat`). Beyond those, `needsTriage`, `listed`, `unchanged`, `setupMissing`, `referenceMissing`, `failed` and `checkFailed` each have a path. Loops: grilling (`grilling-repeat`), re-read (`reread-repeat`, ReadIssue ×3), unconfirmed claim (`unconfirmed-repeat`) and the agents' rounds (`bound-list-attention`, the `sendback-*` paths). The reporter's reply loop is across runs: the attention list's third bucket, then `CheckTransition` reads a replied needs-info item as a usual move. Three person-only pairs are untaken (`RESULT.md` "Coverage"). |
| C3 | 2 | Every step of "Triage a specific issue or PR" is in the chart (MAPPING.md, Stages), and so are the override, the attention list (buckets, oldest first, `[PR]`/`[issue]`, external PRs only: `ListAttention.md`), the conflict check, the resume from notes (`CheckNotes`/`ReviewNotes`), the setup notice, the disclaimer in every posting rule (`files["agent-brief.md"].startsWith(params.disclaimer)`), and the `.out-of-scope/` write only for a rejected enhancement. Roles are ends and decisions (`RouteOutcome`), not a copy of the label list (expectations bullet 1, fz5's −1 is gone). The PR branch is `target.kind` (ReadIssue's diff, VerifyClaim's PR case). **−1:** "`needs-info` returns to `needs-triage` once the reporter replies" is not modelled. MAPPING says "moved: no state writes `needs-triage` on a replied `needs-info` item. A later run reads it". RESULT.md itself flags that `model/outside.json` expected the label here. This is not an out-of-scope reason the rubric allows, and the question was never put to the expert. `referenceMissing` is no invention: the expert asked for it ("If they cannot be read, tell the maintainer rather than invent a format"). |
| C4 | 2 | **Primitives are right.** The maintainer's six steps are `asks` (PickIssue, ResolveConflict, GiveDirection, AnswerQuestions, ConfirmTransition, ConfirmOverride). The seven decisions are tables. The 14 agent states each have a prompt, stand-in rows and their tools: `Write` for files, `Bash` for the fake `gh`, and `Skill`+`Edit` in Grill, with the Read fallback. The source has no timed wait and no per-item or simultaneous work. **Hierarchy (−1):** there are three composites, `Attention`, `Assessment` and `Grilling`. Each is a real phase with one purpose, a description, an outcome and declared `outputs` written by its leaves (`Assessment` → `notes.json`, `context.json`, `recommendation.json`; `Grilling` → `grilling.json`, `writtenFiles`, `targetState`). Agent calls get their context from the ancestors. But the root has **24 direct children**, and source sections stay flat. "Apply the outcome" (RouteOutcome plus five posting states) is one region with one purpose, and so is the item intake (ReadIssue, CheckLabels, ResolveConflict, StartEvaluation). The verification (VerifyClaim, RouteVerification) and the transition gate (CheckTransition, ConfirmTransition, ConfirmOverride) are left loose too. This follows `Chart.md:26`, "never a group for its own sake", but the root's goal ("carries its triage roles with the comment they call for") is then produced by five loose leaves rather than one `ApplyOutcome` composite with `appliedRoles` as its output. ReadIssue also makes an agent copy both guides "verbatim" (`brief-guide.md`, `out-of-scope-guide.md`), which is mechanical work a `write` rule or a parameter-file input could do. **Tier/effort:** no agent state, composite or root has `agent.tier`/`agent.effort`, and none has a vendor `agent.model`. The snapshot predates these fields, so there is no deduction (list below). |
| C5 | 3 | Descriptions are imperatives. Event descriptions name one fact ("The decision read conflicting state roles on the item."). Outcomes are checked by the rules. Each composite's outcome is produced by its children (MAPPING Goals). Every expert answer that was asked is honoured (list below). One weakness, not deducted: the posting rules check the agent's own `appliedRoles` claim (`outputs.appliedRoles.state == "ready-for-agent"`), not a read-back from the tracker, as fz5 did. C9's tracker did end right (`["enhancement","ready-for-agent"]`, one comment). |
| C6 | 3 | There are 0 code lines (`logs/code-size.json`). Rules read only their declared inputs (validate is clean). Every agent loop is bounded by `rounds` (max 3, then `checkFailed`), and the person loops are unbounded by design. `scripted/index.ts` imports only `../lib/standins.ts`. |
| C7 | 3 | `a` and `b` print the same 26 lines. All 26 `trace.json` files are equal once the copy's path prefix is replaced. Every path's `world/` is equal outside `.git` (`diff -rq -x .git`: no output; only `.git/index` stat data differs). Each path runs one instance, with no children. |
| C8 | 1 | `metrics.json`: wall 1572 s, expert 42 s, **machine 1530 s (25.5 min)**, **$7.68**, 27 agent calls, **9 rework calls**, 1 question round (12 questions), **3 Verify rounds**. This is the fastest and cheapest Formalize run of s3 (below), but not an effortless one. The 9 reworks are 7 send-backs plus 2 repeated Check calls (explained below). Counted as in fz5 (check runs plus send-backs), that is 3 + 7 = 10 attempts, so 1. Without the two avoidable path rounds it would be 6 (a 2). |
| C9 | pass | **`check.sh c claude real-grilling`: `PASS real-grilling (readyForAgent)`**, 12:09:28 to 12:12:07 (159 s). Eight states were real calls: ReadRequest, ReadIssue, ExploreCodebase, Recommend, VerifyClaim, Grill ×2 and HandToAgent. There was no send-back. Grill's first round asked; the second recorded 11 resolved points (`grilling.json`: the maintainer's answers marked "Maintainer:", the rest "By recommendation:") and an empty round. It wrote ADR `docs/adr/0002-pdf-export-exception.md` and a pointer in 0001, both left uncommitted (`git status`: ` M docs/adr/0001-…`, `?? docs/adr/0002-…`), as the expert asked. The brief starts with the disclaimer, names the separate bug #1 as a prerequisite, and lists layout, CLI and testing criteria. The fake tracker's #2 ends `labels: ["enhancement","ready-for-agent"]`, OPEN, with one comment (the brief). |

## Agent states: tier and effort (absent in this snapshot; not deducted)

| state | tier/effort set | what fits |
| --- | --- | --- |
| ReadRequest | none | small, low (classify the request) |
| ListAttention | none | small, low (query and bucket) |
| ReadIssue | none | small, low (read; guide copy) |
| StartEvaluation | none | small, low (apply a label) |
| ReviewNotes | none | normal, medium |
| ExploreCodebase | none | normal, high (search by domain concept, ADRs) |
| Recommend | none | normal, medium |
| VerifyClaim | none | normal, high (reproduce, run tests) |
| Grill | none | big, high (grilling, domain modelling, ADRs) |
| HandToAgent, HandToHuman | none | normal, medium |
| PostTriageNotes | none | normal, medium |
| CloseIssue | none | normal, medium |
| KeepNeedsTriage | none | small, low |

## "Where this state sits" (scripted path `grilling-repeat`, `a/.home/grilling-repeat/runs/965ac05b…/instances/root/jobs/agent.Grill.1.json`)

```
## Where this state sits

- Process Triage — Triage the issue tracker as the maintainer's request asks. Expected outcome: The named item carries its triage roles with the comment they call for, or the maintainer has the list of items needing attention; the files named in writtenFiles are left uncommitted.
  - variable `request` = "Let's look at #2" — What the maintainer asks for.
  - variable `trackerCli` = "gh" — The tracker's command-line tool.
  - variable `labelMapping` = {"bug":"bug",…} — The tracker's label for each canonical role.
  - variable `disclaimer` = "> *This was generated by AI during triage.*" — …
- Inside Triage › Grilling — Grill the request into shape with the maintainer, a round of questions at a time. Expected outcome: Every open point of the request is resolved, unless the maintainer stops answering.
  - `issue.json` (optional; present)
  - `context.json` (optional; present)
  - `verification.json` (optional; present)
  - `notes.json` (optional; absent)
  - variable `target` = {"number":2,"kind":"issue"}
```

The context comes from the ancestors' descriptions, outcomes and inputs, not from text in the prompt. This is good. It works only for the three composites; a call to `HandToAgent` sees the root alone.

## Path checks

- Each path pins what makes it distinct. Routes use `!State` negatives (`ready-for-agent`: `!Grill`; `override-no-brief`: `!StartEvaluation`, `!Recommend`; `reread-repeat`: `!VerifyClaim`). Every loop or base path that a `sendback-*` path shares has `visits`, after Verify's two rounds added them. `forms` checks hold each re-ask's message (`giveDirection#2`: "For wontfix, say why"), and `files` checks hold the comment's own content (`wontfix-implemented`: `src/export.js`, `!.out-of-scope/`; `override-no-brief`: `!agent-brief.md`).
- My rerun printed no AMBIGUOUS line, so no check is vacuous by the script's test. The weak checks are the scripted `files` checks on stand-in text, which test what the stand-in wrote, but they still tell the paths apart. `vars: {writeBrief: false}` in `override-no-brief` restates its answer. Only C9 checks the fake tracker.

## Expert answers: honoured or not

Every answer asked is honoured:
- `outside-tracker-access`: tracker, CLI and config are parameters, `gh` by default, and a missing mapping stops at `setupMissing` with the notice.
- `outside-reference-files`: `agentBriefGuide`/`outOfScopeGuide` parameters, and `referenceMissing` when one cannot be read.
- `outside-repo-publish`: files are left uncommitted and listed in `writtenFiles`; `CloseIssue.md:10` gives the push reminder, and C9 confirms it.
- `outside-new-issue`: no issue is created.
- `states:verification-failed`: `claimUnconfirmed` goes back to `GiveDirection`, and VerifyClaim recommends needs-info.
- `states:direct-outcome`: `GiveDirection` offers verify, apply or reread.
- `states:verify-enhancement`: covered by `VerifyClaim.md:2`.
- `states:unlabeled-first`: `StartEvaluation`, and an override skips it.
- The three `gap:conflict` answers: `ConfirmOverride` carries the flag, a conflict goes before the override, and the brief question is asked only in an override.
- `cast:who-is-grilled`: the maintainer answers.

**One question was never asked.** `states:decline-after:AnswerQuestions` asks what happens when the maintainer stops answering partway through the grilling. Gaps merged it into `cast:who-is-grilled` ("also asked as", `r1-questions.md`), and Record gave it that question's unrelated answer ("The owner answered … states:decline-after:AnswerQuestions"). RESULT.md caught this and lists it as open. The chart's choice (`declined` → `KeepNeedsTriage`) is reasonable, but it was never the expert's. This is a Formalize fault (finding 2), not a library override.

## The 9 reworks and 3 Verify rounds, from the history

The reasons below are the step facts in `home/runs/ac25d640…/instances/*/log`. `formalize-history.txt` cuts them at about 200 characters.

1. **Outside/ListSystems revise (root.3, step 12):** "a question lacks id, about or question". Four questions carried `from` instead of `about`.
2. **States/ListStates revise (root.4, step 15):** the same refusal; five questions carried `items` instead of `about`. Items 1 and 2 are the third run in a row with this refusal (fz4, fz5).
3. **Events revise (step 37):** "person's state PickIssue has no decline event", and the same for ResolveConflict, GiveDirection, ConfirmTransition and ConfirmOverride.
4. **Chart reword (step 40):** "ReadRequest requires output intent, which PickIssue also writes … make it required: false". The same held for `currentState` (ReadIssue, StartEvaluation, ResolveConflict) and `appliedRoles` (the five posting states). This is fz5's finding 2, now caught by a lint before any run.
5. **Chart chartFault (step 47):** Paths 1 (11:02:55 to 11:07:58) found that 16 paths failed. ReadRequest declared no inputs, although its prompt reads `request`, `trackerConfigPath`, `issueTracker` and `trackerCli`, so its stand-in rows could not be keyed and every run past CheckSetup ended `failed`. Paths proved the fix in a scratch copy and reported it as `chartFault`. Chart 3 applied it in 14 s, and Build reused Paths' files. fz5's finding 1 is fixed: this round cost about 15 s, not about 715 s.
6. **Verify 1 → toPaths (step 54):** "FAIL sendback-grill (visits Grill: 3, expected 2)", plus AMBIGUOUS for `list-declined`, `picked-grilling-needs-info` and `ready-for-agent`, each against its generated `sendback-*` twin.
7. **Verify 2 → toPaths (step 63):** two more AMBIGUOUS lines that the first round had not reported: `override-conflict-wontfix` against `sendback-close-issue`, and `picked-grilling-needs-info` against `sendback-post-triage-notes`.
8. **and 9. The repeated Check calls** of rounds 2 and 3 (Check has 3 calls). Verify's 3 rounds are the check runs.

The second Analyse round (Cast, Data, Outside and States after the answers) is the expected re-run and is not counted as rework. Verify rounds 2 and 3, each with Paths, Check and Verify, ran from 11:09:08 to 11:12:19, which is **191 s** (12 % of machine time) and two Paths calls. The cause is one: `Paths/handlers/main/paths.ts` generates `sendback-<state>` from a source path, but it does not pin `visits` on the source path or on other base paths through that state. Each base path's route then also matches its twin's longer run. check.sh reports, per path, only one other path its checks pass on, so the pairs came out one round at a time. `seen` is also counted from route occurrences (`paths.ts:191`), which is wrong for Grill in a looping base path (3 versus 2).

## Time and cost against earlier runs

| | skill i17 | fz4/s3 | fz5/s3 | **fz6/s3** |
| --- | --- | --- | --- | --- |
| score | 22/24 | 24/24 | 22/24 | **20/24** |
| machine time | 22.5 min | 37.6 min | 51.4 min | **25.5 min** |
| cost | – | $11.29 | $12.07 | **$7.68** |
| agent calls / reworks | – | 18 / 2 | 20 / 4 | **27 / 9** |
| Verify rounds | – | 1 | 2 | **3** (rounds 2 to 3: 191 s) |
| paths | – | 68 | 83 (46 generated) | **26** (generated paths: one per shape) |

Paths (395 s for 3 calls) and ListStates (312 s on Opus, $1.93) are the largest stages. Sonnet runs the rest ($5.75 in all). The drop in paths, from 83 to 26 with one `sendback-*` per shape, removed most of fz5's check time. Each Check now takes about 35 s.

## Findings

1. **skill (Formalize Paths generator), high.** Generated `sendback-*` paths make their base paths AMBIGUOUS. This cost two of the three Verify rounds (191 s, 2 WritePaths calls, 2 Check calls). `sendback-grill`'s visits were also miscounted ("visits Grill: 3, expected 2"). **Fix:**
   - In `formalize/processes/Paths/handlers/main/paths.ts`, where the sendback is generated (around line 186), also write `visits: { [key]: seen }` into the source path and into every other base path through that state with the same `expect`.
   - Take `seen` from the source path's last trace (`logs/check/<src>.trace.json`) rather than counting route items (`paths.ts:191`).
   - In `.claude/skills/fsm-process-from-description/scripts/check.sh`, print every other path a path's checks pass on, not the first only, so one Verify round sees all the pairs.
2. **skill (Formalize Gaps dedupe), high.** `dedupe()` in `formalize/processes/Formalize/handlers/main/formalize.ts` (lines 257 to 306) merged `states:decline-after:AnswerQuestions` (what happens when the maintainer stops answering) into `cast:who-is-grilled` (who answers). Both share item I60, the role "maintainer" and the word "grilling". So the expert was never asked, and Record copied an unrelated answer to the merged id. **Fix:**
   - Do not count a role as enough to merge when it is the source's main actor (it is named in most questions). Require a common item and at least two subject words, and never merge questions whose `options` differ.
   - In Record, do not close a merged id with the answer unless the answer names one of that id's options.
3. **skill (Formalize model prompts), medium, recurring (fz4, fz5, fz6).** "a question lacks id, about or question" cost 2 reworks again (ListSystems, ListStates): the agents wrote `from` or `items`, because each prompt's example shows only `"questions": []`. **Fix:**
   - Show one full question (`{"id", "about", "question", "options", "recommended"}`) in the output example of `formalize/processes/Outside/prompts/ListSystems.md`, `States/prompts/ListStates.md`, `Cast/prompts/ListRoles.md` and `Data/prompts/ListData.md`.
   - Or let the shared check in `*/triggers/*.ts:35` take `from`/`items` as `about`.
4. **skill (Chart hierarchy), medium.** `Chart.md:26` ("never a group for its own sake") left 24 leaves at the root, though the source has clear one-purpose sections: "Apply the outcome" (RouteOutcome plus five posting states), the item intake and the verification. Grouping them would give `HandToAgent` and the other posting states an `ApplyOutcome` ancestor whose description and outcome reach their prompts, with `appliedRoles` and `writtenFiles` flowing up. **Fix:** in `formalize/processes/Formalize/prompts/Chart.md`, make each source section with two or more states, or a router with its branches, a composite with its outputs, and keep the root to a handful of phases. In the same place, add the tier/effort defaults (from 761fd7fc on).
5. **skill (stand-in keys vs Chart rule), low.** Chart's rule lets a prompt read variables an ancestor declares (`Chart.md:59`), but the stand-in player keys rows on the state's own `call.inputs` (`scripts/standins.ts:99`). This made ReadRequest's 16 failing paths (rework 5). **Fix:** let `standins.ts` match `when` keys against ancestors' inputs too, or have Chart's lint require an agent state's own inputs for every variable its stand-in rows key on.
6. **scenario, low.** `expectations.md` does not say whether the "needs-info returns to needs-triage" move must be written by a later run or may stay implicit. One sentence there would make C3 unambiguous.

There are no `FRICTION:` lines in the export, because Formalize has no place where a stage records friction. The findings rest on the step facts and the jobs.
