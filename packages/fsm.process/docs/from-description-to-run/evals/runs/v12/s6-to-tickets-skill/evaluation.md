# Evaluation: s6-to-tickets-skill, v12 (Formalize export)

The evaluator reran this in `/tmp/claude-0/s/095379950585/scratchpad/fzi/v12/s6-to-tickets-skill/eval/s6-to-tickets-skill/`, with `FSM_CLI=packages/fsm.process/scripts/cli.mjs`. The copies there are:

- `scripts/`: a frozen copy of the scripts;
- `a` and `b`: work copies;
- `c`: a static copy, with an evaluator's `processes/cases.json`;
- `d`: a real-agent copy, with an evaluator's fixture repository and `paths/real-local.json`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 2 | `validate` gives `valid: ToTickets` plus warning D5 on PublishToTracker ("shares 2 cells inside and 8 cross it"). `build` is ok. |
| C2 | 0 | The export has no `paths/`. Both `check.sh a` and `check.sh b` stop at `RULE NO CASE DraftTickets: drafted` (LAYERS FAILED), so no path runs. `check.sh --static --paths` had not finished after 30 minutes. `--static` alone gives `ok, 3 warnings, 11/11 states, 6 ends witnessed`. None of the expected ends (published, notApproved, setupMissing, the cycle send-back) has a path in the export. |
| C3 | 3 | The setup check writes a notice. Context and exploration come before drafting. Tracer-bullet slices carry blocking edges; `drafted` requires `blockedBy` to name only lower numbers. Expand/migrate/contract batches, the verify ticket and the review with approve or changes are all there. The tracker comes from the config (local files or issues). The parent issue is left alone. Nothing is invented, and the extra states (ChooseTracker, TellSetup) follow from expert answers. |
| C4 | 2 | The hierarchy is one composite, PublishToTracker [ChooseTracker → WriteTicketFiles or PublishIssues], with 8 leaves under the root. That is thin, but fits a linear skill. The person is an ask (ReviewBreakdown, decline → notApproved). The tracker choice is a trigger (ChooseTracker). The bound is a counter (`drafts` < `maxDrafts` 3). There are no scripted stand-ins. Tiers and effort per agent state are listed below. |
| C5 | 3 | Descriptions are imperatives with outcomes. Events are past facts (`drafted`, `approved`, `published`, `incomplete`). The MAPPING lint is ok. |
| C6 | 2 | The `drafted` rule reads only the agent's outputs and is bounded. But no case makes it hold: Formalize left `RULE NO CASE`, plus two RULE AGENT EVENT warnings (the enum lists `incomplete` and `checkFailed`, and neither is a claim). With the evaluator's three cases, `cases: ok (6608 cases, 3 from cases.json)`: a cycle goes to `incomplete`, and on the last draft to `checkFailed`. |
| C7 | 2 | `a` and `b` give identical output. The static run with paths does not terminate in reasonable time. |
| C8 | 2 | `logs/metrics.json`: 3 Validate rounds and 2 rework agent calls. Wall time is 1159 s, the expert waited 44 s, so machine time is 1115 s, at a cost of $5.33 for 19 agent calls and 13 questions in one round. The run hit a dead end: Draw failed, and the export is `unverified`. |
| C9 | pass | `CHECK_LAYERS=0 check.sh d claude real-local` gives `PASS real-local (published)` with real agents CheckSetup, GatherContext, ExploreCodebase, DraftTickets and WriteTicketFiles. The route is `CheckSetup -provided-> GatherContext -> ExploreCodebase -> DraftTickets -drafted-> ReviewBreakdown -approved-> ChooseTracker -localFiles-> WriteTicketFiles -published->`. Two good tickets were written under `world/repo/.scratch/tag-notes/issues/` (what to build, blocked by, ready-for-agent status, acceptance criteria). Only `.scratch/` changed in the repository. PublishIssues was not run. |

**Total: 16/24.**

## C4: tiers and effort

| State | Tier / effort |
| --- | --- |
| root default | normal/medium |
| CheckSetup | small/low |
| GatherContext | small/low |
| ExploreCodebase | normal/medium (inherited) |
| DraftTickets | big/high |
| WriteTicketFiles | normal/medium (inherited) |
| PublishIssues | normal/medium (inherited) |

The choice is sensible: the only big state is the drafting.

"Where this state sits", from `d/.home/real-local/runs/c818537a-…/instances/root/jobs/agent.DraftTickets.1.json`:

> Where this state sits
>
> - Process ToTickets — Break a plan, spec or conversation into tracer-bullet tickets with their blocking edges and publish them to the configured tracker. Expected outcome: The approved tickets are published to the configured tracker, or nothing is published and the run says why.
>
> ## Inputs
> - `context.md` (optional; present)
> - `exploration.md` (optional; present)
> - variable `codebase` = "…/world/repo" — The repository directory worked on.
> - variable `request` = "Break the tag-notes spec into tickets." …
> - variable `drafts` = 0 — The incomplete drafts made so far.
> - variable `maxDrafts` = 3 — …

## Path checks

The export carries no paths. In `--static`, the only path layer reached, the generator made none: it stopped at DraftTickets:drafted. `--static --paths` never finished. There were no AMBIGUOUS lines to judge, because no path ran. The evaluator's real path `real-local` passes.

## Expert answers

All 13 questions were answered in one round, and all are honoured:

- a decline ends in notApproved;
- the bound is 3;
- the frontier is out of scope;
- the tracker is reached through its CLI;
- `codebase` and `trackerConfigPath` are parameters;
- the setup notice is a file.

## Findings

See `evaluation.json`. The biggest loss is that Formalize gave no case for the composite `drafted` rule. As a result Draw failed, the export ships without paths, and both C2 and C8 lose points.
