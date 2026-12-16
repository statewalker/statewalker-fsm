# Evaluation: i5 / s6-to-tickets-skill

Evaluator rerun on copies `…/scratchpad/eval-i5/s6-to-tickets-skill/{a,b}` with a frozen copy of `scripts/` and `FSM_CLI=packages/fsm-process.core/scripts/cli.mjs`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 Valid and built | 3 | `cli validate a/processes` → `valid: ToTickets`, no warnings; `check.sh` on both copies: `validate: ok; build: ok`. |
| C2 Every path runs | 3 | `check.sh a` and `check.sh b`: 13/13 PASS, no `AMBIGUOUS`/`VACUOUS` line. Expected ends covered: published (local-explore, tracker-issue, wide-refactor, …), declined at the quiz (quiz-declined → `cancelled`), cycle sent back (cycle-recovered: `Order:invalid` then `Order:ordered`) and cycle failed (cycle-limit → `failed` after 3 `Order` visits), agent failing (gather-failed → `failed`; explore-failed → continues, Explore is optional). Quiz loop with feedback (revise-split: `forms.breakdown#2` holds the feedback, `03-show-balance.md` appears) and unchanged repeat (revise-unchanged). Untested: `Draft`/`PublishTracker` `failed` and `Draft` `timedOut`, listed in RESULT.md, same end as tested paths. |
| C3 Fidelity | 2 | MAPPING.md covers every sentence of the source (gather with reference body and comments, optional explore incl. "already explored", vertical-slice rules and expand–contract in `Draft`, quiz questions in the form message, local vs tracker branch, template, `ready-for-agent`, sub-issues, "do not modify parent" as a prompt constraint checked on the real path). `Order` (engine) is a justified addition. −1: `AskSetup` turns "tell the user to run /setup-matt-pocock-skills" into a blocking, re-asked form with an invented end `notConfigured` (MAPPING.md:10, process.fsm.json:27-30); the source only says to tell the user, and the skill's patterns.md:15 frames that as a notice that does not stop the work. Minor: the "share an integration branch" variant is reduced to an integrate-and-verify ticket in prompts/Draft.md. |
| C4 Right primitives | 2 | People are `asks` (`setup`, `breakdown`); decisions are triggers (`CheckSetup`, `NeedExplore`, `PublishRoute`); agent work has prompts and stand-ins; local publishing is deterministic code; the person loop is unbounded, the agent loop bounded. −1: `Gather` and `Explore` write `context.md`/`exploration.md` but their `agent.tools` lack `Write` (process.fsm.json:101, :134; patterns.md:37 "`Write` for file outputs"). No per-ticket children: a single agent/code step in dependency order, reasoned in MAPPING.md:20 (allowed by the expectations). |
| C5 Goals and events | 3 | Descriptions are imperatives; outcomes of work states are checkable (`context.md holds …`, `One file per ticket exists, each with …`, `published.md maps each ticket number …; the parent issue is unchanged`); each event names one fact. No composites; root outcome stated, Goals section in MAPPING.md. Small nit: router outcomes are tautologies ("Exploring is chosen or skipped"). |
| C6 Code | 3 | Each trigger reads only its `watch` keys and returns one event (triggers/to-tickets.ts); handlers set values (Order writes `orderCheck` tagged with `visit`; WriteLocal writes fixed paths); counters `tries`/`round` live in trigger `assign`s, `tries` reset by `Quiz` revise (patterns.md:33); the only no-person loop (`Order`→`Draft`) is bounded at 3; only `@statewalker/fsm-process.core/triggers` imported. |
| C7 Reproducible | 3 | Normalised `logs/check/*.trace.json` (route, visits, children, every final file's content) identical between copies a and b for all 13 paths. |
| C8 Effort | 3 | LOG.md: 2 direct validates (#1 P1 only, as step 2 expects), 5 check.sh runs (1/1, 11/13, 12/13, 13/13, real 1/1), ~10 min, no dead end (two stand-in fixes for the rejection-reason parsing). |
| C9 Real agent | pass | `check.sh a claude real-tracker-revise` → `PASS real-tracker-revise (published)` in 1m46s. Route: CheckSetup → Gather → NeedExplore:skip → Draft → Order → Quiz:revise → Draft → Order → Quiz:approved → PublishRoute:tracker → PublishTracker:published. Files: `context.md` holds issue 7's body and both comments; final `breakdown.md` has 5 vertical slices incl. "Show remaining gift card balance on the account page" (the asked split), no file paths, ADR 0003 respected; fake tracker issues 8–12 created in dependency order, `parent: 7`, `ready-for-agent`, native `blockedBy` (12 ← 10, 11), bodies follow the issue template without "Blocked by"; `issues/7.json` unchanged (`needs-triage`, open, same comments). The real agent returns `parentIssue` as the number 7 (stand-in: "7"). |

Total C1–C8: **22 / 24**.

## Expectations

- Sequence gather → explore (optional) → draft → quiz → publish: met (process.fsm.json:25-49).
- Quiz loop driven by the person, feedback reaches the next draft, decline ends without publishing: met (revise-split, quiz-declined route `!PublishRoute`).
- Drafting is agent work with title, blocked by, delivers, criteria, and expand–contract when called for: met (prompts/Draft.md; wide-refactor path pins contract blocked by both batches).
- Publishing branch on a start-input tracker; local files `.scratch/<slug>/issues/<NN>-<slug>.md` in dependency order; real tracker by an agent with tools: met.
- Dependency order, blockers first: met (`Order` Kahn's sort; local-explore 03 blocked by 02 and 01; real run).
- Blocking cycle caught: met (`Order` → `invalid`, then `failed` after 3).
- Parent never changed: met (prompt constraint; real path pins `fixtures/tracker/issues/7.json` still `needs-triage`).
- Ends: published, declined, cycle sent back/failed, agent failing: all present; plus an extra `notConfigured`.
- Outside resources as start inputs with tools: `context`, `reference`, `repo`, `tracker` are parameters; tool lists miss `Write` on two agents (C4).

## Path checks

All paths pin what makes them distinct (route segments with events, visit counts, distinguishing files or forms). No `AMBIGUOUS`/`VACUOUS` lines. Weak spots: `tracker-issue` pins `vars.parentIssue: "7"`, a value whose type only the stand-in fixes (the real agent returns 7); the real path's `breakdown.md: "Blocked by"` does not show the revise feedback reached the draft (the files did, read by hand).

## Findings

1. **skill, high**: the rejection reason's place in the prompt is undocumented; the stand-in matched its own prompt and 2 paths failed (LOG.md: "FRICTION: code.md/patterns.md say the reason appears in the prompt under 'Your previous attempt was rejected' but not where it ends"). Fix: reference/code.md documents the shape `## Your previous attempt was rejected\n\n<reason>\n\nFix exactly this.` followed by the prompt, with the extraction regex in the stand-in example, and says a stand-in that must keep earlier rounds' changes reads its previous output file.
2. **skill, medium**: no pattern for a precondition the source assumes ("should have been provided … If not, tell the user to run X") when a later step needs it (LOG.md: "FRICTION: … the skill is silent on whether such a notice stops the process"). The session invented a blocking form and a `notConfigured` end. Fix: reference/patterns.md adds that pattern (start parameter; notice on a form asking for the value only when a later step needs it, decline = an end named after the source's condition), linked from SKILL.md step 1.
3. **engine, medium**: validate does not warn when an agent state declares `outputs.files` without `Write` in its tools (Gather, Explore here). Fix: a validator warning; SKILL.md step 4 "Done when" names the check.
4. **skill, low**: no pattern for an implied validation step (LOG.md FRICTION 2: "the skill has no pattern for a check that the source implies but never names as a step"). Fix: patterns.md, beside the bounded loop: an implied check is a code state marked (engine) sending back with `facts.reason`.
5. **skill, low**: real agents may return another JSON type than the stand-in (LOG.md FRICTION 4). Fix: testing.md says scripted paths do not pin the type of an agent-produced variable; consumers convert.
6. **skill, low**: router outcomes are tautologies. Fix: SKILL.md step 2 / chart.md: a decision's outcome names the variable it sets and its rule.
