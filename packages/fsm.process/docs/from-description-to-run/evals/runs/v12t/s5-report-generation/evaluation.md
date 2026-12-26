# Evaluation: s5-report-generation, v12t (export of Formalize)

**Total 15 / 24. C9 not run.** The chart follows the source closely, but no path was ever run. One data-scope warning (D5) stops `check.sh` at validation, and Formalize recorded that warning as advisory and ended `formalized`.

I had no shell. The reruns on copies `a` and `b` were made for me with the frozen v12 scripts. Everything else is from reading files. Points marked *(inferred)* come from reading code, not from a run.

Paths: `TR` = `processes/TechnicalReport/process.fsm.json`, `SW` = `processes/SectionWriting/process.fsm.json`. `static.mjs`, `smoke.mjs` and `check.sh` are in `.claude/skills/fsm-process-from-description/scripts/`. Formalize files are under `packages/fsm.process/docs/from-description-to-run/formalize/processes/`.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 2 | Warnings only. `a/logs/check/validate.txt`: `warning D5 TechnicalReport TechnicalReport/Outline: "Outline" shares 1 cells inside and 5 cross it …`, then `valid: SectionWriting, TechnicalReport`. The build was never reached: `check.sh` exits at line 69, before the build at line 72. |
| C2 | 0 | There is no `paths/` folder. Both reruns print `VALIDATE FAILED … exit 1`. The run's own summary says `paths: not generated (validate --strict fails: check.sh would not run the paths)`. 0 of the 5 expected paths are covered. |
| C3 | 3 | Every sentence of the source is in the chart (table below). Nothing is invented beyond what the expert answered. |
| C4 | 2 | The primitives are right. The point is lost because no agent state has a scripted stand-in, and because the one composite is the one D5 refuses. |
| C5 | 3 | Descriptions are imperatives, outcomes are checkable, and each event states one fact. `Outline`'s outcome is produced by `WriteOutline` and `ApproveOutline`; the root's outcome by its leaves (MAPPING.md, Goals). |
| C6 | 3 | Tables only, no code. Spawn keys are fixed per visit (`TR:642`). The fix loop is bounded by `maxFixRounds` (`SW:263`) and every agent state by `rounds.max: 3`. The static check found no trigger or data-flow error over 2037 cases. |
| C7 | 0 | No path ran, so nothing can be shown to repeat. The two copies only fail in the same way. |
| C8 | 2 | See Effort. |

## Expectations

| Expected | In the chart | Run? |
| --- | --- | --- |
| Brief form, at most 8 questions | `TR:260-309`, guard `>= 1` and `<= params.maxQuestions` (default 8) | no |
| Outline agent and approval loop, comments passed back | `TR:414-607`; `sentBack` sets `outlineComments` and gives a `reason` | no |
| One parallel child per section | `TR:640-655`, a single spawn over `vars.outline.sections` | no |
| Draft and review loop, two fix rounds, then accepted with notes | `SW:250-280`; `acceptedAsIs` stands before `fixesListed`, so the third review ends the loop | no |
| Results and notes returned | `SW:302-313`, two shared files per section | no |
| Assembly in outline order, introduction, conclusion, appendix | `TR:670-816` | no |
| Only the named sections again, with new spawn keys | `skipIf` at `TR:654`; the key ends in `-v` + `state.visit` | no |
| Ends approved and abandoned | `TR:174-188`, `TR:99-113` | no |
| The five paths: happy, outline sent back, two fix rounds, changes to one section, cancel | **none exists** | no |

By reading, I found no fault in the routes. A redone section that is accepted overwrites its old notes with an empty file, so the appendix drops them, which is right.

## C4: hierarchy, context, tiers

- **Hierarchy.** `Outline` is a real region with one purpose, a description, an outcome and declared outputs. It is too wide by the validator's rule: only `outlineComments` stays inside, while `subject`, `audience`, `questions`, `outline` and `cancelledAt` cross it. `SectionWriting` is a sound child process. Its result goes up through shared files.
- **Context.** `SectionWriting` declares all its parameters as root inputs (`SW:13-40`), so both its agents are shown the heading, points, audience, current text and changes. The spawn passes data only, with no hand-written goal.
- **"Where this state sits".** I cannot quote one: no run was made, so no `jobs/agent.*.json` exists. *(Inferred)* From `src/agents/prompt.ts:145-201`, `WriteOutline` would be shown: `- Inside TechnicalReport › Outline — Agree the report's outline: the assistant proposes it, the requester approves it. Expected outcome: The requester approved an outline holding a title, then one section per question of the brief.`

| Agent state | Tier | Effort | From | Fits? |
| --- | --- | --- | --- | --- |
| `WriteOutline` | normal | medium | root | yes, writing |
| `WriteIntroductionAndConclusion` | normal | medium | root | yes, writing |
| `WriteSection` | normal | medium | child root | yes, writing |
| `ReviewSection` | normal | medium | child root | yes, judging against rules |

There is no `agent.model`. Joining and publishing are `write`s, not agent work.

**Agent prompts (read only).** All four are clear and name their inputs and their done condition. One mismatch: the chart lists `accepted` and `fixesListed` for the reviewer (`SW:231-234`), but the engine replaces that list with all the table's events. The reviewer is therefore also offered `acceptedAsIs`, which no rule accepts as a claim.

## Path checks

There are none to judge, so there are no `AMBIGUOUS` lines either. `processes/cases.json` holds 8 hand cases for 3 leaves. They are useful (heading refused, unknown section refused, blank changes refused), but they test single rules, not routes.

## Expert answers: all five honoured

| Answer | Where |
| --- | --- |
| A redone section starts from its current text and the changes; the reviewer sees them too | `TR:650-651`, `prompts/WriteSection.md:10-12`, `prompts/ReviewSection.md:10-11` |
| Declining the brief ends `abandoned` | `TR:311-318` |
| At least one question, at most eight | `TR:301` |
| 3 tries for a malformed output, apart from the fix rounds | `rounds.max: 3` on the four agent states; `fixRounds` is counted separately |
| A last review gives the remaining notes and never starts a third round | `SW:261-268` |

No answer was overridden, so there is no C1 or C5 fault from this.

## Effort (C8)

- 745 s wall, 22 s waiting for the expert, **723 s machine time**, $3.50.
- 18 agent calls, 3 of them reworks (`logs/metrics.json`). In the history: `WritePhase` was revised once inside Detail (step 42), and the design was sent back once from `CheckLibrary` (step 49). `Data` and `States` ran again after the answers, as designed.
- 2 Validate visits, 2 Check visits, 2 Verify visits. Detail took 381 s, about half of the machine time.
- Not a 3: the run ended with the blocking warning still there and its last check exiting 1.

## Findings

There is no `LOG.md`, so there are no `FRICTION:` lines to quote. The closest is Detail's own note in `logs/merge.json`: "of the two cells it names, only `outlineComments` stays inside, as `outline` is read by later states and is declared at the root too."

1. **skill, high: an advisory warning blocks every path.** `static.mjs:221` skips path generation on any validate issue, and `check.sh:68` fails on any `warning` line. Formalize calls the same D warnings advisory. The same line also appears in the committed summaries of v12 s1, s2 and s4 and v12t s2.
   *Fix:* in both scripts, stop only on errors and on warnings that are not data-scope (D, X). Print those, then build and run.
2. **skill (Formalize), high: `formalized` with nothing run.** `Verify` (`Formalize/triggers/formalize.ts:768-794`) treats `paths: not generated` as one more advisory and returns `verified: true`. The recorded reason is also wrong: it says the generator "could not make this path", when it was never tried.
   *Fix:* when no path passed, set `verified: false`, or send the cause back while rounds remain.
3. **skill (Formalize), high: Detail is told two opposite things about stages.** `Detail/prompts/WritePhase.md:77` says a stage listed with `shares` **is** a composite. Line 82 of the same file says it is one only when what it shares outweighs what crosses it. Detail followed line 77 and contested D5. `lib/merge.ts` already has `wouldFailD5`, but uses it only to excuse a stage that is already flat (line 587).
   *Fix:* put the D5 condition into line 77, and have the check return a composite that `wouldFailD5` refuses, naming the cells that cross it.
4. **skill, high: with D5 gone, paths would probably still not be generated** *(inferred)*. `logs/layers.txt:6` reports `TechnicalReport/WriteOutline: no schema-minimal output of its agent takes outlined`. The guard wants one section per question and two or three points in each, while `filled()` (`smoke.mjs:80-87`) gives every array the same length. The default file text also starts with `# Draft` (`smoke.mjs:159`), which `WriteSection` and `WriteIntroductionAndConclusion` refuse.
   *Fix:* let `smoke.mjs` use the passing `outputs` and `files` of `cases.json` as samples, and have `Paths/prompts/WriteCases.md` ask for a case for any agent state named in an `unproved` reason. Here `WriteOutline` was named and got none.
5. **engine, medium: the reviewer's event list is overwritten.** `src/definitions/chart.ts:322` sets the enum to every event of the table, which brings `acceptedAsIs` back after the author left it out as `WritePhase.md:96` asks.
   *Fix:* keep the author's enum when it is a subset of the table's events. This also removes both `AGENT EVENT` warnings.
6. **engine, low: D5 is strict for a small approval loop.** A stage that takes the brief in and hands one result out is flagged at 5 cells crossing and 1 shared.
   *Fix:* do not count a composite's declared `inputs` and `outputs` as crossing, or raise the threshold for them.

## Top three changes to Formalize itself

1. **`Formalize/triggers/formalize.ts` (`Verify`)**, with `static.mjs:221` and `check.sh:68`: run the paths despite data-scope warnings, and never return `verified` when none ran. This is what cost C2 and C7, 6 points.
2. **`Paths/prompts/WriteCases.md`**, with `smoke.mjs`: a sample output for every agent state the generator cannot solve. Without it, change 1 probably yields only the path that declines the brief *(inferred)*.
3. **`Detail/prompts/WritePhase.md:77`**, with `Formalize/lib/merge.ts`: one rule for when a stage is a composite, checked in code with `wouldFailD5`. This removes the warning itself (C1, C4). In v12, the same scenario grouped the brief with the outline, validated clean, and had 9 of 9 generated paths pass.
