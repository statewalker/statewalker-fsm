# Evaluation: B1 / s6-to-tickets-skill (alternative B, hybrid)

Evaluator: a fresh-context sub-agent. Reruns are in `/tmp/claude-0/s/447329204693/scratchpad/eval/B1/s6-to-tickets-skill/` (`a`, `b`: copies of the work folder; `c`: a copy with evaluator paths added; `scripts`: a frozen copy of the skill's scripts, run with `FSM_CLI=packages/fsm.process/scripts/cli.mjs`).

**Patch to the frozen scripts:** in `scripts/trace.mjs:282` I added `"started"` to the live job statuses (`["pending", "blocked", "running", "started"]`); without it a real-agent run is cut as `NOT ENDED … waits on nothing` while an agent job is running. Only the C9 run depends on it.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `node cli.mjs validate --strict processes` → `valid: TicketFile, ToTickets`, no warning; `check.sh a` → `validate: ok; build: ok`. |
| C2 | 0 | The folder has one path, `paths/smoke.json` (`published`), which passes in both copies (`PASS smoke (published)`). The expected ends and loops are published, declined at the quiz, a cycle sent back/failed, the agent failing, and the quiz loop: 1 of 5 has an answers file (< ½ → 0). This follows from the shared brief (no hand paths); the layers cover the rest (`routes: ok … ToTickets 38 pairs, 17 covering routes`), and paths I wrote in copy `c` pass: `PASS ev-declined (cancelled)`, `PASS ev-local-loop (published)` (merge asked, then approve, 3 local files). Not counted, since they are mine. |
| C3 | 2 | MAPPING.md covers every stage of the source (setup check, gather context with fetch, optional exploration, draft with blocking edges and expand–contract, quiz loop, publish branch local/real tracker, no change to the parent). Departures and out-of-scope lines are reasoned. One misreading: "Work the frontier: any ticket whose blockers are all done" (a rule for the order of publication) is mapped to a line in `report.md` (`TellPublished`, MAPPING.md "Work the frontier" row); the order is still honoured by numbering. `TellShortfall`/`incomplete` and `TellNoPlan`/`noPlan` are engine-driven failure ends, reasoned in RESULT.md, not counted as inventions. Minor over-requirement: `CheckSetup` demands `labels["ready-for-agent"]` even for local files, where the template hard-codes the status. |
| C4 | 2 | Right: the quiz is an `ask` with three choices, decision and text (`Quiz`), decline → `cancelled`; decisions are tables (`CheckSetup`, `FindPlan`, `CheckExplored`, `ChooseTracker`); one `TicketFile` child per ticket with fixed keys (`"ticket-" + string(item.number)`) and a join; agent states have prompts, stand-ins and tools (`Fetch`: Read, Write, Bash, WebFetch; `Explore`: Read, Write, Glob, Grep, Bash; `Draft`: Read, Glob, Grep, returns variables; `PublishIssues`: Read, Bash). A cycle is caught: `Draft`'s rule `t.blockedBy.all(b, b >= 1 && b < t.number)` sends back, case "revise a blocker numbered after its ticket" in `processes/cases.json`, `checkFailed` after 3 rounds. Gaps: **no hierarchy** – 14 leaves flat under the root, no phase composite (gather / draft-and-quiz / publish) with its own description, outcome and outputs flowing up; agents get their context only from the root's description and their own inputs. Local tickets land in the run's shared data, not in the repository (a departure, stated). No fake tracker: `PublishIssues` is exercised only by stand-ins. Tiers: `Fetch` small/low (fetch and copy: fits); `Explore` normal/medium inherited from root (reading a codebase and summarising: fits); `Draft` big/high (design of the breakdown: fits); `PublishIssues` normal/medium inherited (mechanical publication with clear rules through a CLI; could be small, acceptable). No vendor `agent.model`. |
| C5 | 3 | Descriptions are imperatives ("Fetch the reference…", "Break the work into tracer-bullet tickets…"); outcomes are checkable (`codebase.md holds the sections ## Current state, ## Glossary, ## ADRs and ## Prefactoring`); each event names one fact ("The user approved the breakdown."). The root's outcome is produced by `Draft`+`Quiz`, `WriteTickets`/`PublishIssues`, `TellPublished` (MAPPING.md "Goals"). |
| C6 | 3 | No trigger or handler code (every leaf a table; `scripted/index.ts` only plays stand-ins). Spawn keys fixed; no increments. Loops without a person bounded: `rounds.max` 3 on `Fetch`/`Explore`/`Draft`, 2 on `PublishIssues`, `onExhausted: checkFailed`. The quiz loop is person-driven. |
| C7 | 3 | `check.sh a` then `check.sh b`: both `PASS smoke (published)`; the normalized logs are identical (`diff` → SAME); `report.md` identical; 0 children on that route on both. |
| C8 | 2 | LOG.md: 7 direct validate runs, of which #1 is the chart-only step-2 run → 6 counted; 6 layer runs, 4 check runs in scratch copies, wall 16:35:45–16:45:01 (~9 min). `logs/shell/metrics.json`: `reworkCalls: 0`, `questionRounds: 0`, Verify `passed` first time. No dead end. |
| C9 | pass | `check.sh c claude real-local-merge` (path written by me, the one RESULT.md's "Next step" names: the spec as reference, local files, unexplored codebase, quiz asks to merge 3 and 4, then approves) → `PASS real-local-merge (published)`, route `… Fetch -fetched-> CheckExplored -unexplored-> Explore -mapped-> Draft -drafted-> Quiz -changesAsked-> Draft -drafted-> Quiz -approved-> ChooseTracker -localFiles-> WriteTickets -written-> TellPublished -published->`; real agents: `agent.Fetch.1`, `agent.Explore.1`, `agent.Draft.1`, `agent.Draft.2` (claude-opus-5-6 on big/high for Draft). `source.md` holds `## Body` and `## Comments` ("None"); `codebase.md` reads the real fixture (schema, API, UI, tests; glossary from CONTEXT.md; ADR 1; prefactoring), and notes `npm test` fails. Draft 1 gave 5 tickets (2 prefactors, save, open, delete); after the feedback Draft 2 merged save+open: 4 tickets; 4 files `.scratch/saved-searches/issues/01-…04-…md` from the template, "Blocked by" names numbers and titles. `PublishIssues` was not run by a real agent (no fake tracker). |

**Total C1–C8: 18 / 24.**

## Expectations

| expectation | met | evidence |
| --- | --- | --- |
| sequence: gather (start input, reference fetched), explore optional, draft with edges, quiz, publish | yes | transitions `FindPlan → Fetch → CheckExplored → Explore → Draft → Quiz → ChooseTracker`; C9 route |
| quiz a person-driven loop; changes reach the next draft; decline ends with nothing published | yes | `Quiz -changesAsked-> Draft` with `feedback`; Draft prompt "When `feedback` is given…"; C9 Draft 2 merged as asked; `ev-declined` → `cancelled`, no files |
| drafting is agent work; outputs tickets (title, blocked by, delivers, criteria) and expand–migrate–contract | yes | `Draft` outputs `tickets` with `build`, `blockedBy`, `criteria`, `kind`; rule on expand/migrate/contract/verify; cases "drafted a wide refactor (on an integration branch)" |
| publishing a branch on a start-input tracker; local `.scratch/<slug>/issues/<NN>-<slug>.md` in order; real tracker via an agent with tools | yes (partly) | `ChooseTracker`; `WriteFile` path expression; `PublishIssues` with Bash; files go to run's shared data, not the repo (departure) |
| dependency order, blockers first | yes | rule `b < t.number`; `PublishIssues` prompt "in the order of `number` (blockers first)"; children all spawned at once, fine for files |
| a cycle is caught | yes | `Draft` rule above → `revise`, `checkFailed` after 3; case "revise a blocker numbered after its ticket" |
| parent issue never written | yes (prompt only) | `PublishIssues.md` "Do NOT close or modify any parent issue"; `Fetch.md` "Only read"; no state writes it; no rule can see it (RESULT.md) |
| ends: published; declined; cycle; agent failing | yes in chart | `published`, `cancelled`, `checkFailed`, `failed`; only `published` has a path in the folder |
| outside resources as start inputs; tools listed | yes | parameters `reference`, `repo`, `tracker`, `conversation`; agent tools listed per state |

## Hierarchy and agent context

No composite: the root holds 14 leaves. The natural phases of the source (1–2 gather and explore, 3–4 draft and quiz, 5 publish) are not composites, so no phase has a description, outcome or declared outputs, and outputs do not flow up. An agent prompt's "Where this state sits" therefore has only the root line. From `c/.home/ev-local-loop/.../jobs/agent.Draft.2.json`:

> ## Where this state sits
>
> - Process ToTickets — Break a plan, a spec or the current conversation into tracer-bullet tickets, each declaring the tickets that block it, agreed with the user and published to the configured tracker. Expected outcome: When published: every ticket of the breakdown the user approved is on the configured tracker with its blocking edges (one file per ticket, or one issue per ticket), and report.md lists them with those that can start now. On the ends unconfigured, noPlan and incomplete, report.md says what is missing.

The agents' context otherwise comes from declared inputs (`source.md`, `codebase.md`, `conversation`, `feedback`, `tickets`), not hand-written text: good.

Agent states: `Fetch` small/low (own); `Explore` normal/medium (root); `Draft` big/high (own); `PublishIssues` normal/medium (root).

## The path checks

The one path, `smoke.json`, pins its route (`PublishIssues:revise`, then `created`), which makes it distinct; it checks no `vars`, `files`, `forms` or children. `paths-needed`: 17 crossings, 0 covered (`NEEDED … var tickets`, `… var feedback`, every `TicketFile` parameter): nothing checks the data that crosses a state boundary, and no path writes the local files. No `AMBIGUOUS` line on the session's own set (one path). My `ev-local-loop` got `AMBIGUOUS … its checks also pass on smoke` because I gave it no checks: a reminder that a generated path needs `visits`/`files` checks to tell anything.

## Expert answers

None: `questionRounds: 0`, no `r<n>-form.md` files; RESULT.md "I asked the owner nothing". The decisions on open points (RESULT.md table) are honoured by the chart (e.g. decline → `cancelled`; unreadable reference → `noPlan`; `labelInstead`).

## Findings

1. **skill, high** – flat chart, no phases. Fix: `.claude/skills/fsm-process-from-description/reference/chart.md` and SKILL.md step 3: require one composite per phase of the source with description, outcome and declared `outputs` its leaves write; and drop "composites only where states share cells" from `alternatives/B-hybrid/processes/Hybrid/prompts/Verify.md`.
2. **skill/engine, medium** – D2 skips optional file inputs. LOG.md: "FRICTION: D2 told me to declare `source.md` and `codebase.md` lower although `Draft` reads both: the scope analysis skips a file input with `"required": false` (variables are not skipped)." Fix: treat optional file inputs as reads in the D2 analysis and in `cli sequence`; meanwhile note it in `packages/fsm.process/docs/data-scopes.md`.
3. **skill, medium** – `reference/tables.md:36` omits the import line of `scripted/index.ts`. LOG.md: "FRICTION: tables.md shows `scripted/index.ts` without its import line; `"../lib/standins"` is refused (P6), `"../lib/standins.ts"` works." Fix: show `import { play } from "../lib/standins.ts";`.
4. **skill, low** – no list form of `write`. LOG.md: "FRICTION: a `write` has no list form, so files per item need a child process each, in the shared data (tables.md does not say so)." Fix: say so in `reference/tables.md` and `reference/children.md`.
5. **skill, low** – reopened form shows the person's words. LOG.md: "FRICTION: people.md says a person should not see their own words when their form reopens, but `state.reason` holds them…". Fix: give the message pattern in `reference/people.md`.
6. **engine, medium** – `scripts/trace.mjs:282` ignores job status `started`, cutting real-agent runs. Fix: add `"started"` to the live statuses.
7. **scenario, medium** – C2 is 0 by construction under the no-paths brief. Fix: generate one path per root end and loop in `alternatives/B-hybrid/bin/smoke.mjs`, or restate C2 in `evals/criteria.md` for alternatives with no hand paths.

Also in LOG.md, about the hybrid shell: "FRICTION: the prompt asks for the parameters of "one ordinary run", but the shell's smoke takes the first covering route, whatever the parameters say, and a mismatch gives a path with no answers." and "FRICTION: the smoke generator fills every optional text field, so a form whose approval requires an empty text cannot be answered."

## Changes to the hybrid that would have raised the score

1. **Shell: generate more paths** – `alternatives/B-hybrid/bin/smoke.mjs`: one generated path per root end and per person loop (here `cancelled`, `checkFailed` through Draft's cycle case, `failed`, `Quiz:changesAsked`), each with `visits` and a `files`/`vars` check from the route; and take the covering route that matches `fixtures/smoke-params.json` rather than the first one (the LOG friction). Would raise C2 from 0 to 2–3.
2. **Design and Verify prompts: hierarchy** – `alternatives/B-hybrid/processes/Hybrid/prompts/Design.md` (add a seventh change: phases as composites with description, outcome and `outputs`) and `Verify.md` (replace "composites only where states share cells" with the phase rule, and make a flat chart of more than ~8 leaves a send-back). Would raise C4.
3. **Shell: a real-agent path and a fake tracker** – have the shell write `paths/real-<route>.json` from a covering route through an agent loop (here the one RESULT.md names), and have `Design.md` require a fake for every outside system an agent writes (`fixtures/bin/gh`), so `PublishIssues` is tried; also have `Verify.md` check that each source rule about order is mapped to a route, not a report line (the "frontier" miss, C3).
