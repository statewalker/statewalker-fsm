# Evaluation: B3 / s6-to-tickets-skill (hybrid B)

The evaluator had a fresh context and reran everything on copies, using frozen scripts (`/tmp/claude-0/s/447329204693/scratchpad/eval/B3/s6-to-tickets-skill/scripts`) and `FSM_CLI=<wt3>/packages/fsm.process/scripts/cli.mjs`. The two copies are `…/eval/B3/s6-to-tickets-skill/a` and `…/b`. Before the runs, `.home` and `logs/check` were removed from both.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate a/processes` prints `valid: ToTickets`, and `--strict` prints the same with no warning. `cli build a/processes --home …/buildhome` prints `ToTickets 07b1996b…` (rc 0). check.sh: `validate: ok; build: ok`, `routes: ok (43 pairs, 17 covering routes)`, `cases: ok (14 table leaves, 7975 cases)`. |
| C2 | 2 | All 13 scripted paths pass in both copies (`a-check.txt`, `b-check.txt`). Expected ends: **published** (local: `gen-published`, `local-wide-refactor`, `no-codebase`; real tracker: `issues-merged`, `plain-edges-in-text`), **declined at the quiz** (`gen-cancelled-1`, and `gen-cancelled-2` after one round of changes), the **quiz loop** with feedback reaching the next draft (`issues-merged` pins `vars.feedback` and both forms). The **draft sent back** is exercised only for a missing contract edge (`local-wide-refactor`: `Draft:revise`), never for a cycle. **Agent failing** has no path. check.sh prints `unproved … 14 of 43 pair(s) no path's trace takes: Fetch:failed, Explore:failed, Breakdown/Draft:failed, …:checkFailed …`, and RESULT.md:77 says so. That is 3 of 4 expected outcomes, counting the send-back. |
| C3 | 3 | Every source step is mapped (MAPPING.md:9-20): setup check, the reference fetched with its body and comments, optional exploration (glossary, ADRs, prefactoring), drafting, the quiz loop with the three questions as fields (Quiz `asks.quiz`), and the tracker branch (local files vs real tracker). The local path is `.scratch/<slug>/issues/<NN>-<slug>.md`, checked in `local-wide-refactor` with zero-padded numbers. Blockers come first, sub-issues, the label, and "Do NOT modify parent" is pinned by the real path on the fake's log (`!"op":"edit","number":12`). The additions are reasoned and marked: `ReadTracker` (it learns "native blocking where it has one"), `RecordStop`/`publishStopped` (an engine-level half-publish, MAPPING.md:20), `cancelled` (allowed). "Work the frontier" is read as publication order, reasoned (MAPPING.md:48). |
| C4 | 2 | **Primitives**: the person is an `asks` form, decisions are tables, agent work is prompts with stand-ins, and the tracker is reached through an agent with `Bash` and the fake `fixtures/bin/gh`. Publishing in dependency order is a counter loop reasoned in MAPPING.md:3, which the expectations allow. A cycle is impossible by rule: Draft's `drafted` requires `t.blockedBy.all(b, b >= 1 && b < t.number)`, otherwise `revise`, and `rounds.max 3` leads to `checkFailed`. **Hierarchy** (the gap): only `Breakdown` {Draft, Quiz} and `PublishIssues` {ReadTracker, NextIssue, ComposeIssue, CreateIssue, RecordStop} are composites. Both have a description, an outcome and declared outputs (`breakdown`, `featureSlug`; `published`, `publication.md`). The gather-context phase (CheckSetup, Intake, Fetch, NeedExploring, Explore) sits flat on the root. Local publishing, `WriteTicket`, is a root leaf beside the `PublishIssues` composite, so source step 5 is split over two levels. **Context**: the Draft prompt gets the root's and Breakdown's description and outcome, see the quote below. **Tiers**: Fetch small/low, Explore (inherited from root) normal/medium, Draft big/high, ReadTracker small/low, CreateIssue small/low. All fit: extraction and mechanical tracker writes are small, codebase notes are normal, the breakdown design is big. No vendor `agent.model`. |
| C5 | 3 | Descriptions are imperatives ("Break the work into tracer-bullet tickets…", "Write the next approved ticket to its own file, blockers first."). Outcomes are checkable ("codebase.md holds the sections ## Current state, ## Glossary, ## ADRs … and ## Prefactoring"). Each event description names one fact. MAPPING.md:90-101 traces each composite outcome to its children. |
| C6 | 3 | Tables only (no trigger code). Rules read declared inputs (the static check reports 26 reads checked, 0 warnings). Every agent loop is bounded (`rounds: {max: 3, onExhausted: checkFailed}` on all five agent states). The publish loops are bounded by `size(vars.breakdown)`. Only the person loop (Quiz) is unbounded. `position + 1` sits in a table's `set` on a transition, not in re-runnable handler code. No imports beyond the generated stand-in index. |
| C7 | 3 | In both copies, every path ends the same way and has the same route and visits (per-path diff of `route:`/`visits:`/`ended` lines: all same). The 103 final `.md`/fake-log files under `.home` have the same content (md5) in a and b. There are no children (`children: {}`). |
| C8 | 2 | LOG.md:29 counts 4 validate runs by hand. The first is the expected step-2 run ("prompts and stand-ins missing (expected)"), so 3 count. There are seven static checks with errors along the way, a background generation run "stopped and restarted, its copy being out of date" (a dead end), and 1 send-back from the reviewer (metrics.json `reworkCalls: 2`, `designTurns: 2`). Wall time: 1831 s for the shell, 15 + 5 min for the design session. |
| C9 | pass | `check.sh a claude real-gift-card` printed `PASS real-gift-card (published)`. Route: `… Draft -drafted-> Quiz -changesRequested-> Draft -drafted-> Quiz -approved-> ChooseTracker -realTracker-> … CreateIssue -created-> NextIssue -issueLeft-> … CreateIssue -created-> NextIssue -published->`. Models: Draft opus big/high, Explore sonnet normal/medium, Fetch/ReadTracker/CreateIssue haiku small/low. The files the agents wrote match the outcomes. `reference.md` has `## Body` and `## Comments`, with tomas's comment about the remainder. `codebase.md` has the four sections, cites `GLOSSARY.md` and ADR 0003, and proposes the tenders prefactor. The second draft honoured the feedback: exactly two tickets, the prefactor folded into the first (`form quiz#2`). The fake tracker's log: `create 13`, `subIssue 13→12`, `create 14`, `blockedBy 14 by 13`, `subIssue 14→12`, label `agent-ready`, and no op on #12 itself. |

Total: 21 / 24.

## Agent prompt context (Draft, scripted path `issues-merged`, `b/.home/issues-merged/runs/…/jobs/agent.Draft.1.json`)

> ## Where this state sits
>
> - Process ToTickets — Break a plan, spec or conversation into tracer-bullet tickets, each declaring the tickets that block it, and publish them to the configured tracker. Expected outcome: Every ticket the user approved is on the configured tracker, blockers first, each naming the tickets that block it (published lists them); …
> - Inside ToTickets › Breakdown — Draft the tickets and iterate on them with the user until the user approves the breakdown. Expected outcome: breakdown holds the tickets the user approved, numbered in dependency order, each with the tickets that block it; featureSlug names the feature.

The context comes from the ancestors and the declared inputs (`reference.md`, `codebase.md`, `conversation`, `breakdown`, `feedback`), not from hand-written text. With a "GatherContext" composite, the agents Fetch and Explore would also get a phase-level purpose.

## Expectations

| expectation | met? |
| --- | --- |
| Sequence: gather (start input, reference fetched), explore optionally, draft, quiz, publish | yes (`Intake`/`Fetch`/`NeedExploring`/`Explore`/`Breakdown`/`ChooseTracker`) |
| Quiz is a person loop; feedback reaches the next draft; declining publishes nothing | yes. `Quiz` has `changesRequested` that sets `feedback`, and Draft reads it. `cancelled` ends before ChooseTracker (`gen-cancelled-*`). C9 shows the feedback applied. |
| Drafting is agent work; tickets have title, blocked-by, delivers, criteria; the expand-migrate-contract sequence | yes. `kind`/`refactor`, and the rule checks expand ← migrate ← contract (and integrate). `local-wide-refactor` pins the four files. |
| Publishing branches on a tracker start input; local is one file per ticket `.scratch/<slug>/issues/<NN>-<slug>.md` in dependency order; the real tracker through an agent with tools | yes (`ChooseTracker`, `WriteTicket` write path, `CreateIssue` with `Bash` and the fake `gh`) |
| Dependency order, blockers first | yes. The draft rule enforces numbering, `NextIssue` builds `issueRequest.blockedBy` from published refs, and `issues-merged` pins `issueRequest.blockedBy: ["#13","#14"]`. Reasoned plain loop. |
| A blocking cycle is caught | yes by construction (rule `b < t.number` leads to `revise`, then `checkFailed` after 3). **No path shows it.** |
| Parent never closed or changed | yes. The prompts forbid it, and the real path checks the fake's log (`!"op":"close"`, `!"op":"edit","number":12`); C9 confirms. |
| Ends: published, declined, cycle sent back/failed, agent failing | published and declined have paths. Cycle and agent-failing are routed but have no path (C2). |
| Outside resources are start inputs; agents list their tools | yes (`reference`, `codebase`, `tracker`/`trackerProject`/`trackerDoc`). Fetch has `WebFetch`, `Bash`, `Write`; Explore has `Bash`, `Write`. |

## The path checks

- Each path pins what makes it distinct. `issues-merged` pins both quiz forms, `feedback`, `issueRequest.blockedBy` and `## Parent` in issue.md. `plain-edges-in-text` pins `nativeBlocking: false`, the empty label, and `## Blocked by` in the body. `tracker-refuses` pins publication.md. `no-codebase` pins the quiz text "did not explore" and no codebase.md. `local-wide-refactor` pins the reask form and two ticket files.
- check.sh ran its ambiguity check (more than one path, none named) and printed **no AMBIGUOUS** line.
- The generated paths check only route and visits (plus `vars.breakdown` on `gen-published`/`gen-publishStopped-1`). The route already makes each distinct. `gen-published` is internally odd: its params say "rename the customer id", but its generated stand-in rows return the gift-card breakdown. That is harmless, but its `vars.breakdown` check pins stand-in content, not behaviour.
- Gaps: no path with a cyclic draft, and none ending on `failed` or `checkFailed`.

## Expert answers

No question rounds were held (metrics `questionRounds: 0`; RESULT.md "None asked"; no `r<n>-form.md`). There is nothing to honour.

## Findings

See `evaluation.json`. The most important:

1. **skill (high)**: no path runs the cycle send-back or the agent-failure ends. RESULT.md:77: "`failed` routes and the three-call bounds are proved by the routes layer, and no path runs them." Fix, in `references/testing.md` and SKILL.md step 5: a trial path for each structure-rule send-back the source states and for one `failed` end (a stand-in `fail` row). Act on check.sh's `unproved` line.
2. **skill (medium)**: the hierarchy is flat. Gather-context is a flat run of root leaves, and local publishing is a root leaf while tracker publishing is a composite. Fix in the hierarchy guidance: one composite per source stage (`GatherContext`, `Publish` holding both branches), with outputs flowing up.
3. **skill (medium)**: undocumented friction in tables.md and testing.md (computed write paths against required globs; `vars` for params in cases.json), and no warning when a guarded send-back reads a `required: true` output. That last gap caused the one review send-back. FRICTION lines LOG.md:23, 24, 39.

The engine findings are the generator's fixed simulated params (6 targets not generated) and the scope analysis ignoring optional file inputs. The scenario finding is whether a structural no-cycle rule needs its own path.

## Hybrid: top three changes that would have raised the score

1. **Code check** (`alternatives/B-hybrid/processes/Hybrid/prompts/Check.md`): the full-check section keeps only `FAIL, NOT ENDED, AMBIGUOUS and LAYERS FAILED` lines, and so it drops check.sh's `unproved` line, which named `Draft:failed`, `Draft:checkFailed` and the others. Quote it under Advice, and list each end (`failed`, `checkFailed`) that no path reaches. The design session would then have written those trial paths (C2 to 3).
2. **Verify prompt** (`…/prompts/Verify.md`): its C4 already says "never a flat root over several such phases", yet the reviewer passed a root with seven leaves. Make it list the source's stages next to the composites and send back a stage spread over root leaves, or split across levels (C4 to 3). Under C2, also make it ask for a path for each error end the chart has (`failed`, `checkFailed`), not only for the source's ends and person loops.
3. **Design prompt** (`…/prompts/Design.md`, item 2): it asks for trial paths only "when the check says a path for an end or a person loop was not generated". Extend that to "every end the chart has, including agent-failure and check-exhausted ends, and one path for each rule that guards an order or structure the source states (e.g. a cyclic draft sent back)". Also tell it to run `--paths` once, in the background, on a fresh copy. That avoids the restart dead end and the 150-220 s reruns (C8).
