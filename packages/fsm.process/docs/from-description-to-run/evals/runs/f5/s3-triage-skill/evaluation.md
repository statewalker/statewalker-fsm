# Evaluation: s3-triage-skill, f5 (Formalize3 compiler)

Total: **22 / 24**. C9: **pass**. Rerun on fresh copies `a` and `b`, one after the other, with a frozen copy of the skill's scripts. The process covers the source closely, and a real-agent run did its work correctly. Two faults cost points, and in both cases the generated paths record the fault as the expected result:

- one confirmation form lets an item reach ready-for-agent without its claim being verified;
- `Close` accepts an item that carries the wrong category.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate: ok; build: ok` on both copies; `valid: Triage`, no warning. |
| C2 | 3 | 134 of 134 scripted paths PASS on both copies. Expected ends: `ready-for-agent` with brief (`entry-unlabeled-route-for-agent`), `ready-for-human`, `needs-info`, and `wontfix` for all three reasons. The grilling loop runs in `answer-round-round-answered`, role conflict in `clear-conflict-conflict-cleared`. |
| C3 | 2 | All stages, modes and decisions are present: resuming, role conflict, reporter's reply, missing label mapping, disclaimer check, PR wording. `needs-info` ends the run, with a stated reason. One point off: `ConfirmUnusual` `changed` skips verification (finding 1). |
| C4 | 3 | People are `asks`, routing is data, drafting is separate from posting, and agents hold the tools they need. The tracker is reached by agents through `gh`. No spawn is needed. Composites and tiers fit (below). |
| C5 | 2 | Descriptions are imperatives, events state one fact, and outcomes name cells. One point off: the root promises "one category role … the maintainer decided on", but `Close` does not hold it (finding 2). |
| C6 | 3 | CEL event tables only. Agent steps stop after 3 calls (`rounds.max`). The other loops pass through a person. The only TypeScript is the generated stand-in player. |
| C7 | 3 | All 134 traces (end, steps, visits, children, files, vars, forms) are identical between `a` and `b` once run ids and the copy's folder name are normalised. One instance per run. |
| C8 | 3 | `logs/metrics.json`: 2 `Compile`, 1 `Check`, no `Fix`, no dead end. 783 s machine time, 2 agent calls, $2.578, 1 question round (5 answers). The writer's own `check.mjs` calls inside a model call are not logged, so they are not counted. |
| C9 | pass | See below. |

## Expectations

| Expectation | Met |
| --- | --- |
| Roles are the ends or decisions, not a copied label list | Yes: five role ends, `Route` decides |
| Agent work: categorise, verify, write the brief | Yes: `Recommend`, `Verify`, `AgentBrief` |
| People: maintainer's decisions, reporter's answers | Yes: eight maintainer forms. The reporter answers on the tracker between runs, and `Entry` handles `replied` |
| Tracker modelled, disclaimer carried, gap recorded | Yes: `comment.md` must start with the disclaimer. `RESULT.md` lists the fakes |
| PR as a parameter or branch | Yes, as `itemKind` and wording in the briefs, but never run (finding 3) |
| Ends | All four, plus `needsTriage` and six for lists, stops and failures |

## Hierarchy and context

`Attention`, `Intake`, `Assess`, `Shape` (with `Grilling` inside) and `Apply` are real phases of the source. Each has a description, an outcome and declared `outputs` its leaves write. This is better than f1 to f3, whose evaluations found a nearly flat root. `Apply` is large (17 leaves) but has one purpose.

From `agent.AgentBrief.1.json` of `entry-unlabeled-route-for-agent`:

> - Process Triage — Take the maintainer's triage request to a list they asked for, or one issue or PR to the triage role they decide on, with the comment that role calls for. […]
> - Inside Triage › Apply — Apply the outcome: draft the comment the state calls for, post it, set the roles, and close a wontfix. Expected outcome: appliedState holds the decided state role as the tracker shows it, and commentUrl the comment posted, when one is called for.
>   - variable `item` = "42" — The number of the issue or PR, without the #.
>   - variable `mode` = "item" — […]
>   - variable `title` = "CSV export drops the last row" — The item's title.
>   - variable `targetOutcome` = "ready-for-agent" — The state role the maintainer decided on, a wontfix with its why.

The context comes from the ancestors and the inputs, not from hand-written text.

## Agent tiers

| States | Tier / effort | Judgement |
| --- | --- | --- |
| Interpret, ListReady | small / low | classification, a simple list: fits |
| ClearConflict, MarkNeedsTriage, PostAgentBrief, MoveToAgent, PostHumanBrief, PostNotes, Close, KeepInTriage | small / low | posting and labelling with a clear check: fits |
| ListAttention, ReadItem | normal / medium | extraction with some judgement (external PRs, reporter activity, prior notes): fits |
| Recommend, JudgeShape | normal / medium | judging: fits |
| HumanBrief, InfoNotes, ExplainBuilt, ExplainBug, RecordRejection, ProgressNote | normal / medium | writing: fits |
| Explore, Verify, Grill, AgentBrief | normal / high | search across code, reproduction, grilling, the main brief: fits |

No state names a vendor's model, and none lacks a tier.

## Real agent (C9)

`check.sh <copy> claude real-entry-unlabeled-route-for-agent`: `PASS real-entry-unlabeled-route-for-agent (readyForAgent)`. Nine agent states ran once each, none sent back.

- `verification.md` reproduces the bug (3 orders give 2 rows) and names the code path.
- `findings.md` says where an existing implementation was looked for, and reads the ADR and `.out-of-scope/`.
- `comment.md` starts with the disclaimer and follows AGENT-BRIEF.md.
- The fake's log shows one comment and the label changes (`needs-triage` added; then `bug` and `ready-for-agent` added and `needs-triage` removed), followed by a read-back.
- The fixture repository was left clean.

`Grill` (the agent loop) and 14 other agent states were not run by a real agent.

## Path checks

- `check.sh` prints no `AMBIGUOUS` line. Scripted paths pin route, visits, forms and variables, so they are distinct.
- `files` checks are mostly headings and the disclaimer, which paths with the same end share. They tell little; the route and variables carry the proof.
- Three paths pin a wrong result (finding 2). `confirm-unusual-changed` pins the skipped verification (finding 1).
- The real-agent path checks only its end.
- 7 of 177 pairs are `unproved` by any trace, all of them a form asked again. Six proposed paths were dropped (`RESULT.md:324-329`). This is far better than f4 (53 pairs, 48 paths).

## Findings

1. **model, high.** `ConfirmUnusual` `changed` goes straight to `Route` (`model.json:2356`). After `Direct` "wontfix, already implemented", which skips `Shape`, the maintainer can change to ready-for-agent, and the item gets a brief and the role with no `Verify` and no `JudgeShape`. `paths/confirm-unusual-changed.json` runs exactly this and passes. `MAPPING.md` records that the named state is applied without a second flag, not that verification is skipped. f4 had the same kind of fault.
   *Fix:* route `changed` to `Shape` when no `verification.md` exists and the new state is not a wontfix. In general, have the compiler report a step that some routes into an end skip.
2. **model, high.** `Close` checks only `outputs.appliedState == "wontfix" && outputs.closed` (`model.json:3295`). The other posting steps also compare `appliedCategory` with `category`. Three paths end `wontfix` with `category: enhancement` and `appliedCategory: bug`: `entry-unlabeled-route-enhancement-rejected` (lines 79 and 87), `entry-replied-route-enhancement-rejected` and `record-rejection-revised`. A closed item with the wrong category passes.
   *Fix:* add `outputs.appliedCategory == vars.category`. Have the compiler report a value read back that is never compared with the decided one.
3. **engine, medium.** The pull request half is never run. No path has `itemKind: pr`, and the fake answers `gh pr view 42` with "Could not resolve to a PullRequest" and `gh pr list` with `[]`. Checking out a diff, external PR discovery and the `[PR]`/`[issue]` tags have no test. f3 and f4 had the same gap.
   *Fix:* cover each value of a cell listed as a variant by the model, and require a fake response for each.
4. **engine, medium.** The fake tracker cannot show an enhancement. After `gh issue edit 42 --add-label enhancement --add-label ready-for-agent`, `gh issue view 42` still shows `bug`. A real run on an enhancement therefore cannot pass the category check in the posting steps, and would hide finding 2 in `Close`. `gh issue view 35` and `37`, items its own lists show, give "unknown command".
   *Fix:* let the fake keep a set of labels per item instead of one canned answer per flag.
5. **engine, medium.** All 135 paths start with "Let's look at #42", but in 65 of them `Interpret` reads a move (51), an attention list (7), a ready list (6) or nothing triage does (1). `ready-for-human`, `needs-info`, `needs-triage` and `wontfix` are reached by a move to `ready-for-agent` that the form then changes. The stand-ins hide this. f1 and f2 had it too.
   *Fix:* let an outcome's `example` set the start parameter that leads to it.
6. **model, medium.** `ExplainBuilt` has no "not found" outcome, only `pointerDrafted` and `systemDown`. The maintainer can choose "already implemented" when `Explore` found nothing. The agent must then invent a place or fail three times and end `blocked`. The guide asks for a "not found" outcome (`writer/GUIDE.md`, agent steps), and no check enforces it.
   *Fix:* add `notFound`, back to `Direct`.
7. **engine, low.** `RESULT.md` says "Findings: None is open" while its notes list six dropped paths, and says of the reference docs "No fake", though `fixtures/reference/` holds both files and the real agent read AGENT-BRIEF.md.
8. **engine, low.** When a step fails or uses up its calls, `blocked.md` says only that the triager "could not finish its step, or its result kept failing the check". The step and the last refused check are lost.
9. **scenario, low.** The expectations name ends but no loops, and accept a PR branch that exists only as wording, so C2 gives full marks without a PR path.

There are no `FRICTION:` lines to quote: the log is written by the driver.

## What the model could not express

The model states no departures (`RESULT.md`: "Departures: None"). In practice:

- "The maintainer can override at any time" holds only at forms and in a new request, not while an agent works. This is recorded as an assumption, where f4 stated it as a departure.
- Code cannot call the tracker, so each tracker action is checked only against what the agent says it read back.
- Waiting for the reporter is left to a later run. That is a choice with a stated reason, not a limit.
- The reason an agent step failed is not available to the handler that writes `blocked.md`.

## Top three changes

1. `formalize3/compiler/completeness.ts`: two new findings. (a) An outcome that `requires` a value read back from a system, where sibling steps compare it with the decided cell and this one does not. (b) An end reached by routes that skip a checking step other routes into it pass. These would have caught findings 1 and 2, the two points lost.
2. `formalize3/compiler/routes.ts` with `model.schema.json`: outcome examples that set the start parameter, and a list of variant cells (`itemKind`) whose every value needs a path. This covers findings 3 and 5.
3. The `fake` in `model.schema.json`, its player in `formalize3/compiler/artifacts.ts`, and `writer/GUIDE.md` ("Outside systems"): label sets kept per item, and every listed item viewable. This covers finding 4 and lets real agents reach the other ends.
