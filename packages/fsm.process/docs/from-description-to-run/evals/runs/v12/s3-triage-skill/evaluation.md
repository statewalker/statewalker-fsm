# Evaluation: s3-triage-skill, v12 (Formalize export)

Evaluator reruns in `/tmp/claude-0/s/095379950585/scratchpad/fzi/v12/s3-triage-skill/eval/s3-triage-skill/` (frozen scripts copy `scripts/`, work copies `a`, `b`, static copy `c`, real-agent copy `d`, generated-path copies `g1`, `g2`), with `FSM_CLI=packages/fsm.process/scripts/cli.mjs`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate a/processes` → `valid: Triage`, no warnings; `cli build a/processes --home bh` → `Triage 788019fe…`; check.sh: `validate: ok; build: ok`. |
| C2 | 0 | The export has **no `paths/` folder**. `check.sh a` (and `b`): `LAYERS FAILED … the paths did not run`. `check.sh --static --paths c` generates only `gen-setupNeeded` and `gen-checkFailed` (`ends 1/9, decision branches 3/49`; 63 `not generated … no schema-minimal output of its agent takes itemAsked`). None of the expected ends (readyForAgent, readyForHuman, wontfix, needsInfo, the needs-info loop) has a path. Run in the export copy even the two generated paths end `failed`: `the agent failed: no scripted stand-in for Triage/ReadSetup` (inspect --history of `a/.home/gen-setupNeeded`). |
| C3 | 3 | MAPPING.md:5-39 maps every stage of the source (setup check, request interpretation, three buckets, pick, resolve, conflict, needs-triage first, gather + redundancy + out-of-scope, recommend, wait for direction, verify, grill loop, unusual-transition flag, the five outcomes incl. three wontfix reasons, quick override with brief question); MAPPING.md:41-55 places the rest (disclaimer as constant `triageDisclaimer`, AGENT-BRIEF/OUT-OF-SCOPE as parameters, needs-info→needs-triage across runs with reason). Engine additions (ChooseAction, ChooseOutcome, RouteOutcome) are each backed by an expert answer. Nothing invented. |
| C4 | 1 | People are `asks` (8 forms); data decisions are table triggers (NeedsGrilling, CheckTransition, RouteOutcome); agent states have tools with `Write` where they write (`comments/*.md`, `context.md`); outside tracker reached by `Bash` through the tracker CLI (expert answer), the gap recorded (RESULT.md:276 "The fakes are descriptions in the model; the export holds no fixture files"). Faults: **no scripted stand-in for any agent state** (no `scripted/`), and the **hierarchy is flat**: 30 leaves directly under the root, no phase composite, no composite `outputs` flowing up. |
| C5 | 3 | Descriptions are imperatives ("Interpret the maintainer's request as one of four actions…"), outcomes checkable ("request names the action, with the item, role and reason…"), events one fact ("The check found the request naming an item."); MAPPING.md "Goals" lists which leaves produce each part of the root outcome. |
| C6 | 2 | Tables only, no code, no imports; agent rounds bounded (`rounds.max 3 → checkFailed`), person loops unbounded with a decline. But check.sh's layers fail: `RULE NO CASE Triage/ReadSetup: setupRead`, `RULE GAP Triage/SettleConflict: 24 of 135 cases match no rule` (request.action other than triage/override, possible from `ChooseAction.itemChosen`, whose `request.action` comes from the form), `RULE AGENT EVENT Triage/ResolveItem` (enum of 5 events, claims accepted: 2), 9 SET FAILS, 24 DATA READ BEFORE WRITE. |
| C7 | 1 | a and b: identical check output (`diff … && echo same`), both LAYERS FAILED; generated paths in the export copies fail identically (`failed`). Only in the static copy with generated stand-ins (`g1`, `g2`): both paths PASS twice with the same route and visits. No expected path exists to reproduce. |
| C8 | 2 | `logs/metrics.json`: wall 1893 s, expert wait 68 s, machine 1825 s; 25 agent calls, 4 rework calls; Analyse ×3, Slice/Detail/Merge ×3 (a GapReview send-back, history line 306 `"event":"sendBack" … "Gap review: work for Triage."`), Plan ×2, Validate 3 rounds, Verify 2, Check 2; 1 question round of 26; $11.02. ≤ 3 validate rounds, but reworks and an end that left 8 of 9 ends unproven. |
| C9 | pass (trivial) | `CHECK_LAYERS=0 check.sh d claude real-setup` (the generated setupNeeded path): `PASS real-setup (setupNeeded)`, `agent.ReadSetup.1.json: claude` (claude-haiku-5-5, small/low); the agent read `trackerConfig` (null), returned `setupNeeded`, `setup.prsInScope=false`, no mapping, no file written — as the prompt asks. No path reaches any other agent state, so no agent loop could be tried. |

Total C1–C8: **15 / 24**.

## Expectations

- Triage roles as ends/decisions, not label copies: met. Ends `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `wontfix` (MAPPING.md:95-110); labels are a constant (`triageUsualMoves`) read by CheckTransition, not states.
- Agent work (categorise, verify, brief) and people (maintainer decisions, grilling rounds): met (Recommend, Verify, PostAgentBrief; Direct, AnswerRound, ChooseOutcome, ConfirmOverride). The reporter's needs-info answers are moved across runs (MAPPING.md:52), backed by the expert's `states:wait:PostTriageNotes` (fact).
- Outside systems: agent outputs `comments/agent-brief.md` … with the disclaimer constant; tracker via its CLI; the missing fixtures recorded in RESULT.md. Met in the chart, but nothing was run against a fake tracker.
- PR branch: as data (`item.kind`), Verify checks a PR's diff; `prsInScope` from setup. Met.
- Ends ready-for-agent/human, wontfix, needs-info: present in the chart; **none run** (C2).

## Agent states, tier and effort

| state | tier / effort | judgement |
| --- | --- | --- |
| ReadSetup, ReadRequest, ListReady, ListAttention, ResolveItem, OpenEvaluation, PrepareOverride, ApplyRoleOnly, ApplyNeedsTriage | small / low (own) | fit: reading, listing, label changes with clear rules |
| GatherContext, Recommend, PostAgentBrief, PostHumanBrief, PostTriageNotes, CloseImplemented, CloseRejectedBug, CloseRejectedEnhancement | normal / medium (from the root) | fit: exploring and writing against rules |
| Verify | big / high (own) | heavy: reproducing a bug is normal/high work; acceptable |
| AskRound | big / high (own) | fits: grilling plus GLOSSARY/ADR modelling |

No `agent.model`, every agent state has a tier and effort.

"Where this state sits" from the C9 run (`d/.home/real-setup/runs/…/instances/root/jobs/agent.ReadSetup.1.json`):

> - Process Triage — Move an issue or external pull request through the triage roles, or show the maintainer what needs attention. Every comment posted to the tracker starts with the AI disclaimer. … Expected outcome: The named item carries the settled state role with one category role, its comment posted, the item closed when wontfix; else the run ended having shown what was asked or said why nothing was applied.

Only the root: with a flat chart no phase gives the agent the context of its stage.

## Path checks

The two generated paths pin a route and visits (`gen-checkFailed`: `ListAttention:revise ×2, ListAttention:checkFailed`; `vars.setup.prsInScope`); no AMBIGUOUS line (distinct ends). paths-needed: `18 crossings, 0 covered`; `branches: 11 decision branches, 0 taken by a path`. No check covers any variable or file crossing a state boundary.

## Expert answers honoured

All 26 answers are honoured in the chart: ChooseAction for an unclear request; notFound end; maintainer grilled (AnswerRound); override category inferred with a default in ConfirmOverride and the wontfix reason asked there (`reason` field, `confirmed` refuses `none` for wontfix); override waits for a yes; conflict asked first (ResolveItem `conflictFound` → SettleConflict before PrepareOverride); refused unusual transition back to ChooseOutcome; already-implemented outcome straight from Direct (`outcomeGiven` → CheckTransition, skipping Verify/grilling); needs-triage applied at start (OpenEvaluation); needs-info ends the run; files left uncommitted (`filesToCommit`, status names them); 3 rounds; usual moves = the transitions paragraph (`triageUsualMoves`). No answer is overridden.

## Findings

1. **skill, high** — Formalize ends `formalized` with 1/9 ends and 3/49 branches run: `not generated` lines are only advisories in Verify. Fix `formalize/processes/Formalize/triggers/formalize.ts` (Verify: send `not generated end …` to Paths for the blocking rule; formalized only when every non-engine end has a passing path) and `.claude/skills/fsm-process-from-description/scripts/smoke.mjs` (build outputs from the rule's `when`; use cases.json rows as stand-ins).
2. **skill, high** — The export carries no `paths/` and no `scripted/` stand-ins, so nothing runs scripted; check.sh exits 1 (LAYERS FAILED) though summary.txt says ok. Fix `formalize/processes/Formalize/handlers/main/formalize.ts` Assemble (export generated paths and stand-ins) and make Check run the routes/cases layers check.sh's default runs.
3. **skill, medium** — Flat chart of 30 leaves; fix `formalize/processes/Formalize/prompts/Plan.md` and `lib/merge.ts` stageSeams (phase composites per source section, with outputs), plus a Validate lint on a large flat root.
4. **skill, medium** — ResolveItem's agent event enum ≠ accepted claims (RULE AGENT EVENT); fix in Detail's WritePhase prompt/`Detail/lib/checks.ts`.
5. **engine, low** — static mode and the default layers disagree on severity (warnings vs LAYERS FAILED); SET FAILS mostly from impossible absent-variable cases. Fix `scripts/static.mjs`/`layers.mjs`.
6. **scenario, low** — criteria do not say how a Formalize export without paths is scored for C2/C7.

No `FRICTION:` lines exist (no LOG.md; the engine record stands in).

## Top three changes to Formalize

1. `formalize/processes/Formalize/triggers/formalize.ts` (Verify): make an unproven non-engine end a send-back to Paths, not an advisory → C2, C7.
2. `formalize/processes/Formalize/handlers/main/formalize.ts` (Assemble) + `prompts/Check.md`: export `paths/gen-*.json` and `scripted/` stand-ins, and run check.sh's default layers in Check → C2, C4, C6, C7.
3. `formalize/processes/Formalize/prompts/Plan.md` / `lib/merge.ts`: group the leaves into phases with outputs → C4 and better agent context.
