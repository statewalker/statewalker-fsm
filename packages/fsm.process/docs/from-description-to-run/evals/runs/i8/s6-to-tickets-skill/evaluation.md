# Evaluation: i8, s6-to-tickets-skill

Evaluator reruns on copies, with a frozen copy of the skill scripts
(`/tmp/claude-0/s/095379950585/scratchpad/eval-i8/s6-to-tickets-skill/{scripts,a,b}`,
`FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs`).

| Id | Score | Evidence |
| --- | --- | --- |
| C1 Valid and built | 3 | `check.sh a` and `check.sh b`: `validate: ok; build: ok`; `logs/check/validate.txt` holds only `valid: ToTickets` (no warning). |
| C2 Every path runs | 3 | 13/13 PASS on both copies, no `AMBIGUOUS` line. Every expected end has a path: published local (`local-approve`), published tracker (`tracker-issue`), declined at the quiz (`quiz-decline` → `cancelled`, `status: withdrawn`), a draft with a cycle (`draft-limit`: route `Draft -invalid-> Draft -invalid-> Draft -failed->`, reason `ticket 1 is blocked by 2, which does not come before it (blockers first, no cycle)` from `inspect --history`), an agent failing (`reference-missing` → `failed`). Loops: `revise-split`, `revise-same` (same answer twice), `quiz-unclear`, `draft-fixed-once`. |
| C3 Fidelity | 2 | MAPPING.md covers every sentence of the source (steps 1–5, slice rules, wide refactor, template, "Do NOT close or modify", the file-path rule). Chart matches MAPPING. One deviation: "Explore the codebase (optional) … If you have not already explored" became a step that always runs (`process.fsm.json:334`; RESULT.md reasons "a run never has"); the expectations ask for optional exploration, and a start input (an `explored` flag, or an exploration given in `plan`) would have kept it optional. `AskTracker` offering to go on without setup (instead of only telling the user to run `/setup-matt-pocock-skills`) is a reasoned stretch of the source's notice, accepted. |
| C4 Right primitives | 3 | People are `asks` (`AskTracker`, `AskPlan`, `Quiz`); data decisions are triggers (`CheckTracker`, `CheckInput`, `RouteTracker`); agent work is prompts + scripted stand-ins with the tools they need (`Gather`/`Explore`/`PublishIssues`: Read, Bash, Write; `Draft`: Read, Write); local publish is code (`WriteFiles`). No waits or parallel groups in the source; a dependency-ordered loop is reasoned (MAPPING 5d). |
| C5 Goals and events | 2 | Descriptions are imperatives, outcomes checkable (`Draft` outcome lists the exact checks the trigger runs). Several event descriptions name two facts: `Gather.failed` "context.md is missing, or parentIssue is neither …" (`process.fsm.json:292`), `Draft.invalid` "breaks a check …, and tries are left" (`:388`). Flat root, so no composite outcome to derive. |
| C6 Code | 3 | Triggers read only their `watch` keys (`triggers/to-tickets.ts`); one event each; bounded agent loop (`draftTries`, reset by `Explore` and `Quiz` revise, `failed` at 3: lines 89–91, 50, 103); handler `WriteFiles` writes fixed paths (idempotent); only `@statewalker/fsm.process/triggers` imported. |
| C7 Reproducible | 3 | Copies `a` and `b`: same end for all 13 paths; the trace files differ only in the absolute `repo`/`trackerDir` paths of the two homes (diff of `local-approve.trace.json`: 4 lines, both params); no children in this process; same `.scratch/...` files. |
| C8 Effort | 3 | LOG.md: 2 direct validates (1st a planned P1-only step), 2 check.sh runs (13/13 at once, real agent PASS), no dead end, about 12 minutes. |
| C9 Real agent | pass | `check.sh a claude real-tracker-issue`: `PASS real-tracker-issue (published)` in 2m29s. Route `… Draft -drafted-> Quiz -revise-> Draft -drafted-> Quiz -approved-> RouteTracker -remote-> PublishIssues -published->`. `context.md` has issue #1 with both comments; `exploration.md` has the three sections; `breakdown.md` 8 tickets (5 prefactors, 3 slices), the revise split the file naming into ticket 7. Tracker `log.jsonl`: 8 `create` ops, all `parent: 1`, label `ready-for-agent`, native `blockedBy` matching the tickets shifted by one (ticket 6 blocked by 3,4,5 → issue 7 blocked by 4,5,6); no op on #1, `issues/1.json` unchanged (open, label `feature`, two comments). Minor: issue #2's body names a function (`lastCalendarMonth(today)`), close to the "no code snippets" rule. |

**Total: 22 / 24.**

## Expectations

- Sequence gather → explore → draft → quiz → publish: met (`local-approve` route).
- Quiz loop driven by a person, feedback reaching the next draft, decline ends without publishing: met (`revise-split` pins `03-name-the-csv-after-account-and-period.md`, built only from the feedback through `facts.reason`; `quiz-decline` pins `!RouteTracker`).
- Drafting is agent work with title, blocked by, delivers, criteria and the expand/migrate/contract sequence: met (`Draft` prompt; `draft-fixed-once` pins the contract blocked by every migrate).
- Publishing branch by tracker: met (`RouteTracker`; `WriteFiles` writes `.scratch/<slug>/issues/NN-<slug>.md`; `PublishIssues` agent with Bash on the tracker).
- Dependency order, blockers first: met (trigger enforces blockers have lower numbers).
- Cycle caught, not published: met (`draft-limit`).
- Parent never changed: met in the prompt and in the real run; only partly pinned by the path (see findings).
- Ends: published, declined, cycle failed, agent failing: all present.
- Outside resources as start inputs (`plan`, `reference`, `repo`, `trackerDir`, `tracker`), agent states list their tools: met.
- Explore optionally: not met (always runs), see C3.

## Path checks

No `AMBIGUOUS`. Each path pins what makes it distinct (`quiz-decline` `status: withdrawn` vs `plan-decline` `noPlan`; `revise-same` `visits` 3/3 vs `revise-split` 2/2; `quiz-unclear` pins the re-ask note in `forms.review#2`). Weak spots: `real-tracker-issue` checks the parent only by `"state": "open"` in `issues/1.json`, so an agent editing, commenting on or relabelling #1 would still pass, and `trace.mjs` has no way to say "this file does not contain" (`!` only means "never written"), so `log.jsonl` cannot be checked for an op on #1. `draft-limit` does not pin the cycle reason itself (only the route); it is distinct in practice since only the circular plan fails three times. The `failed` checks of `Gather` (bad `parentIssue`), `Explore` and `PublishIssues` have no wrong-once path (listed as untested in RESULT.md).

## Findings

1. **skill, medium** — `reference/chart.md:10` says a schema `default` is documentation only and a missing parameter is `undefined`; the rerun shows `readyLabel: 'ready-for-agent'` in `vars` of `local-approve`, where it was not given. Session: "FRICTION (chart.md wrong): … In every run, `readyLabel` (not given) still held `ready-for-agent` from the schema default". Fix: chart.md: "a `default` is applied when the parameter is not given" (or, if doc-only is intended, an `engine` fix to stop applying it), and drop the "code falls back itself" advice.
2. **skill, medium** — `scripts/trace.mjs` (and `reference/testing.md:49`, "Build the fakes … with the operations a rule forbids … so the check of that rule can fail") gives no way to pin that a fake was *not* changed: `files` takes only texts a file must contain, and `!` means never written. Here the "never modify the parent" rule is pinned only by `"state": "open"`. Fix: add a negative content check (`"fixtures/tracker/log.jsonl": ["\"op\":\"create\"", "!\"number\":1,"]` or a `"!contains"` list) and tell testing.md to pin each forbidden operation's absence on the real path.
3. **skill, medium** — `reference/testing.md:32` offers "the stand-in makes the same change through a file the run's fixtures copy holds", which a stand-in cannot do (its `call.files` is its own folder). Session: "FRICTION (testing.md unclear/impossible): … nothing says how to reach the fixtures copy from it". Fix: remove that option (or give the mechanism, e.g. a stand-in input naming the fixtures copy) and say outright that changes to fakes are checked only by the real path.
4. **skill, low** — `SKILL.md:48` / `reference/testing.md:31` / `code.md:121` do not say whether a trigger check that ends `failed` (no send-back) needs its own wrong-once path. Session: "FRICTION (skill silent): … The skill does not say whether a check that goes to `failed` still needs a wrong-once path." Three such checks went untested. Fix: state the rule ("every check gets a wrong-once path; a `failed` check whose input no stand-in can get wrong is listed in RESULT.md").
5. **skill, low** — `reference/patterns.md:10`: a source naming only a success end matches neither branch of the decline rule. Session: "FRICTION (skill silent): … patterns.md's rule ('only a source that names no end at all gets one new `cancelled` end') does not quite fit." Fix: "a source naming no end other than success gets one new `cancelled` end".
6. **skill, low** — optional steps: SKILL/patterns say nothing about "(optional)" stages; the session made `Explore` mandatory. Fix: patterns.md: an optional stage gets a start input or data decision that can skip it (here "already explored").
7. **skill, low** — `reference/testing.md:49` names `outcome.call.summary`, absent with the claude adapter (keys: call, adapter, prompt, events, outputs, usage), per the session's FRICTION. Fix: point to `outcome.call.outputs` / the agent's files, or have the adapter return a summary (`engine`).
8. **skill, low** — `reference/patterns.md:38` "sends `failed` … after three": visits or failed checks? Fix: "the third failed check sends `failed`".
