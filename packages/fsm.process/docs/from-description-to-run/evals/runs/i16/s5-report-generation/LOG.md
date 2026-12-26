# LOG — eval i16 s5-report-generation

Start: 00:26:27

| time | action | command | result |
| --- | --- | --- | --- |
| 00:26:27 | pnpm install at repo root | `pnpm install` | done in 12.6s (2 bin warnings for vscode app) |
| 00:26:40 | read SKILL.md | `cat .claude/skills/fsm-process-from-description/SKILL.md` | 6 steps, branch files listed |
| 00:27:00 | read source | `cat evals/scenarios/s5-report-generation/source.md` | person (requester), agents (assistant, writer, reviewer), per-item parallel sections, loops |
| 00:27:30 | read chart.md, code.md, testing.md | `cat reference/{chart,code,testing}.md` | read |
| 00:28:00 | read branch files people.md, agents.md, children.md, shapes.md (cancel), skipped outside.md, waits.md (no outside system, no wait) | `cat reference/...` | read |
| 00:29:00 | read example (MAPPING, Talk, Programme, Notes, paths, check.sh) | `cat example/...` | read |
| 00:29:24 | step 1: wrote MAPPING.md (stages, moved sentences, two-sentence conflict, routes, Cast, Goals) | `cat > MAPPING.md` | written |
| 00:30:06 | step 2: wrote Report and Section charts and manifests; validate #1 | `$FSM validate processes` → logs/01-validate.txt | only P1 and A3, as the skill expects |
| 00:30:44 | step 4: Report triggers and handlers | `cat > processes/Report/...` | written |
| 00:31:06 | Report prompts (Outline, Frame) and stand-ins | `cat > ...` | written |
| 00:31:48 | Section triggers, handler, prompts (Draft, Review), stand-ins; validate #2 | `$FSM validate processes` → logs/02-validate.txt | 1 warning P11: Sections handler reads `questions` undeclared |
| 00:31:53 | declared `questions` input of Sections; validate #3 | `$FSM validate processes` → logs/03-validate.txt | `valid: Report, Section`, no warnings |
| 00:32:38 | step 5: wrote 11 paths | `cat > paths/*.json` | written |
| 00:33:13 | check.sh #1 (scripted, all paths) | `CHECK_LIMIT=90 check.sh .` → logs/04-check.txt | 11/11 PASS, no AMBIGUOUS, no MAPPING lacks |
| 00:33:35 | step 5b: wrote paths/real-changes.json (final changes to section 1, asking for restic) | `cat > paths/real-changes.json` | written |
| 00:33:39 | check.sh #2: dry run of the real path, scripted | `check.sh . scripted real-changes` → logs/05-check-dry-real-changes.txt | PASS |
| 00:33:45 | check.sh #3: real agent, detached | `check.sh . claude real-changes` → logs/06-check-claude-real-changes.txt | running |
| 00:34:49 | check.sh #3 finished (real agent, claude) | logs/06-check-claude-real-changes.txt | PASS real-changes (approved); 9 agent jobs ran on claude; every real reviewer accepted on first look |
| 00:35:10 | read real job files for verdicts | `node -e ... agent.Review.*.json` | root.1–3: verdict accept |
| 00:35:25 | step 6: wrote RESULT.md (summaries, counts, ambiguities, untested) | `cat > RESULT.md` | written |
| 00:35:42 | commit and push the work folder | `git add <work>; git commit; git push` | pushed to claude/fsm-eval-i16-s5-report-generation |

## FRICTION

- FRICTION: the source says the requester "cancels at the outline"; the skill has two readings ready (a form decline, people.md; or "cancel at any point", shapes.md, which would add a withdraw form to the agent's outline drafting) and does not say which "at the outline" means. Did instead: read it as declining the outline approval form only; recorded in RESULT.md.
- FRICTION: the brief form can be declined (people.md: "every form can be declined"), but the source names cancelling only at the outline and the final approval. people.md's "a source limiting it in time sends an earlier decline there and gives a later one a new end" reads as if it applies, yet the source's limit is by step, not time. Did instead: routed the brief's decline to `abandoned` (status withdrawn), own path `abandon-brief`.
- FRICTION: the real-agent step (agents.md, 5b) asks to "prefer a path through an agent loop, forced by real input", but a reviewer loop (AI reviewer asking for fixes) cannot be forced by honest input: the real reviewers accepted every section at once. Did instead: drove the requester's change loop (final changes to one section) with the real agent and listed the reviewer loop, acceptedAsIs and all check bounds as untested by the real agent.
- FRICTION: agents.md's path rules for bounds ("each loop with no person reaches its bound on a path … bounds sharing one end and route share one") are unclear when two bounds in one child share the end (`childFailed`) but not the route (Draft vs Review). Did instead: one path per bound (`draft-bound`, `review-bound`), plus `outline-bound` and `frame-bound` for the root's `checkFailed`.
- FRICTION: the skill is silent on how to key a later round's children when only some items are redone (children.md shows `notes-<i>-r<round>` but not where the round comes from when the spawning state is re-entered from a later step). Did instead: round = `ctx.visit` of `Sections` (handlers set values, never increment), spawning only the keys in `redo`.
- FRICTION: agents.md says the writer's trigger "clears the reviewer's outputs (`assign: { verdict: undefined, notes: undefined }`)" but does not say this is allowed from another state's trigger when those variables are the reviewer's declared agent outputs (A2). Did it as written; validate and runs accepted it.
- FRICTION: the "unchanged after a fix" check that agents.md requires has no honest stand-in key (a writer ignoring the reviewer), so no path shows it. Did instead: implemented the check in `Draft`'s trigger and listed it untested in RESULT.md.
- FRICTION (minor): SKILL.md step 6 names `logs/check/summary-claude[-<path>].txt`, but a scripted dry run of one path writes `summary-some.txt`, which is not mentioned. No action needed.

## Totals

- validate attempts: 3 by hand (logs/01–03), plus 1 inside each check.sh run (3) = 6 in all
- check.sh attempts: 3 (scripted all paths: 11/11 PASS on the first run; scripted dry run of real-changes: PASS; claude real-changes: PASS)
- paths: 11/11 scripted PASS, 1/1 real PASS
- wall time: 00:26:27 → 00:35:42 (9 min 15 s)
