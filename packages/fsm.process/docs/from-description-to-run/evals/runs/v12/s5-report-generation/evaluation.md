# Evaluation: s5-report-generation, v12 (a Formalize export)

**Total: 16 / 24. C9: not run.**

The chart is faithful to the source, builds with no warning, and its rules are sound by reading. The export cannot prove any of that: it has no `paths/` and no scripted stand-ins, and `check.sh` stops before any path. Formalize generated nine passing paths in its own check, then lost them. None of the nine covers the section that needs two rounds of fixes.

## What was rerun, and what was not

- I had no shell. The rerun was made for me on two fresh copies, with the frozen v12 scripts and CLI (commit 99553df8).
- `check-a.txt` and `check-b.txt` differ only in timings. Both end:

  ```
  validate: ok; build: ok
  routes: ok (SectionWriting 13 pairs, 6 covering routes; TechnicalReport 25 pairs, 11 covering routes; 6 ms)
  ...
  cases: 4 finding(s) (11 table leaves, 4267 cases, 0 from cases.json; 298 ms)
  LAYERS FAILED: a route or rule finding above (ROUTE/RULE lines); the paths did not run
  exit 1
  ```

- Even with the layers passing, there was nothing to run: the summary says `keep 0 of 0 paths`.
- The nine `PASS paths/gen-*.json` lines come from the run's own `logs/check/summary.txt`. I did not reproduce them.
- No real-agent run was made.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `a/logs/check/validate.txt`: `valid: SectionWriting, TechnicalReport`, no warning. `a/logs/check/build.txt` lists both bundles. `check-a.txt:1`: `validate: ok; build: ok`. The four RULE lines come from the rule layer, not from `validate`. |
| C2 | 0 | The export has no `paths/`, so none of the five expected paths has an answers file and none ran in the rerun. By the run's own record, four of the five had a generated path that passed; the two-fix-round section had none. |
| C3 | 3 | Every stage, decision, person, loop, end and the parallel group is in the chart (see "Expectations"). Nothing in the flow is invented: declined forms go to `abandoned`, an end the source names. |
| C4 | 2 | The primitives and the hierarchy are right. The four agent states have no scripted stand-in (no `scripted/` folder). One prompt asks for data its state is not given. See "Primitives and hierarchy". |
| C5 | 3 | Descriptions are imperatives, outcomes are checkable, and each event names one fact ("The check found fixes listed after maxFixRounds rounds of fixes."). MAPPING.md's Goals ties each composite's outcome to its children. |
| C6 | 3 | Tables only, 20 rules, no code; judged by reading. Spawn keys are fixed per visit: `"section-" + string(item.n) + "-v" + string(state.visit)` (`TechnicalReport/process.fsm.json:767`). Agent loops are bounded by `rounds.max` 3, and the fix loop by `maxFixRounds`. Two weaknesses are listed in the findings. |
| C7 | 0 | No path ran, so no end, child count or final file can be compared. The two copies give the same findings and the same bundle hashes, which does not show that runs reproduce. |
| C8 | 2 | `logs/metrics.json`: wall 1089 s, expert wait 25 s, machine 1064 s (17.7 min), 21 agent calls, 3 rework calls, $5.91. Validate ran 3 times with 2 send-backs, WritePhase was revised once, Check and Verify ran once each. Not a 3: the two send-backs were a dead end (finding 3). |
| C9 | not run | Agent prompts were judged by reading only. |

C2 and C7 are 0 for one cause, the missing paths. This follows the scoring of `runs/v12/s1-purchase-request` and `runs/v12/s4-code-review-skill`.

## Expectations

| Expectation | In the chart | Rerun |
| --- | --- | --- |
| Brief form, at most 8 questions | yes: `Brief` counts non-blank lines, 1 to 8 (`:301`) | no |
| Outline agent and approval loop, comments passed back | yes: `sentBack` sets `outlineComments` and the reason (`:602-609`) | no |
| One child per section, in parallel | yes: one `spawn` over `vars.outline.sections` (`:765`) | no |
| Draft and review loop, two fix rounds, then accepted with notes | yes: `acceptedAsIs` once `fixRounds >= maxFixRounds`, before `sendBack` in the table (`SectionWriting/process.fsm.json:157-172`) | no |
| Results and notes returned to the parent | yes: `sections/<n>.md` and `sections/<n>-notes.md` in shared data | no |
| Assemble in order, introduction, conclusion, appendix | yes: `JoinSections`, `WriteIntroductionAndConclusion`, `AssembleReport` | no |
| Final changes to named sections only, new spawn keys | yes: `skipIf` leaves out sections with no comment (`:780`); keys carry the visit | no |
| Ends `approved` and `abandoned` | yes | no |

By reading, the fix loop counts correctly: the first review sends back at 0, the second at 1, and the third accepts as is at 2.

**Paths expected, against the run's own record** (`logs/check/static.json`, not reproduced):

| Path | Generated | Recorded result |
| --- | --- | --- |
| Happy path | `gen-approved-1` | PASS |
| Outline sent back once | `gen-approved-3` | PASS |
| A section needing two fix rounds | none | – |
| Final changes to one section | `gen-approved-2` | PASS |
| Cancel | `gen-abandoned-1` (final approval, cancel), `gen-abandoned-3` (outline, declined form) | PASS |

## Path checks

There are no path files to judge. I read the generated ones in `static.json`:

- Each pins its `route` and its end, which does tell them apart.
- None pins `children`, `visits`, `files` or `vars`.
- Every one uses a single question ("x") and an outline of one section. So sections running at the same time, outline order, and "only the named sections are redone" were never exercised. In `gen-approved-2` the one section is also the named one, so `skipIf` never had a section to skip.
- The stand-in reviewer always accepts, so notes and the appendix were never produced.
- No `AMBIGUOUS` lines appear, because the check stopped before that step.

## Primitives and hierarchy (C4)

**Right:**

- The requester's three steps are `asks` with an addressee. Decisions are table rules. Joining and assembling are `write`s, not agent work.
- The child publishes its result in shared data, and the join tests `children`, so a failed child ends `childFailed`.
- `WriteSection` and `WriteIntroductionAndConclusion` declare `Write` for their files.
- The composites have one purpose each, with a description and an outcome. `Outline` hands up `subject`, `audience` and `outline`; `OutlineAgreement` hands up `outline`; `Writing` and `Assemble` hand up `report.md`. Leaves inside write each of them. `validate` gave no data-scope warning.
- The child's root declares every parameter as an input, so its agents get the subject, audience and requester's comment from the hierarchy, not from hand-written text.

**Faults:**

- No agent state has a stand-in.
- `WriteIntroductionAndConclusion.md` asks for "the questions it answers", but `questions` is a cell of `Outline` and never reaches `Writing`. The agent must guess the questions from the headings. The writers are not given their question either.

**Tiers and effort**, all inherited from the process root or `Writing`; no `agent.model` anywhere:

| Agent state | Tier | Effort | Fit |
| --- | --- | --- | --- |
| `TechnicalReport/ProposeOutline` | normal | medium | fits: writing against rules |
| `TechnicalReport/WriteIntroductionAndConclusion` | normal | medium | fits: writing |
| `SectionWriting/WriteSection` | normal | medium | fits: writing |
| `SectionWriting/ReviewSection` | normal | medium | fits: judging against rules |

**"Where this state sits":** I cannot quote it. No path ran, so no `agent.*.json` job file exists in either copy.

## Expert answers

All five are honoured. None was overridden.

| Question | Answer | In the library |
| --- | --- | --- |
| `data:change-requests` | a comment per named section, for writer and reviewer | `comment1` to `comment8`, passed to the child as `comment` with `previousText`; both prompts use it |
| `states:last-review:ReviewSection` | one more review after the second fix, its notes kept | third review sends `acceptedAsIs` and sets `remainingNotes` |
| `states:condition:ReviewSection` | the reviewer also checks the requested changes, which win over a bullet | `ReviewSection.md`: "the comment wins: do not ask to undo it" |
| `states:scope:ApproveReport` | only outline sections can be named | the form has section fields only; the introduction and conclusion are written again at each assembly |
| `states:bound:ProposeOutline` | 3 attempts in all | `rounds.max` 3 on every agent state; the engine resets the counter when a rule fires, so outline revisions are not limited |

One flaw beside the last answer: the manifest also offers a `maxAttempts` parameter that nothing reads (finding 5).

## Findings

There are no `FRICTION:` lines, since the export has no `LOG.md`. The phase notes in `logs/merge.json` are the nearest record.

1. **skill, high: the generated paths and stand-ins never reached the export.** Check wrote them in the agent's temporary folder (`static.json`: `/tmp/fsm-agent-jwKZFb/out/processes/SectionWriting/scripted/standins.json`). An agent state keeps only the files it declares, and those were not declared. RESULT.md still prints `PASS paths/gen-approved-1.json` without saying the file is missing, and MAPPING.md:35 cites `gen-abandoned-2`. **Fix:** keep the v1.3 Check, which declares them as outputs and runs the receiver's `check.sh` on `out/`. Make Report's lint refuse a path name that is not in `out/paths/`.
2. **skill, high: the writer and reviewer loop was never run.** RESULT.md says so: "its `sendBack` revision loop and its `acceptedAsIs` exit were not run by any of these paths". `generatePaths` covers the root's ends, its decision branches and its loops through a person, never a child's loop. The v1.3 Verify asks only for a path per root end, so it would not catch this. **Fix:** in `scripts/smoke.mjs` (`generatePaths`), add a target for each bounded loop and each decision branch of a spawned child, with two or more items in the fan-out.
3. **skill, high: a false lint cost about six minutes and changed nothing.** The departure said `rounds.max` takes only a literal number, which is true. The lint refused it as "something the tables do", apparently because `TABLE_FEATURE` matches the word "default" in "(default 3, …)" (`formalize.ts:295`). Detail dropped the departures, Validate sent the work back again, and the next round restored them. From 19:42:23 to 19:48:16 (353 s of 1064 s, 3 agent calls), and the same line still stands three times under "Contested checks". **Fix:** in `departureProblem`, accept a reason naming `rounds.max` or a literal-only field, and match "default" only as a form's `defaults`.
4. **skill, medium: the two check modes disagreed on the same library.** `--static` said `ok, 3 warning(s)`. The default `check.sh` failed on three `NO CASE` lines that `--static` had settled with route data, and on one `SET FAILS`. **Fix:** the current `rankCaseFindings` in `scripts/cases.mjs` gives both modes one severity. Rerun this library on it: `SET FAILS` is now an error in both, and I could not confirm it clears here.
5. **skill, medium: a parameter that does nothing.** `maxAttempts` is in `TechnicalReport/process.json:14` with a description that is not true: changing it changes nothing. The Writing phase noted "If no other phase reads it, the plan should drop it", and nobody did. The departure is also listed for three agent states but not for `ProposeOutline`, which has the same limit. **Fix:** `Plan.md` should say that a bound on failed checks is `rounds.max`, a literal, never a parameter. Merge (`lib/merge.ts`) should refuse a parameter no state reads.
6. **skill, medium: a stale file passes the check.** On a second assembly `introduction.md` and `conclusion.md` already exist, so `written` holds even if the agent rewrote neither. The same goes for `section.md` after a send-back. The expert asked for them to be written again each time. **Fix:** in `WritePhase.md`, have a redone agent step clear or version its file, or compare it with the earlier text.
7. **skill, low: `fixRounds` has no declared type.** The case generator therefore tried it as text and reported `SET FAILS`. **Fix:** in `WritePhase.md`, declare each counter in `cells` with `"type": "integer"`.
8. **skill, low: a prompt asks for data its state lacks.** See the C4 faults. **Fix:** have GapReview compare what each prompt asks for with the state's inputs, and hand `questions` on to `Writing`.
9. **engine, low: the reviewer is offered an event it may not claim.** The chart's `event` enum (accepted, sendBack) is replaced by the table's events, so `acceptedAsIs` is offered too. A reviewer returning it is sent back. **Fix:** let a declared enum that is a subset of the table's events stand.

## Top three changes to Formalize

1. **`.claude/skills/fsm-process-from-description/scripts/smoke.mjs` (`generatePaths`), with Verify in `formalize/processes/Formalize/triggers/formalize.ts`:** prove a child's loops and branches too, over at least two items. Not done yet. It is the one expected path nothing covers.
2. **`formalize/processes/Formalize/prompts/Check.md` and the Check state's outputs:** export the paths and stand-ins and run the receiver's check on them. The v1.3 prompt describes this. It would have made C2 and C7 scorable and completed the stand-ins in C4.
3. **`formalize/processes/Formalize/triggers/formalize.ts` (`departureProblem`):** stop refusing true departures. This removes both send-backs that kept C8 at 2.
