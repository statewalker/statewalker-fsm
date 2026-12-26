# Evaluation: fz5 / s3-triage-skill (Formalize export)

I reran everything on two fresh copies, `a` and `b`, in `/tmp/claude-0/s/095379950585/scratchpad/fzi/fz5/s3-triage-skill/eval/s3-triage-skill/`. I used a frozen copy of the skill's scripts and set `FSM_CLI`. The real-agent paths ran on a third copy, `c`. The engine was the working tree at c984c6ef, which includes the table-form re-ask (9bd39fd4) merged after this run. The results equal the run's own (83/83, same ends), so I did not need a rerun on 2e0a08f2's engine. There is no `LOG.md`. C8 is scored from `logs/metrics.json`, `logs/formalize-history.txt` and the run home (`scratchpad/fzi/fz5/s3-triage-skill/home/runs/4e1ff047…`, whose `instances/*/jobs/agent.*.json` hold each agent call's tool events).

The library has **no generated code**. It has two processes, `Triage` and `ItemRoles`, with 39 table leaves and 83 rules, 33 `${}` forms, no `spawn`/`write`, and no handlers or triggers. `logs/residue.json` is `{"states": []}`. The stand-ins are data: 2265 lines of `scripted/standins.json`, played by the fixed `lib/standins.ts`, which is identical to the skill's `scripts/standins.ts`.

**Scores:** C1 3 · C2 3 · C3 2 · C4 3 · C5 3 · C6 3 · C7 3 · C8 2. **Total 22/24.** **C9: pass on both real paths.** The agent loop `real-grill-export` (Grill ×2) took 157 s. `real-bug-to-agent` took 114 s, with one VerifyClaim send-back.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh a`: `validate: ok; build: ok`. `a/logs/check/validate.txt` is the single line `valid: ItemRoles, Triage`. |
| C2 | 3 | **83/83 PASS** on both copies (`a-check.out`, `b-check.out`). The output has no AMBIGUOUS line and no lint line. Every expected end has paths: **ready-for-agent with brief** (`bug-to-agent`, `grill-twice`, `override-with-brief`, `resume-label-left`; `override-without-brief` for the declined brief), **ready-for-human** (`attention-pick-pr`, `grill-once`, `override-human-no-comment`), **wontfix** for each reason (`already-built`, `not-reproduced`, `rejected-pushed`/`-unpushed`/`-push-again`, `override-*-no-comment`), and **needs-info** (`too-little-detail`, `grill-blank-answer`, `grill-same-answer`, `override-notes-*`). The paths also cover `needsTriage`, `declined`, `setupNeeded`, `answered`, `failed` and `checkFailed`. Loops: grilling (`grill-twice` Grill ×3), the reporter loop (ItemRoles `role-two-replies`, `role-same-reply`; across runs, `resume-label-left`), and every agent's `rounds` (23 `bound-*`, 23 `sendback-*`). `logs/coverage.json` is now filled (fz4's finding 4 is fixed). The only untaken pairs are 8 ItemRoles maintainer moves (`RESULT.md` "Coverage"). |
| C3 | 2 | `Triage` is faithful. It has every step of "Triage a specific issue or PR", the override, the attention list (buckets, counts, `[PR]`/`[issue]` tags and oldest first, all in `PickItem`'s `${}` message: `…sortBy("createdAt")…`), the conflict check, resume from notes, the disclaimer in every posting rule (`trim(files[…]).startsWith(constants.disclaimer)`), and the `.out-of-scope/` push only with approval. Roles are ends and decisions (`RouteOutcome`, `RouteWontfix`). The PR branch is the `prsInScope`/`trackerConfig` parameter (ReadItem's diff, VerifyClaim's PR case, `attention-pick-pr`). **−1:** `ItemRoles` (`processes/ItemRoles/process.fsm.json`) copies the label list as states: `Unlabeled`, `NeedsTriage`, `NeedsInfo` and the role ends, each one a maintainer form whose answer moves the "item". `expectations.md` bullet 1 calls out exactly this copy. The process describes itself as "It changes nothing in the tracker" (`ItemRoles/process.json`), and nothing starts or updates it from `Triage`. The expert's answer only asked that a run end at needs-info and a later run resume from the notes (`states:needs-info-wait`), and `Triage` already does that (`CheckPriorNotes`/`ResumeNotes`). The run also left the 8 ItemRoles pairs above as "a gap to fill". |
| C4 | 3 | The maintainer's steps are 8 `asks` in Triage (PickItem, ResolveRoleConflict, GiveDirection, ReviewVerification, AnswerGrilling, ConfirmOverride, OfferBrief, ApprovePublish). Every decision is a table (CheckMapping, RouteRequest, CheckRoleConflict, CheckPriorNotes, RouteVerified, RouteOutcome, RouteWontfix). The 21 agent states each have a prompt, stand-in rows and their tools: `Write` where a file is an output, `Bash` for the tracker, and `Skill`+`Read`+`Edit` in Grill. The source has no timed wait and no per-item work. |
| C5 | 3 | Descriptions are imperatives. Outcomes are facts the rules check against evidence: roles are read back from the tracker (`outputs.trackerRoles == ["ready-for-agent"]`), file headings use `containsLoose`, and ListItems' rule requires ISO dates and external PRs only. Each composite's outcome comes from its children (MAPPING Goals). Every expert answer is honoured (list below). |
| C6 | 3 | There are 0 code lines (`logs/code-size.json`). Rules read only their declared keys (validate is clean). Agent loops are bounded by `rounds` (max 3, then `checkFailed`). The person loops (grilling, NeedsInfo) are unbounded by design. `scripted/index.ts` imports only the fixed player. |
| C7 | 3 | Both copies printed the same 84 lines (`diff a-check.out b-check.out`: no difference). Every path's `instances/*` data tree (`diff -rq -x log -x jobs -x snapshot.json -x blobs`) and `world/` (outside `.git`) is identical. Each path has one instance and no children. |
| C8 | 2 | `metrics.json`: wall 3130 s, expert 45 s, **machine 3086 s (51.4 min)**, **$12.07**, 20 agent calls, 4 rework calls, 1 question round (13 questions). **Verify ran twice**: its first check failed 9 paths, and it sent the run back to Chart (`formalize-history.txt:409`, `toChart`). That caused a second Chart → Build (Paths) → Verify round of about 715 s. Paths had already found and fixed this fault in a scratch copy but could not report it (Time analysis). The other two reworks are format refusals of a question list (`:793` ListSystems, `:840` ListStates: "a question lacks id, about or question"), as in fz4. 2 check runs plus 4 reworks = 6 attempts, so 2. |
| C9 | pass | **`check.sh c claude real-grill-export`: `PASS real-grill-export (readyForAgent)`**, 157 s, 9 real calls. Grill asked 4 questions, each with a recommended answer. It recorded the maintainer's answers and the recommendations it applied as separate sections. It added **Export** to `GLOSSARY.md`, left uncommitted as the expert asked (`git status`: ` M GLOSSARY.md`). Its second visit ended `shaped`. The fake tracker's `items/43.json` ends with `agent-ready`, `type: feature` and one comment starting with the disclaimer. The brief has 17 testable acceptance criteria and an out-of-scope list. `Skill` still answers `Unknown skill: grilling`/`domain-modeling`, but the prompt's new fallback reads `<checkout>/.claude/skills/<name>/SKILL.md`, so `missingSkills` is `[]` (fz4's finding 3a is fixed). **`check.sh c claude real-bug-to-agent`: PASS** (readyForAgent), 114 s. VerifyClaim reproduced the crash in a throwaway clone (`TypeError: Reduce of empty array…` at `src/listing.mjs:3`) but was **sent back once**. Its first output had no `codePath`, and the rule demands `outputs.report.contains(outputs.codePath)`, an exact `contains` (fz4's finding 3b, still open). The second call passed. Tracker log: view, `--add-label triage`, view, then the brief and the labels `agent-ready` + `type: bug`. |

## Path checks

- Each hand-written path pins what makes it distinct: a route with `!State` negatives (`role-bug-refused`: `!NeedsInfo`; `sendback-*`: `!ResolveRoleConflict`, `!Grill`) and `visits` on every loop. `files` checks hold the comment's own text (`"@guest-771"`, `"/blob/next/…"`, `"!://"` for the unpushed entry), and `!file` checks hold where a comment is dropped. check.sh printed no AMBIGUOUS line.
- The weak checks are harmless. `vars` like `trackerRoles: ["ready-for-agent"]` on a `readyForAgent` path repeat the end. The scripted `files` checks on comments check what the stand-in wrote; they still tell the paths apart. Only the `real-*` paths check the fake tracker (`fixtures/.server/items/<n>.json` with `!"triage"`), which is right: stand-ins do not change the tracker.
- 46 of 83 paths (55 %) are the generated `bound-*`/`sendback-*` paths of the engine's `rounds`, one pair per agent state. They are correct, and generated rather than written (fz4 finding 2). They now dominate the check's run time, twice per Verify (finding 3).

## The tables and the stand-in rows

**The tables are correct and readable.** Each rule I traced matches the source and the answers:
- `GiveDirection`: `implementedAgreed` only for wontfix as already implemented; it skips verification, as the expert ruled in `gap:conflict:I58+I61`.
- `RouteVerified`: failed or insufficient detail goes to `ReviewVerification`, as in `states:verify-failed`.
- `VerifyClaim`: `notApplicable` holds exactly for an enhancement issue, as in `states:verify-enhancement`.
- `ConfirmOverride`: it carries `commentWanted`/`commentChanges`, as in `states:override-comment`.
- `ApprovePublish`: on a decline, `CloseRejectedEnhancement` names the path and the reason, as in `Q-repo-publish`.

The `${}` forms remove fz4's whole residue: PickItem's buckets and counts, and GiveDirection's recommendation. There are two blemishes:
- `VerifyClaim`'s one rule packs six conditions behind one `message`. A real agent sent back reads all six to find the one it broke.
- `outputs.report.contains(outputs.codePath)` is an exact match on agent-written text (C9).

**The stand-in rows are sound, and there is one world.** Rows are keyed by `itemRef` (ReadItem 11, Recommend 11, VerifyClaim 10), not by request text. Each `ReadItem` row's state roles agree with `fixtures/.server/items/<n>.json` through `docs/agents/triage-labels.md`: #43 `triage` maps to `needs-triage`, and #49 `triage`+`agent-ready` is the conflict. fz4's catch-all rows are almost gone: only TellSetup and StartTriage have one, and their result picks no branch. The `bound-*`/`sendback-*` rows (`attempt: 1`, "malformed once (generated)") are what those paths need.

## Expert answers: honoured or not

All 13 answers are honoured:
- `Q-tracker`: `gh --repo`, and the repository falls back to the checkout's remote.
- `Q-config`: config and mapping are parameters; with no mapping the run goes to `TellSetup`, with no guess.
- `Q-reference-docs`: `agentBriefGuide`/`outOfScopeGuide`, with the minimum headings checked when `guideFound` is false.
- `Q-repo-publish`: `ApprovePublish` → `PublishRejection` (the entry only); a decline gives the reason and the path; glossary and ADR changes stay uncommitted (C9).
- `Q-skills`: the Skill tool, then Read, then the text's own method, and `grillingMessage` names the skills it did not find.
- `states:needs-info-wait`: the run ends at `needsInfo`, and `ResumeNotes` takes it up later.
- `states:needs-triage-first`: `StartTriage` applies needs-triage, and an override skips it.
- `states:verify-failed`, `states:verify-enhancement`, `states:override-comment`: as in the tables above.
- The three `gap:conflict` answers: wontfix is recommended and the maintainer directs; on an override the named role settles a conflict and `PlanOverride` flags it; needs-info ends the run.

The one doubtful construct, `ItemRoles`, is not demanded by any answer (C3).

## Time and cost against fz4/s3

| | fz4/s3 | fz5/s3 | change |
| --- | --- | --- | --- |
| machine time | 2254 s (37.6 min) | **3086 s (51.4 min)** | +832 s (+37 %) |
| cost | $11.29 | **$12.07** | +$0.78 |
| agent calls / reworks | 18 / 2 | 20 / 4 | |
| Chart | 577 s, $2.79 (1 call) | 503 s, $2.90 (2 calls: 455 s + 50 s) | −74 s |
| Code (WriteCode) | 60 s, $0.58 | **skipped** (no residue) | −60 s |
| Paths (WritePaths) | 804 s, $3.14 (1 call) | **1164 s, $4.04 (2 calls: 912 s + 251 s)** | +360 s |
| Verify | 237 s, $0.12 (1 round) | **807 s, $0.36 (2 rounds: 394 s + 413 s)** | +570 s |
| paths | 68 | 83 (46 generated) | |
| result | 24/24, C9 pass | 22/24, C9 pass | |

The history and the run home explain exactly where the time went:

1. **Chart 1 (08:14:32–08:22:07) declared a fault no check of its own can see.** It made `trackerRoles`/`trackerCategories` *required* outputs of the posting states (`ApplyNeedsTriage`, `PostAgentBrief`, `PostHumanBrief`, `PostTriageNotes`, `Close*`). The engine refuses a first visit whose required outputs do not change ("declared outputs did not change"), and on an override (and on `roles-conflict-settled`) `ApplyOverride` or `StartTriage` had already set the same roles. So 9 paths ended `failed`.
2. **Paths 1 (08:22:08–08:37:20, 912 s, $3.17) found the fault, fixed it in a copy, and threw the fix away.** `instances/root.9/jobs/agent.WritePaths.1.json` shows the sequence:
   - It wrote the fixtures (a fake `gh` over per-item JSON files, a repository with PR branches, a bare remote), the stand-in rows and the paths.
   - Against `WritePaths.md:82` ("never every path: the parent's Verify runs them all next"), it then ran **all 83 paths** in parallel scratch copies (`/tmp/wp/w?`).
   - It hit the refusal and read the engine's `src/core/outputs.ts` and `instance.ts`.
   - It wrote `/tmp/wp/fixchart.py`, which sets `required: false` on those two variables under `ApplyOutcome`, and ran all 83 again: "With that one chart change, all 83 pass and none are ambiguous."
   - Paths may write only `out/paths` and `out/fixtures`, and has no output for a chart fault. Its `submit_outputs` carried only `written`, so the finding died with the call.
3. **Verify 1 (08:37:21–08:43:55, 394 s) rediscovered the same fault.** It ran the full check of 83 paths and got 9 FAIL. It then read `outputs.ts`/`instance.ts` again and wrote the verdict `fault: chart` with the fix Paths had already proven (`formalize-history.txt:409`).
4. **The second round, about 715 s and $1.4, only redid known work.**
   - Chart 2 took 50 s to change the flags.
   - Build re-ran Paths in full because the chart had changed. Paths 2 (251 s, $0.87) got **no reason** ("no reason" in its prompt). It re-read the charts and the model, noted "The charts already have the outputs made optional", reran 14 paths in two variants, and rewrote the index.
   - Verify 2 (413 s) ran all 83 paths again and returned `verified`.
5. **The check itself is slow at this size.** Verify's check of 83 paths took about 6 min in each round. My two reruns of the same 83 paths took 201 s and about 220 s (`a/logs/check/validate.txt` 09:01:37 to `summary.txt` 09:04:58). The run's machine was probably loaded, but even at 200 s, 55 % of it is the 46 `bound-*`/`sendback-*` paths, which re-prove the engine's `rounds` once per agent state.

Without the lost round (point 4), machine time would have been about 3086 − 715 ≈ 2370 s, near fz4's 2254 s, with Code gone and the check larger. The extra cost is all Paths (Opus, +$0.90) and Verify.

## Findings

1. **skill (Formalize Paths → Chart), high.** Paths can find a chart fault and prove the fix, but it cannot report it. This run lost about 12 min and $1.4 to one: Verify's full check, a second Chart, a second Paths with no reason, and a second full check. This holds although WritePaths' log says "With that one chart change, all 83 pass". **Fix:**
   - Give `WritePaths` an optional output `chartFault` (the failing paths plus the reason, with the change it proved) in `formalize/processes/Paths/process.fsm.json` and `prompts/WritePaths.md`: "when a path fails because of the chart, not your rows, return `chartFault` with the fix you proved; do not work around it".
   - Route it in `formalize/processes/Formalize/process.fsm.json` from Build (Paths published with `chartFault`) to Chart with that reason, before Verify.
   - In the Paths handler (`formalize/processes/Paths/handlers/main/paths.ts`), when Paths runs again after a Chart change, hand it the chart's reason, and keep its files when the chart's changes touch no route, ask or event (here only `required` flags changed, and Paths 2 confirmed that nothing of its own had to change).
2. **skill (Chart rules) and engine, high.** The fault is invisible until a run: a *required* output that an earlier state on some route can already have set to the same value makes the state fail with `declared outputs did not change`. A read-back role is the typical case. **Fix:**
   - In `formalize/processes/Formalize/prompts/Chart.md` (and `.claude/skills/fsm-process-from-description/reference/tables.md`), add: "an output another state on a route into this one also writes (a role read back, a status) is `required: false`; check its value in the rule instead".
   - In the engine's validator (`packages/fsm.process`, validate), warn when a leaf's required output variable is also an output of a state that can precede it.
   - Recurring from fz4 (3b), in the same Chart rules: compare agent-written phrases with `containsLoose`, never `contains`. `VerifyClaim`'s `report.contains(codePath)` sent the real agent back in C9 again. Also give each condition of an agent rule its own message (a send-back rule per condition), so a real agent learns which one failed.
3. **skill (Verify and the check), medium.** Each full check of 83 paths took about 6 min in the run, and 46 of those paths are generated `bound-*`/`sendback-*` paths that re-prove the engine's `rounds` per agent state. WritePaths ran the full set twice besides, against its prompt. **Fix:**
   - In `.claude/skills/fsm-process-from-description/scripts/check.sh`, run paths in parallel (`CHECK_JOBS`, one home each; WritePaths already shards this way in `/tmp/wp`).
   - In `formalize/processes/Paths/handlers/main/paths.ts`, generate the rounds pair for one or two agent states, plus one per state whose rule differs in kind, not for all 23.
   - In `formalize/processes/Formalize/prompts/Verify.md`, on a second visit after a chart-only fix, run the paths the reason names first and the full set only if they pass.
4. **scenario/skill, low.** `ItemRoles` copies the label lifecycle as forms that change nothing in the tracker (C3), and nothing drives it from `Triage`. **Fix:** in `formalize/processes/States/prompts/ListStates.md`, do not model a second process for a role lifecycle the source's own run already moves; record "needs-info returns to needs-triage once the reporter replies" as the resume path of the next run (which `CheckPriorNotes`/`ResumeNotes` already are). Alternatively, if the process is kept, fill its 8 uncovered pairs, since RESULT.md itself says each "needs no real agent … only one more scripted path".

From fz4, the zero-code residue (finding 1), the coverage measurement (finding 4) and the grilling-skill fallback (3a) are fixed. The parallel self-check in Paths (finding 2) and exact `contains` (3b) are still open. There are no `FRICTION:` lines in the export: Formalize has no place where a stage records friction, so findings 1 and 3 rest on the agent jobs' tool events and texts.
