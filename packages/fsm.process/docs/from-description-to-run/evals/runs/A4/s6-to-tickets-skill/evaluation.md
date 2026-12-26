# Evaluation: A4 / s6-to-tickets-skill

Evaluator with a fresh context. Everything below was rerun on copies under
`/tmp/claude-0/s/950942491383/scratchpad/eval/A4/eval/s6-to-tickets-skill/` (`a`, `b`: full checks; `c`: real agent), with the frozen scripts copy `…/scripts` (from `skill-v23b`) and `FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs`, `CHECK_LIMIT=60` for the full checks.

**Scores: C1 3, C2 1, C3 3, C4 2, C5 3, C6 3, C7 3, C8 3. Total 21 / 24. C9: pass.**

## Reruns

- `check.sh a` and `check.sh b` (one after the other): 1 m 14 s each, exit 0. Both print `validate: ok; build: ok`, `routes: ok (… ToTickets 40 pairs, 19 covering routes)`, `cases: ok (13 table leaves, 9595 cases, 13 from cases.json)`, `shared static: ok, 0 warning(s) (2 processes, 17/17 states reached, 8 ends witnessed …)`, `dataflow: ok`, `proof: TicketFile 1/1 ends; ToTickets 5/7 ends`, and `PASS` for all 16 paths (12 `gen-*`, 3 `own-*`, `smoke`). No `AMBIGUOUS` line in either run. `unproved ToTickets: 13 of 40 pair(s)`: Fetch/Explore/Draft/PublishIssues `revise`, `failed`, `checkFailed`, `WriteTicketFiles:childFailed`.
- No check took over 10 minutes.
- C9: `check.sh c claude real-issue`, detached. With `CHECK_LIMIT=60` it ended `NOT ENDED real-issue (… no end within 60s …) root: ToTickets/Breakdown/Draft (running)`: the limit, not the library (check.sh's own real-agent limit is 600 + 300 per agent state, `scripts/check.sh:60`). Rerun on a fresh copy with `CHECK_LIMIT=600`: `PASS real-issue (published)`, agents `Draft.1`, `Draft.2`, `Explore.1`, `Fetch.1`, `PublishIssues.1` by claude.

## C1 Valid and built: 3

`cli validate --strict a/processes` → `valid: TicketFile, ToTickets` (no warning); `cli build a/processes --home <tmp>` → both bundles built, rc 0.

## C2 Every path runs: 1

Expected (expectations.md "Ends"): published; declined at the quiz; the quiz loop (changes requested, feedback into the next draft); a draft with a cycle sent back or failed; the agent failing.

| expected | run by a path | evidence |
| --- | --- | --- |
| published (files) | yes | `gen-published-1…5`, `own-keep-conversation` (checks the text of `01-…md` and `04-drop-the-old-column.md`) |
| published (real tracker) | yes | `smoke`, `own-new-reference`, `gen-published-6`, real path |
| declined at the quiz → `cancelled` | yes | `gen-cancelled-1`: `… Draft:drafted > Quiz:cancelled` |
| quiz loop, feedback reaches the next draft | yes | `gen-published-2`, `smoke` (`forms.quiz#2` contains "Record each download made by staff"); `agent.Draft.2.json` input shows `feedback = "Round 1: … Other: Record each download …"` |
| cycle sent back or failed | **no**: proved only by layers | `Draft`'s rule demands `t.blockedBy.all(b, b >= 1 && b < t.number)` (process.fsm.json, Draft `drafted` event), so a cycle cannot pass and goes `revise` → `checkFailed` after `rounds.max: 3`. Two `cases.json` rows show the check refusing ("a contract not blocked by a batch goes back", "a horizontal slice goes back"); none has a backward edge or a cycle, and no path takes `Draft:revise` (listed unproved) |
| the agent failing | **no**: routes only | `failed` routes exist for all four agent states; `proof.md:14` reaches `checkFailed` only by engine events; no path uses a stand-in `fail` row |

3 of 5 run by a path (60 %) → 1. Beyond the expectations, paths also run `unconfigured`, `publishIncomplete` (`own-tracker-refuses` checks `publish-report.md`), and the AskSource loop through a person (`own-keep-conversation` with a blank answer re-asked, `gen-cancelled-4`, `own-new-reference`).

Path checks: each pins its route and visits; `own-*` and `smoke` also pin forms and files. Generated paths check only route, visits and vars; no check is vacuous (no `AMBIGUOUS`). `own-new-reference` claims "edges as text" in RESULT.md but checks no issue text (its stand-in returns the record): a weak spot.

## C3 Fidelity: 3

MAPPING.md maps every source sentence: steps 1–5 to `Context` (FindSource, Fetch, CheckExplored, Explore), `Breakdown` (Draft, Quiz), `ChooseTracker`, `WriteTicketFiles`/`TicketFile`, `PublishIssues`; the missing-setup sentence to `CheckSetup` (`unconfigured`, setup-needed.md); the vertical-slice rules, prefactor-first, expand–migrate–contract and integrate to Draft's rule and prompt; numbering from 01 in dependency order to the rule `b < t.number` and the `id` parameter; native vs text edges, sub-issues, the `ready-for-agent` label, "Do NOT close or modify any parent issue" to PublishIssues' prompt (`prompts/PublishIssues.md` step 5) and its record check. "Work the frontier" and `disable-model-invocation` are marked out of scope with a reason. Additions are owner-sanctioned (`AskSource` from `unreadable-reference`, `ReportIncomplete` from `partial-publish`, `logs/owner-1.json`) or reasoned assumptions (`project`/`nativeBlocking` part of the setup; bounded agent rounds). Expectations met: start inputs for plan/reference, codebase, tracker; declining publishes nothing (`cancelled` from Context or Breakdown, both before ChooseTracker); the parent is never written to (real rerun: `.server/log.jsonl` has `view` of 42 and `sub-issue` links only; state.json issue 42 is unchanged but for `subIssues: [43…48]`). Small gap, no point lost: MAPPING never names the blocking cycle, though the rule catches it.

## C4 Right primitives: 2

- People are asks (`AskSource.asks.source`, `Quiz.asks.quiz` addressed to role `user`); decisions are tables (`CheckSetup`, `FindSource`, `CheckExplored`, `ChooseTracker`); per-ticket files are spawned children (`WriteTicketFiles.spawn.forEach: vars.tickets`, key `"ticket-" + string(int(item.number))`, join on `children.all(c, c.status == "done")`); the outside tracker is reached by an agent with `Bash` (`PublishIssues`), with a fake `gh`; agent states have prompts, stand-ins (`scripted/standins.json`) and tools (`Fetch`: read_data, Bash, Read, Write, WebFetch; `Explore`: read_data, Bash, Read, Write; `Draft`: read_data, Read; `PublishIssues`: read_data, Bash, Read). No waits in the source, none in the chart.
- Hierarchy: `Context` (gather the plan and the codebase) and `Breakdown` (draft and iterate until approved) are real phases, each with a description, an outcome and declared `outputs` (Context: reference.md, codebase.md, sourceIssue; Breakdown: tickets, feature) that their leaves write. **Gap**: on the local branch the deliverable does not flow up: `TicketFile/WriteFile` writes `.scratch/<feature>/issues/<NN>-<slug>.md` into shared data with no `outputs` on WriteFile, TicketFile, WriteTicketFiles or the root (the root has only `cells`), and the root's outcome names setup-needed.md and publish-report.md without declaring them.
- Context reaches the agents from the ancestors: the Draft prompt the run gave (`a/.home/smoke/runs/*/instances/root/jobs/agent.Draft.2.json`) says:

  > ## Where this state sits
  >
  > - Process ToTickets — Break a plan, a spec or a conversation into tracer-bullet tickets, each declaring its blocking edges, and publish the approved ones to the configured tracker. Expected outcome: Every ticket the user approved is in the configured tracker with its blocking edges; when publishing stopped midway, publish-report.md names the tickets created and those that were not; when the tracker is not configured, setup-needed.md says what to run.
  >   - variable `plan` = "" — The plan as the conversation holds it; empty when there is none.
  > - Inside ToTickets › Breakdown — Break the work into tickets and iterate with the user until the breakdown is approved. Expected outcome: tickets is the breakdown the user approved, in dependency order, each ticket with its blocking edges; feature names it.

  followed by the inputs (reference.md, codebase.md, the previous `tickets`, `feedback`) and "How the previous visit ended: The user asked for changes: see feedback."
- Tier and effort (root `agent: { tier: normal, effort: medium }`, process.fsm.json:6):

  | agent state | tier / effort | own or inherited | fits |
  | --- | --- | --- | --- |
  | Fetch | small / low (line 146) | own | yes: fetch and copy |
  | Explore | normal / medium | root | yes: read and summarise a codebase against named sections |
  | Draft | big / high (line 322) | own | yes: design of the breakdown |
  | PublishIssues | normal / medium | root | acceptable: several tracker operations with rules (small would also do) |

  No vendor `agent.model`; none without tier and effort.

## C5 Goals and events: 3

Descriptions are imperatives ("Check that the issue tracker…", "Decide where the plan is…", "Fetch what the reference names…", "Present the proposed breakdown…"). Outcomes are checkable ("reference.md holds the full body and, for an issue, its comments; sourceIssue is …"). Event descriptions name one fact ("The user approved the breakdown.", "The join found every ticket's file written."). MAPPING.md "Goals" ties each composite's outcome to its children.

## C6 Code: 3

Tables only: no trigger or handler code; `scripted/index.ts` only wires the stand-in player. Spawn keys are fixed (`ticket-<number>`); `feedback` is rebuilt from `vars.feedback` and `state.visit`, no counter. Agent loops are bounded (`rounds.max` 3 on Draft, 2 on Fetch/Explore/PublishIssues, `onExhausted: checkFailed`); the Quiz and AskSource loops go through a person.

## C7 Reproducible: 3

`diff -rq a/paths b/paths`: no difference (the generated paths are the same files). For each of the 16 paths, the instance count and the hash of the shared/data files are the same in `a` and `b` (e.g. `own-keep-conversation` 5 instances, files `a397cf3e` both; `gen-publishIncomplete` 1, `84c9d052` both); summaries differ only in timings.

## C8 Effort: 3

LOG.md: 3 direct validate runs (21:33:14, 21:34:23, ~21:36, the last `valid:`), 6 check.sh runs (3 full, 2 scripted dry runs of the real path, 1 claude), 1 owner call; wall time 16 min (metrics.json `wallSec: 823`, $4.71). No dead end: the NOT ENDED smoke of check 1 was fixed by taking the path over, the proof's 5/7 was contested in RESULT.md, not chased.

## C9 Real agent: pass

`check.sh c claude real-issue` (CHECK_LIMIT=600) → `PASS real-issue (published)`. What the agents wrote, against the outcomes:

- `Fetch` → `instances/root/data/reference.md`: `# Body` with the full text of issue 42, `# Comments` with both comments (jonas, mara). Meets the outcome.
- `Explore` → `codebase.md` with `## Current state`, `## Glossary`, `## Decisions`, `## Prefactoring`. Meets it.
- `Draft` ×2, `PublishIssues` → fake tracker: issues 43–48 created blockers first, each `labels: ["ready-for-agent"]`, each a sub-issue of 42, native `blocked-by` edges (e.g. 46 blocked by 44 and 45), bodies `## Parent\n\n#42`, `## What to build`, `## Acceptance criteria` with `- [ ]`, no `## Blocked by`. No `close`, `edit` or `comment` on 42.
- Flaws, all from the fakes: ticket 43 is "Make the test command run on Node 22" because the fake shop's `npm test` fails on Node 22 (the same in the session's run); its criteria name `npm test` in backticks, against the "avoid code snippets" advice. PublishIssues' read-back of labels and edges failed: 12 `{"op":"refused","text":"failed to parse jq expression: join(\",\")"}` lines in `.server/log.jsonl`; it returned the record anyway and the check passed.

## Findings

1. **skill, high**: the expected failure ends are never run. `unproved ToTickets: 13 of 40 pair(s)` (Draft:revise, every agent's `failed` and `checkFailed`); RESULT.md: "routes only: engine events; no path makes an agent or a child crash". The stand-in player supports `fail` and `attempt` (`scripts/standins.ts:5-17`), but neither `reference/testing.md` nor the generator asks for such a path. Fix: `scripts/shared/smoke.mjs` generates one path per engine-sent family (a gated `fail` row for `failed`; an `attempt: 1` row the table refuses for `revise`, rows up to `rounds.max` for `checkFailed`), or `testing.md` requires an `own-*` path for each failure end the source or expectations name. Here it would have shown a blocking cycle being sent back.
2. **skill, medium**: the proof is wrong about `published`. `proof.md:15`: "no route to it walks with the data: the shortest breaks at ChooseTracker:toFiles … else the end is unreachable with real data", while every step is marked ✓ and 9 paths end `published`. FRICTION (LOG.md:27): "proof.md says no route to published walks with the data … A case for every step on that route did not help, and testing.md gives no way to see which data the walk used." Fix in `scripts/static.mjs`: print the data the walk held at the breaking step; let the walk branch over each case value of a start parameter (CheckSetup's github case seems to carry `tracker` into ChooseTracker:toFiles); never call an end unreachable when a passing path in the same run ends there.
3. **skill, medium**: the fakes are never tested before the real run, and their defects reach the real output (the Node 22 ticket; `gh --jq` refused). FRICTION (LOG.md:17): "outside.md asks to run each check the fake offers (the shop test suite) and the fake CLI itself; this session may run neither node <file> nor sh." Fix: a `check.sh --fixtures` step that runs `fixtures/setup.sh` and a session-written `fixtures/checks.sh` (the repos' tests, the fake CLI's commands from the tracker document) in a scratch home; `reference/outside.md`: the fake CLI must accept, or clearly refuse, the flags the tracker document shows, jq included.
4. **skill, low**: the local branch's deliverable is declared nowhere (no `outputs` on WriteFile, TicketFile, WriteTicketFiles, root). Fix: `reference/children.md` and `chart.md` require the spawning state to declare its children's files as `outputs`, and the root every file its outcome names; `scripts/shared/dataflow.mjs` warns when an outcome names an undeclared file.
5. **engine, medium**: D2 ignores optional input files of leaves (`src/definitions/scopes.ts:454-459`: variables count with `|| node.isLeaf`, files only when required); FRICTION (LOG.md:15). Fix: `if (f.required !== false || node.isLeaf)` for files too.
6. **skill, low**: the smoke generator walks with a defaulted parameter's case value but does not write it into `params` (LOG.md:20 FRICTION); rules on parameters only get NO CASE until cases.json gives values (LOG.md:21 FRICTION). Fix in `scripts/shared/smoke.mjs` (write every parameter the walk read) and `reference/testing.md`.
7. **skill, low**: `reference/people.md` should say that a question must be in the form's `message` or a field's `title`, since the terminal card does not show `description` (LOG.md:24 FRICTION).
8. **scenario, low**: `CHECK_LIMIT=60` for the C9 run overrides check.sh's real-agent limit (`scripts/check.sh:60`) and makes a working real path NOT ENDED; run C9 without it, or have check.sh keep a separate `CHECK_LIMIT_REAL`.
