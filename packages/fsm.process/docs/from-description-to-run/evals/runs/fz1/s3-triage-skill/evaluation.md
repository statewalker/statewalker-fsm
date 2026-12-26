# Evaluation: fz1 / s3-triage-skill (Formalize export)

The evaluator reran everything on two fresh copies (`/tmp/claude-0/s/095379950585/scratchpad/fzi/fz1/s3-triage-skill/eval/s3-triage-skill/a` and `b`), using a frozen copy of the skill's scripts and `FSM_CLI` set. There is no `LOG.md`, because this is a Formalize export, so C8 is scored from `logs/metrics.json`, `logs/formalize-history.txt` and the run's own home (`scratchpad/fz-home/s3/runs/987081b3…`, whose job files hold the agents' full events).

This run used Formalize **before** commits 3781e7c1, 8ad1bb34 and 362bec6c. It is judged as it stands. The Formalize suggestions below say which of them later commits already address.

**Scores:** C1 3 · C2 3 · C3 3 · C4 3 · C5 2 · C6 3 · C7 3 · C8 1. **Total 21/24.** C9 **pass** (two real-agent paths).

Machine time was 74.8 min, against 22.5 min for the skill session i17/s3. That session scored 22/24 with C9 pass.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh a`: `validate: ok; build: ok`; `logs/check/validate.txt` is `valid: Triage` with no warning line; no MISSING PROMPT. The export's own `logs/validate.txt` is stale (it is from before the code); RESULT.md says so. |
| C2 | 3 | 42/42 `PASS` on both copies (`a.out`, `b.out`), with no AMBIGUOUS line and no mapping-lint line. Every end of `expectations.md` has a path: ready-for-agent (`agent-brief`, `override-brief`, `grill-twice`), ready-for-human (`pr-human`, `override-human`), wontfix (`wontfix-implemented`/`-bug`/`-enhancement`, `override-wontfix`), needs-info (`needs-info`, `grill-exit`, `override-info`). Further ends: needs-triage, listed, setupMissing, stopped, checkFailed (`apply-bounced`) and failed ×3. Loops: grill ×2, its bound, the reply return ×3. |
| C3 | 3 | MAPPING.md quotes every stage, decision, person and conflict of the source, and each maps to a state. The roles are the ends and decisions, not copied states (`ReadyForAgent`…`NeedsTriage`; `ChooseOutcome`, `ChooseWontfixReason`). PRs are handled by the item kind (`pr-human`, `needs-triage-progress`, `direction-decline` for a collaborator's PR). The tracker is modelled as a `gh` fake, with the disclaimer checked on `comment.md` and read back in `ApplyOutcome`. The gap is recorded: RESULT.md "Untested" says the tracker calls never ran in scripted paths. `ClarifyRequest` and `AnnounceChanges` rest on answers Q11 and Q6. Declines go to one `stopped` end. The frontmatter and `/setup-matt-pocock-skills` are declared out of scope, each with a reason. |
| C4 | 3 | The maintainer's steps are forms (`handlers/main/triage.ts`). Routes are triggers. The 20 agent states each have a prompt and a stand-in, with `Write` (and `Bash` or `Skill` where needed: `AskRound`/`RecordRound` carry `Skill`). The tracker is written in exactly one state (`ApplyOutcome`). There is no wait and no per-item work in the source, so no timer and no child process. The reporter's reply comes between runs, which MAPPING.md "Moved" argues. |
| C5 | 2 | Descriptions are imperatives and outcomes are checkable (`process.fsm.json:80-132`). The event lint is clean. **Fault:** an expert answer was overridden. Q1 says "No fixed cap: rounds continue until the maintainer considers the request in shape or stops", yet `logs/model/states.json:187` gives `{from: RecordRound, back: AskRound, bound: 20}` and the chart ends grilling at `roundsExhausted` (`triggers/triage.ts:538`), going on with the last direction given. Path `grill-bound` posts an agent brief for a request not in shape. RESULT.md flags it itself ("Grilling has a cap the answer did not ask for"). Q2 ("No limit") was also given `bound: 20` in the model (`states.json:188`), though no state enforces it. Q12 was raised in analysis round 3 and never asked: Gaps settled with it open and assumed "only the role, no comment". |
| C6 | 3 | Only `@statewalker/fsm.process/triggers` is imported (`triggers/triage.ts:4`). Triggers read their watch keys and return one event each. Round counts come from `rounds.json`'s length, not from increments. Retry counters are assigned by the triggers and reset on success. Handlers write fixed files and open forms. The person-free revise loops are bounded (`checkFailed`). |
| C7 | 3 | Both copies gave the same 42 lines. For every path the `instances/*/data` trees are byte-identical between `a` and `b` (`diff -rq -x log -x jobs -x snapshot.json` is empty). The job files differ only in timestamps and the home path. No path spawns children. |
| C8 | 1 | `metrics.json`: wall 4645 s, expert 156 s, **machine 4489 s (74.8 min)**, $24.27, 30 agent calls, 8 rework calls. `rootVisits` give Build 3, Assemble 3 and Verify 3 (three check runs), plus 2 question rounds (22 and 4 questions). There were three dead ends: a whole Build round for an invented stand-in world, about 10 minutes of Verify waiting on two stuck paths, and the same WriteCode send-back twice. See the time analysis below. |
| C9 | pass | `check.sh a claude override-human`: `PASS override-human (readyForHuman)`, real agents in CheckSetup, InterpretRequest, FetchItem, AssessOverride and ApplyOutcome. The fake's `log.jsonl` shows views only, then `edit --add-label human-ready --remove-label "triage: needed"`, with no comment. `check.sh b claude agent-brief`: `PASS agent-brief (readyForAgent)`, with 8 real agents (GatherContext, Recommend, VerifyClaim, WriteAgentBrief…). The log shows only reads up to seq 6, then `comment` 910001 (starting with the disclaimer), then `edit` (agent-ready), then a read-back. Nothing was written before the direction, and the comment came before the label change. `verification.json` reproduced the bug in a worktree at `7d09784` (code path `src/frost.js:6`), and `comment.md` is a full brief with acceptance criteria. |

## Path checks

- The 42 paths pin what makes each one distinct: routes with `!State` steps, `visits` on loops, `vars` for `direction`, and `files`. check.sh printed no AMBIGUOUS line.
- **Some checks are vacuous.** 16 paths check `fixtures/.server/log.jsonl` for the absence of `"op":"comment"`/`"edit"`/`"close"` (for example `paths/override-refused.json:15`). Scripted stand-ins never call the fake `gh`, so these checks pass on every path, including those that "post". RESULT.md says this itself ("the paths' checks that nothing was commented, edited or closed therefore hold trivially").
- No `real-*` path was exported, although RESULT.md's "Next step" asks for some. The two real runs above were picked by the evaluator.

## Expert answers: honoured or not

These answers are honoured: cast:who-answers-grilling (maintainer), data:override-confirmation / Q6 (announce, then act: `AnnounceChanges` is code), data:override-brief-content, Q-tracker (gh), Q-tracker-config (parameters), Q-reference-docs, Q-repo-writes (uncommitted, in `status`), Q-adr-location, Q-skills, Q-post-issue, Q3, Q4, Q5 (`directedWithoutVerification`), Q7 (`roleList`), Q8 (no write before direction, confirmed by the real run's log), Q9 (`override-wontfix-asked`), Q10 (`override-no-category`), Q11 (`ClarifyRequest`) and the four `gap:conflict` answers.

Two answers are **overridden**:

- **Q1** gets a cap of 20 rounds, then goes on with the last direction (C5).
- **Q2** gets `bound: 20` in the model only. The chart follows the answer, since no state counts the turns.

**Q12** was left open: it was raised in round 3, never asked, and assumed.

## Time analysis (Code 1602 s in 4 calls, Verify 1195 s in 3 rounds)

This is from the history and the job files of the run home. Code and Paths run in parallel inside Build.

| When | Stage | Duration | What happened |
| --- | --- | --- | --- |
| 04:05:33 | Code r1, WriteCode call 1 | 11.8 min | 89k output tokens, 32 Bash calls. It never saw `out/fixtures/` or `out/paths/`: the code-r1 job's input files are only source, model, events and the two charts, because Paths ran beside it. So it **invented its own world** (`scripted/world.json`, `judgments.json`: repositories shop, harbor and quiet). It then wrote and ran 40 smoke paths of its own. |
| 04:17:23 | Code r1, call 2 (revise) | 35 s | The check refused `written` naming `out/logs/validate.txt` ("written names out/logs/validate.txt, outside out/processes/…"), although the prompt asked for that log. Nothing else changed. |
| 04:17:58 | **Verify 1** | 2.8 min | → `toCode`. Every path but `setup-missing` failed: CheckSetup's stand-in threw, because the stand-ins' world did not match Paths' fixtures (main, plain, moved, no-labels), and the parser did not read the fixtures' wording. |
| 04:20:44 | Code r2, call 1 | 9.3 min | Rebuilt world.json and judgments.json from the fixtures and fixed CheckSetup's parsing. It then ran **every path itself**, split across copies ("40 of 42 paths pass"), duplicating Verify. |
| 04:30:00 | Code r2, call 2 (revise) | 4.9 min | **The same** `written`/`validate.txt` refusal again. The agent re-ran the paths before resubmitting an unchanged `written`. |
| 04:35:01 | **Verify 2** | 14.0 min | Its first `check.sh` (under `timeout 580`) hit the agent's Bash limit. Two paths, `conflict-override` and `override-wontfix-asked`, sat on an open `override` form with no answer left, each waiting out the 300 s `CHECK_LIMIT`. The agent reran with `CHECK_LIMIT=45` in the background → `toPaths`. Those two paths lacked `"proceed": true`, and `wontfix-implemented` was AMBIGUOUS with `clarify-item`. |
| 04:49:00 | Paths r2 | 3.3 min | Added `proceed`, and `!ClarifyRequest` to `wontfix-implemented`. |
| 04:52:17 | **Verify 3** | 3.2 min | 42 PASS → `verified`. |

What each round fixed:

- **Verify 1** fixed the stand-ins' world (Code), a fault caused by running Code and Paths in parallel.
- **Verify 2** fixed two answer scripts and one ambiguous route (Paths).
- **Verify 3** confirmed.

About 24 of the 46 minutes of Build plus Verify were avoidable:

- Code round 2 entire: 14 min.
- The two `validate.txt` revises: 5.5 min.
- The ~10 min Verify 2 spent waiting on open forms.

In that light, the 75 min of machine time is mostly the analysis (ListStates 782 s in 6 calls) plus these reworks.

## Findings

1. **skill (Formalize), high.** Code is built blind to the fixtures. Build runs Code and Paths in parallel (`formalize/DESIGN.md` §8), and `processes/Code/prompts/WriteCode.md` "Fakes" only says the fixtures are written by Paths. So a stand-in that needs a copy of a fake invents its own world, and the first Verify fails almost every path. **Fix:** in Build, run Paths first (it owns `out/fixtures/`), or split out a Fixtures step before both children. Hand the fixtures to Code (`Build` handler: include `out/fixtures/**` and `out/paths/*.json` in Code's `files`). In `WriteCode.md`, add: "the stand-ins' JSON copies are built from `out/fixtures/`, never invented". **Not addressed** by 3781e7c1, 8ad1bb34 or 362bec6c. 3781e7c1 gives children `context` with sibling parts, which tells Code that Paths owns the fixtures but gives it no fixtures.
2. **skill (Formalize) and engine (check.sh), high.** A path waiting on an open form burns the whole `CHECK_LIMIT`. In Verify 2 two paths cost about 600 s and pushed the check past the agent's Bash limit. check.sh already finds "form … is open and the path has no answer left" (`scripts/check.sh:71`), but only after the limit. **Fix:** in check.sh's wait loop, stop a scripted path once the run is waiting, a form is open, and every answer for it has been played. In `processes/Formalize/prompts/Verify.md`, run scripted checks with `CHECK_LIMIT=60` and the Bash call's `timeout` at 600000. **Not addressed** (362bec6c only trims what Verify reads).
3. **skill (Formalize), high (already fixed).** An expert answer was overridden by a forced bound. The States check demanded a whole-number bound on the maintainer's grilling loop, against Q1 "No fixed cap", and on the reply loop, against Q2 "No limit". The chart then invented `maxRounds` 20 and a `roundsExhausted` exit that posts a brief for an unshaped request (`grill-bound`). **Addressed by 8ad1bb34**: a loop through a person, or a loop an answer says has no limit, passes with `bound: null` (`processes/States/triggers/states.ts`, `ListStates.md`, `WritePaths.md`).
4. **skill (Formalize), medium.** The Code stage re-runs every path itself (40 smoke paths in round 1, all 42 twice in round 2), duplicating Verify, and once reran them only to resubmit an unchanged `written`. **Fix:** `processes/Code/prompts/WriteCode.md` "Validate": "Run validate only; do not run paths (Verify runs `check.sh`); a send-back about `written` alone changes only `written`." **Not addressed.**
5. **skill (Formalize), medium (already fixed).** The `written` check refused `out/logs/validate.txt`, which the prompt asks for, and cost a revise in every Code round (2 × here). **Addressed by 362bec6c** (change 2: `VALIDATE_LOG` allowed in `written`; Build gives a later round no `out/logs/` file).
6. **skill (Formalize), medium.** A question raised in the last analysis round is never asked. Q12 appeared in round 3, and `Gaps` returns `settled` whenever `analyseRounds` reaches its limit (`processes/Formalize/triggers/*.ts:142`), so it was silently assumed. **Fix:** let `Gaps` ask once more when the open questions are new in the last round (not re-asked), and make Report list them as "assumed without asking". **Not addressed.**
7. **skill (Formalize Paths), low.** Some negative checks are vacuous. Checks on the fake's `log.jsonl` (`!"op":"comment"`) cannot fail when stand-ins never call the fake. **Fix:** in `processes/Paths/prompts/WritePaths.md`, check only files a stand-in writes, and put tracker-log checks in `real-*` paths. Also have Paths write at least one `real-*` path per kind of outside write (RESULT.md's "Next step" asks for them, but none was exported).
