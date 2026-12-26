# Evaluation: s6-to-tickets-skill, run A3 (alternative A, skill v22)

An evaluator with a fresh context wrote this. Every result below was rerun on copies under `/tmp/claude-0/s/950942491383/scratchpad/eval/A3/eval/s6-to-tickets-skill/` (`a`, `b`: scripted; `c`: real agent). The runs used the frozen `skill-v22/scripts` with `FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs`. Before the runs, `.home/` and `logs/check/` were removed from each copy, so each copy started fresh.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate a/processes`: `valid: TicketFile, ToTickets` (also with `--strict`, no warning). `cli build a/processes --home buildhome`: `TicketFile db2771…`, `ToTickets 9ce40d…`. In `check.sh`: `validate: ok; build: ok`. |
| C2 | 2 | All 9 scripted paths pass on both copies (`a.out`, `b.out`: `PASS gen-cancelled-1, gen-cancelled-2, gen-incomplete, gen-published, gen-unreadable, incomplete, local-wide, smoke, walk-unconfigured`), and `real-issues` passes with claude. **Run by a path:** `published` on a real tracker (`smoke`, `gen-published`, `real-issues`); `published` as local files with the wide refactor (`local-wide`, 4 `TicketFile` children); declined at the quiz (`gen-cancelled-1`, and `gen-cancelled-2` after one change loop); the changes loop (`smoke`, `gen-cancelled-2`, `real-issues`); the re-ask (`smoke`); a draft sent back (`incomplete`: `Draft:revise`). The extra ends `unconfigured`, `unreadable` and `incomplete` are also run. **Only proved by the layers:** "a draft with a cycle sent back or failed". The `drafted` rule (`b >= 1 && b < t.number`) refuses any cycle, but no case in `cases.json` and no path holds a cycle or a forward edge. The four `Draft` cases cover a wide refactor, a contract, a one-layer slice and prefactor order. "The agent failing" (`failed`, `checkFailed`) is only in `proof.md`, as `engine`. Two of the expected outcomes are therefore not run by a path. |
| C3 | 3 | MAPPING.md maps every stage of the source: Setup notice → `Setup`/`setup.md`; reference fetch → `CheckReference`/`Fetch`; optional exploring → `CheckExplored`/`Explore`; slicing, wide refactor (expand/migrate/contract/integrate) → `Draft` rules; the quiz with its three questions → `Quiz` fields `granularity`, `edges`, `mergeOrSplit`; the tracker branch → `ChooseTracker`; local files → `TicketFile` per ticket at `.scratch/<feature>/issues/<NN>-<slug>.md`; a real tracker → `PublishIssues` (native or text edges, sub-issues, label "unless instructed otherwise" → `labelTickets`); "Do NOT close or modify any parent issue" → the prompt, checked on the fake's log (`real-issues` asserts `!"op":"close"`, `!"op":"comment"`, `!"op":"edit"…12`). The added ends `unreadable` and `incomplete` come from the owner's answers (`logs/owner-1.json`). Narrowings are declared: "every layer" became ≥ 2 layers, and "frontier" is out of scope because it orders work after publishing. I found no invention. |
| C4 | 2 | People are `asks` (`Quiz`). Data decisions are tables (`Setup`, `CheckReference`, `CheckExplored`, `ChooseTracker`). Per-ticket local files are spawned children (`spawn.forEach vars.tickets`, key `"ticket-"+number`). Agent states have prompts and stand-ins, with tools: `Fetch` [read_data, Read, Bash, WebFetch, Write], `Explore` [… Glob, Grep, Bash, Write], `Draft` [read_data, Read], `PublishIssues` [read_data, Read, Bash, Write]. `Write` is there for `source.md` and `codebase.md`. The checks are bounded (`rounds.max` 3 and 2). There are no waits. The children's files are shared, and the join checks `c.end == "written"`. **Tier and effort**, all fitting: `Fetch` small/low (a copy); `Explore` normal/medium, inherited from the root (reading and judging); `Draft` big/high (design); `PublishIssues` small/medium (a mechanical publish following a doc). No state uses `agent.model`. **Hierarchy:** the root holds 10 flat states with no composite. `chart.md` line 9 says a root of more than about eight states groups its phases into composites, and stays flat only when `validate --strict` refuses the group with D5. MAPPING.md argues D5 would refuse ("a composite of the reading states would share no cell… (D5)"), but no log shows that D5 was tried. A *Gather* phase (`CheckReference`, `Fetch`, `CheckExplored`, `Explore`) whose outputs `source.md` and `codebase.md` flow up, and a *Publish* region (`ChooseTracker`, `WriteTicketFiles`, `PublishIssues`), would each be a real phase with one purpose. So every agent sees only the root in "Where this state sits" (`a/.home/smoke/runs/…/instances/root/jobs/agent.Draft.1.json`): `- Process ToTickets — Break a plan, a spec or a conversation into tracer-bullet tickets, agree them with the user and publish them to the configured tracker. Expected outcome: The approved tickets are published on the configured tracker, and each ticket names the tickets that block it; when the run stops earlier, what stopped it is recorded.` The context the agents need still reaches them through declared inputs, not hand-written text: `Draft` gets `source.md`, `codebase.md`, `request`, `feedback` and `tickets`. |
| C5 | 3 | Descriptions are imperatives ("Check…", "Fetch…", "Break…", "Present…", "Publish…"). Outcomes are checkable (headings, numbering, records). Each event description names one fact. MAPPING.md "Goals" ties each part of the root's outcome to the states that produce it. The three layer findings are contested with reasons in RESULT.md, and the reasons hold: `tickets=["x"]` is a generated non-object; children that are not `written` end as `childFailed`; `parent` is set only on `none`. |
| C6 | 3 | The library is tables only, with no trigger or handler code. The spawn keys are fixed (`"ticket-" + string(int(item.number))`). Agent loops are bounded by `rounds`. The only unbounded loop goes through a person (`Quiz:changesAsked`), which is allowed. `scripted/index.ts` imports only the fixed stand-in player. |
| C7 | 3 | Copies `a` and `b` give the same PASS lines. For each of the 9 paths, the `route`, `visits`, `vars` and child lines are the same once the copy name is normalized (`local-wide` has `children: {"TicketFile":4}` on both). The hash of every shared/data file under each home is the same on both (`a51228…`, and per path, e.g. `local-wide 340275c6`). |
| C8 | 2 | `LOG.md`: 3 direct validate runs (`logs/01`, `03`, `14`) and 12 `check.sh` runs in 14 min 45 s; `logs/metrics.json`: 898 s, $5.47. There were dead ends, all caused by the tool: a hand-written path was overwritten and another deleted by `check.sh` (FRICTION 1), and check 9 regenerated `smoke` toward `unreadable`, so it ended `NOT ENDED smoke (expected unreadable; waits on nothing: ToTickets/Quiz)` (`logs/12-check.txt:39`) and had to be taken over (FRICTION 2). |
| C9 | pass | `check.sh c claude real-issues` → `PASS real-issues (published)`. Route: `Setup -configured-> CheckReference -given-> Fetch -fetched-> CheckExplored -unknown-> Explore -explored-> Draft -drafted-> Quiz -changesAsked-> Draft -drafted-> Quiz -approved-> ChooseTracker -remote-> PublishIssues -published->`. What the agents wrote matches the outcomes. `source.md` has `## Body` and `## Comments`. Draft made 4 tickets (1 prefactor and 3 slices, each with ≥ 2 layers and edges only to smaller numbers). After the feedback, it added "Archiving works from the keyboard too…" to ticket 2. The fake tracker log has `create` #13–#16, all with `ready-for-agent`, `subIssue` parent 12 ×4, and `blockedBy` 14←13, 15←14, 16←14. It has no close, edit or comment. #12 is still OPEN, labels `["enhancement"]`, body unchanged. The issue bodies have Parent, What to build and Acceptance criteria, and no Blocked by section (native). |

**Total (C1–C8): 21 / 24.**

## Expectations

- Sequence gather → explore (optional) → draft → quiz → publish: met.
- The quiz loop is driven by a person. Feedback reaches the next draft through `feedback`, a cell `Draft` reads, and `real-issues` shows it applied. Declining ends at `cancelled` with nothing published: met.
- Drafting is agent work. The ticket list has title, blockedBy, delivers and criteria. The wide-refactor sequence is enforced by rules and run in `local-wide`: met.
- Publishing branches on the tracker. Local files go one per ticket, numbered in dependency order. The real tracker is reached by an agent with Bash and `gh`: met.
- Dependency order: a real tracker is published blockers first, by the prompt and the record check. Local child files are spawned all at once, and their numbers already carry the order. The plain loop is acceptable, but MAPPING.md argues the "frontier" sentence away instead of reasoning about the publishing order.
- A blocking cycle is caught structurally by the `drafted` rule (send-back, then `checkFailed`), but neither a case nor a path ever exercises a cycle: partly met.
- The parent is never changed: met, and verified on the fake's log.
- Ends: published and declined are run. Cycle and agent failure are proved only.
- Outside resources are start inputs (`request`/`reference`, `repo`, `tracker`/`trackerRepo`/`trackerDoc`), and the agent states list their tools: met.

## Path checks

`check.sh` printed no `AMBIGUOUS` line. The paths that share an end differ by `route` (`smoke` / `gen-published` / `real-issues` / `local-wide`; `gen-cancelled-1` / `-2`; `incomplete` / `gen-incomplete`). Weak checks:

- `walk-unconfigured` checks only `route: ["Setup:unconfigured"]`, not that `setup.md` was written.
- `gen-unreadable` checks the route, not `problem`.
- No path checks the `text` blocking variant, or `labelTickets: false`. Both exist only as stand-in rows.

## Reproduction note

On fresh copies, both scripted runs print `proof: … ToTickets 7/8 ends`. The missing end is `incomplete`, reported as "no route to it walks with the data". The session's last run (`logs/15-check.txt:29`) printed 8/8. The static proof depends on what earlier runs left in `logs/check/`, which confirms FRICTION 2.

## Findings

1. **skill, high**: the static results depend on leftover state, and the smoke generator can aim at a failure end.
   - Evidence: on a fresh copy, `proof.md` gives 7/8 ends, against the session's 8/8. In check 9, `static.mjs` regenerated `smoke` "to `unreadable`" (`logs/12-check.txt:30`), and that path then ended NOT ENDED.
   - FRICTION 2: "the static results depend on the paths and traces left by earlier runs and on the order of `cases.json`. With no change to the charts, the proof went from 8/8 to 6/8 and back, and the smoke path went from `published` to `unreadable`, which the generator counts as a success end."
   - Fix:
     - `scripts/static.mjs`: compute the proof and the walk from the charts and `cases.json` only. Ignore `logs/check/*.trace.json`, or clear them at the start of `check.sh`.
     - `scripts/static.mjs`: aim `smoke` only at an end in the root's outcome. Exclude ends named for a stop (owner-answer ends, engine ends).
     - `reference/testing.md` step 7: say that the result is independent of the order of `cases.json`.
2. **skill, high**: `check.sh` overwrites and deletes the session's own files.
   - FRICTION 1: "It merges rows gated to `gen-…` paths, with values like `"x"`, into `scripted/standins.json` and reformats it… my `walk-unconfigured.json` without that key was overwritten and my `gen-unconfigured.json` was gone after the next check."
   - Fix:
     - `scripts/static.mjs` and the shared generator: never write or delete a `paths/*.json` that lacks `"generated": true`.
     - Write the generated stand-in rows to `scripted/standins.gen.json`, which `lib/standins.ts` reads after the session's rows, never into `standins.json`.
     - `reference/testing.md` lines 3, 13 and 14: say that both are kept.
3. **skill, medium**: a failure the expectations name is not exercised.
   - The "blocking cycle" and "agent failing" outcomes are only proved. A cycle is refused only as a side effect of the "smaller numbers" rule, and no case shows that.
   - FRICTION 7 ("no generated path took `Explore`") shows the same gap from the generator's side: hand paths were needed for `Explore` and for local files.
   - Fix:
     - `reference/testing.md`: for every rejection the source implies (here a cycle: "blockers first" is impossible), add a named case in `cases.json` whose `expect` is the send-back. Add one path whose stand-in rows (`attempt` 1–3 invalid, or `fail`) reach `checkFailed`, then `failed`, for one agent state.
     - The generator: emit such a path per agent state with `rounds`.
4. **skill, medium**: the skill's advice on parameters without a default conflicts with the generator.
   - FRICTION 6: "`people.md` wants a value needed later to be a parameter without default. The generator then fills it with a placeholder, so the `unconfigured` path can never be right."
   - Fix: in `reference/people.md` line 25, allow a default of `""` read as missing. Alternatively, make the generator leave a non-required parameter that has no default unset on a route whose decision needs it missing.
5. **skill, medium**: the case format in the reference does not match the checker.
   - FRICTION 3: "`testing.md` says an agent's outputs in a case go in `"outputs"` (or `"vars"`). The shared checker reads only `"vars"`."
   - Fix: make `scripts/shared/` accept `"outputs"`, or correct `reference/testing.md` line 36 to `"vars"` only.
6. **skill, low**: the reference asks for something the validator refuses.
   - FRICTION 5: "`chart.md` asks for a file two states use in the root's `cells`, but D2 refuses it when the readers declare it `"required": false`."
   - Fix: in `reference/chart.md` line 9, add that optional reads are not counted toward D2, so such a file stays out of `cells`. Better, make D2 count optional reads the way it counts optional variables.
7. **skill, low**: the hierarchy guidance was not applied.
   - `chart.md` asks to try composites when the root has more than about eight states. The session argued D5 without running it, and the agents see only the root.
   - Fix: in `SKILL.md` and the `MAPPING.md` lint (`scripts/mapping.mjs`), require the D5 message as evidence (a log line) when a root of more than eight states stays flat.
8. **skill, low**: the skill gives no advice on showing a person what changed in a re-presented artifact.
   - FRICTION 10: "a numbered list … hides a change the user asked for in the criteria. The skill has no advice on showing what changed."
   - Fix: in `reference/people.md`, when a loop re-asks over a revised artifact, include the latest `reason` or `feedback` (what was asked) and a short "changed since last time" line in the form's `message`.
9. **engine, low**: X1's message points at the wrong cause.
   - FRICTION 4: "X1 says 'key the path by a parameter' when the real cause is an `exports` pattern (`issues/*.md`) differing from the computed one (`issues/*-*.md`)."
   - Fix: the X1 text should print the declared export pattern next to the computed one when they differ.
10. **scenario, low**: the expectations do not say how strong the evidence for a cycle must be.
    - "A draft with a cycle sent back or failed" does not say whether a structural rule (blockers must have smaller numbers) is enough, or whether a cycle case or path is required.
    - Fix: state "a case or path with a cyclic draft".
