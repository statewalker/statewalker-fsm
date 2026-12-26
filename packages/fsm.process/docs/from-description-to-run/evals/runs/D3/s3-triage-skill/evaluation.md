# Evaluation: s3-triage-skill, run D3 (alternative D, the compiler)

**Total: 19 / 24. C9: fail.** The chart is sound, but the generated paths prove little of it.

Everything was rerun on fresh copies with a frozen copy of the skill's scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh` on both copies: `validate: ok; build: ok`. `logs/validate-strict.txt`: `valid: Triage`. |
| C2 | 0 | All 13 scripted paths pass, but of the 4 expected ends only `readyForAgent` has one (`paths/interpret-move-asked.json`), by a quick move with no brief. None for `readyForHuman`, `waitingOnReporter`, `closedWontfix` or the reporter/grill loop: 1 of 4, below half. `RESULT.md` lists 83 dropped paths. |
| C3 | 3 | Every stage is in the chart: buckets, gather with both checks, recommend, direct, verify, grill, the five outcomes with three kinds of wontfix, quick move, conflict, needs-info template, resuming. PRs are covered by `itemKind`, `trackerConfig` and the PR lines in the prompts. Two gaps are declared as departures (override at any time; waiting for the reporter). |
| C4 | 2 | Right primitives: people are `asks`, data decisions are tables, tracker work is agent commands checked by reading the item back. But the 35 leaves are flat, with no phase (see Hierarchy). |
| C5 | 2 | Descriptions are imperatives and each event names one fact. Several decision outcomes describe routing, not a checkable fact (`ByState`: "Each state goes to the step applying it."; also `StateCheck`, `Transition`, `ByOutcome`). |
| C6 | 3 | CEL tables only, one event at a time. `cases: ok (35 table leaves, 25780 cases...)`. Agent send-backs stop at 3 calls; the grill loop has a person in it. |
| C7 | 3 | The 13 traces of the two copies differ only in the copy's folder path. |
| C8 | 3 | 2 `compile --check` runs, 5 `check.sh` runs, no dead end; 479 s of machine time (499 s less 20 s for the expert), $3.04. |
| C9 | fail | `FAIL real-listed (expected listed, got failed)`, see below. |

## The dropped routes work

The evaluator added 12 paths and stand-in rows to a separate copy, chart unchanged. All pass: ready-for-agent with a brief, ready-for-human, needs-info, wontfix three ways, needs-triage, a role conflict, two grill rounds, an unusual transition reconsidered then confirmed, a quick move to needs-info, a pick from the list. The fault is in the path generator, not in the chart. C2 is still 0, since the rubric scores the paths delivered.

## C9

- **The session's path:** `Interpret -triageAsked-> Fetch -> StateCheck -triaging-> Gather -> Recommend -> Direct -wontfixDirected-> Transition -> ByOutcome -alreadyImplemented-> DraftImplemented -failed->`. The path asks to look at #42 but expects `listed`, and answers "wontfix, already implemented" for a bug that is live. `item.md`, `findings.md` and `recommendation.md` are correct and meet their outcomes. The last agent checked the code and submitted nothing: `the agent produced none of its declared outputs (all optional): event, comment.md`.
- **An extra run by the evaluator** with consistent answers (ready-for-agent) passed: `PASS real-ev-agent (readyForAgent)`, 8 agent calls, 83 s. The brief starts with the disclaimer and has acceptance criteria; the comment and labels reached the fake tracker. Grill asked nothing, so no agent loop ran with real agents.

## Hierarchy and context

From `reply-cancelled`, `agent.Grill.1.json`:

> ## Where this state sits
>
> - Process Triage — Move an issue or external PR of the project tracker through the triage roles, as the maintainer directs. Expected outcome: The item carries one category role and one state role with the comment its state asks for, or the maintainer has the list they asked for, or nothing changed.

That is all the ancestor context any agent gets. The inputs are declared and well described, so agents still have their data.

## Agent states

| State | Tier / effort | Judgement |
| --- | --- | --- |
| Interpret, ListReady, Fetch | small / low | fits: extraction and listing |
| Attention | normal / medium | fits, slightly high for a listing |
| Gather, Verify | normal / high | fits: exploring code, reproducing a claim |
| Recommend | normal / medium | fits |
| Grill | big / high | fits: domain modelling, glossary and ADRs |
| DraftBrief, DraftHumanBrief, DraftNotes, DraftImplemented, DraftRejection, DraftExplanation, DraftProgress | normal / medium | fits: writing against rules |
| ApplyAgentReady, ApplyHumanReady, ApplyNeedsInfo, Close, ApplyNeedsTriage | small / low | fits: commands with a checked result |

No state lacks a tier or effort, and none names a vendor's model.

## The path checks

- Routes and visits pin each kept path, and `check.sh` printed no `AMBIGUOUS` line.
- `attention-revised`, `interpret-revised` and `listed` take the same route and differ only in `visits`. Their file checks are the same three headings.
- `list-ready-revised` checks no file, so nothing proves `ready.md`.
- No path checks `comment.md`, the main product of a triage (`NEEDED Triage: file comment.md`).

## What the model could not express

- An override by the maintainer while a step runs (departure). It is possible only at a form or by a new run.
- Waiting for the reporter's reply (departure). The run ends `waitingOnReporter`, and a new run resumes from the notes.

Missing from the library, and not declared:

- An agent cannot say that "already implemented" is false.
- An item carrying both category roles is not flagged; `Fetch` picks one.
- `ConfirmMove` shows the comment but not the text of the `.out-of-scope/` file (the writer says so in its closing note, `RESULT.md` does not).

## Top three changes

1. `alternatives/D-compiler/compiler/routes.ts`: make the route search respect the values an outcome or answer fixes. This would recover the dropped ends and raise C2.
2. `alternatives/D-compiler/compiler/compile.ts`: build the real-agent path from the first-outcome route with consistent answers. This addresses C9.
3. `alternatives/D-compiler/compiler/chart.ts` (`prunePhases`), with `writer/GUIDE.md`: keep the source's stages as phases. This raises C4.

## Findings

There are no `FRICTION:` lines in this run; the evidence is the driver's log, `RESULT.md` and the writer's transcripts.

1. **skill, high.** Compiler D drops 83 generated paths as 'not realizable by the generated data' (RESULT.md, Notes) and still reports 'Verified' and 'check: ok'. Only 1 of the 4 expected ends keeps a path (readyForAgent, by a quick move with no brief). readyForHuman, waitingOnReporter, closedWontfix, leftInTriage, the grill loop, the role conflict and Pick have none: 114 of 148 pairs unproved. The routes are realizable: 12 paths written by the evaluator through them all pass on the unchanged chart. Cause: the route search does not know the values an edge fixes. It pairs Interpret:triageAsked (which sets mode to "triage") with StateCheck:movingToAgent (which needs mode "move"), and Direct:wontfixDirected (state wontfix) with a branch needing another targetState. witness() then finds no slot ('no writer of mode before it is read') or overwrites the answer.
   **Fix:** alternatives/D-compiler/compiler/routes.ts, stepNext: after a non-decision step, instead of only deleting the pins of the cells it writes, pin each cell the edge sets to a literal (outcome or answer `set`) and each cell set from an answer field the answer's `when` fixes (state == "wontfix"; for `in [..]`, the allowed set). Refuse a decision branch whose example contradicts them. The search then picks moveAsked or the right Direct answer by itself.
2. **skill, high.** The check passes with ends no path reaches: the writer stopped at 'check: ok' with 4 of the 5 state-role ends unproved, and its closing note calls this a leftover. RESULT.md opens with 'Verified'.
   **Fix:** alternatives/D-compiler/check.sh and compiler/compile.ts (--report): print a finding (UNCOVERED end <e>, loop <l>) and exit 1 when an end of the model, or a loop through a person, has no kept path. Head RESULT.md with 'n of m ends covered', not 'Verified'.
3. **skill, high.** The real-agent path cannot end as it expects. paths/real-listed.json asks "Let's look at #42" and expects listed. The agent rightly claimed triageAsked, and the filler answers then directed wontfix / already implemented for a live bug. The run ended failed. The generator chose the path because no path following first outcomes was kept.
   **Fix:** alternatives/D-compiler/compiler/compile.ts, the real-agent block (const happy): never fall back to a path whose agent hops are not first outcomes. Build the path from the recommended first-outcome route, with form answers consistent with its end (state ready-for-agent), and report a finding when there is none.
4. **skill, medium.** DraftImplemented has one outcome, drafted, so an agent that finds no existing implementation has no event to claim. In the C9 run it checked the repository, found the bug live, submitted nothing, and the run ended failed instead of returning to the maintainer.
   **Fix:** alternatives/D-compiler/writer/GUIDE.md, agent paragraph: when a step's brief rests on a claim a person made (already implemented, rejected before), give it an outcome for the claim being false, routed to the form that made it (here notFound to Direct or AskWhy).
5. **skill, medium.** The chart is flat: 35 leaves under the root, no composite. The writer had an Evaluate and a Grilling phase. Grilling was dissolved ('it shares 2 cell(s) inside while 6 cross it') and the final model has "phases": []. An agent's 'Where this state sits' therefore shows only the root, nothing about evaluating, grilling or applying an outcome.
   **Fix:** alternatives/D-compiler/compiler/chart.ts, prunePhases: keep a phase that shares at least one cell and has an outcome one of its steps writes (warn on a wide contract rather than dissolve). writer/GUIDE.md: ask for a phase per numbered stage of the source.
6. **skill, low.** Path data that tells little or contradicts itself: every path but the setup one sends the request "Let's look at #42" even when its route is attentionAsked or readyAsked. list-ready-revised checks no file though ListReady writes ready.md. reply-cancelled pins wontfixWhy "already implemented" beside targetState ready-for-agent.
   **Fix:** alternatives/D-compiler/compiler/artifacts.ts: check every file a kept path's agents write, by a line of its example when it has no headings. In baseAnswer leave out optional fields the answer's `when` does not name. Let an outcome's example carry start parameters (request).
7. **engine, low.** A real agent that calls submit_outputs with {} gets the run ended failed ('the agent produced none of its declared outputs (all optional): event, comment.md'), though the state has 3 rounds for a malformed answer.
   **Fix:** packages/fsm.process: treat an empty submission of a state with an event table as a malformed answer (revise, with the rules' messages) before failing.
