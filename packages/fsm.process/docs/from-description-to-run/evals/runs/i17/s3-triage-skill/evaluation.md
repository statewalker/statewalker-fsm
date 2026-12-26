# Evaluation: i17 / s3-triage-skill (skill v19)

Reran everything on copies. Commands below use frozen scripts in `/tmp/claude-0/s/095379950585/scratchpad/eval-i17/s3-triage-skill/scripts` and `FSM_CLI=packages/fsm.process/scripts/cli.mjs`.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh a` and `check.sh b` both print `validate: ok; build: ok`. The session's `logs/03-validate.txt` shows `valid: Triage` with no warnings. Its `02-validate.txt` warning (A1 on Post) was fixed. |
| C2 | 3 | 22/22 scripted paths PASS, twice: on copy `a` (54 s) and on copy `b`. `check.sh --mapping b` prints `MAPPING.md: ok`. There are no `AMBIGUOUS` lines. Every end in `expectations.md` has a path: ready-for-agent (`bug-agent`, plus others), ready-for-human (`pr-human`), wontfix as `alreadyImplemented` (`implemented`) and as `rejected` (`rejected-bug`, `rejected-enhancement`), needs-info (`conflict`, `needs-info-resume`). Every loop has a path: Pick unlisted (`ready-list` visits 3), Direction unusable (`implemented` visits 3), FlagDirection sendBack (`unusual-flag` visits 2), the check bound (`draft-bound` Draft 3), the Post re-read (`post-stale`, `post-dropped`). The session lists the untested branches honestly: `Any:empty`, and the declines of Direction, Conflict and Confirm. |
| C3 | 2 | `MAPPING.md` is very thorough: all five numbered steps, the override, the needs-info template, the disclaimer, the PR deltas (`prsInScope`, `collaborators`, `kind`), resuming, ADRs and the glossary, and `/setup-matt-pocock-skills`. One point off for two problems. (1) An invention: the "ready" mode (`What's ready for agents to pick up?`) leads into `Pick`, then into a full `Assess` (path `ready-list` ends `readyForAgent` after re-triaging #9). The source only lists that request as an example query, and no "pick" follows it. This is recorded only as "a mode of its own, sharing Survey" in RESULT.md. (2) An omission in the Cast (see below): the downstream "AFK agent" and "a human" named by ready-for-agent and ready-for-human are neither cast nor marked out of scope. Smaller items cost nothing. The decline end is named `decline`, where people.md would call it `cancelled`. The MAPPING row "path `conflict` (Direction)" is wrong for decline, because `conflict` ends `needsInfo` and never declines. |
| C4 | 3 | The maintainer's acts are `asks`, all `addressee.roles: ["maintainer"]` (Pick, Conflict, Direction, FlagDirection, FlagOverride, AskBrief, Confirm). Data decisions are triggers (Configured, Roles, UnusualDirection/UnusualOverride, GrillGate, BriefGate, CommentGate, Outcome). There are 9 agent states, each with a prompt and a stand-in. Writers have `Read`+`Write`, Grill has `Skill`+`ask`, and Post has `Bash`+`Write`. The tracker is a hidden fake under `fixtures/.server/`, and posting is checked before the effect (Draft → Post). needs-info is an end, as waits.md asks for a reply that starts the work anew. The computed path `.out-of-scope/<slug>.md` is written by the handler `Record`. No children are needed (one item per run). |
| C5 | 2 | Every description is an imperative, and every event names its sender ("The maintainer…", "The triager's … passed the check", "The check found…"). Outcomes are checkable (headings, `Result:` lines, variables). `Goals` covers the root and each composite. Three event descriptions still join two facts with "or", breaking v19's "An event is one fact": `Record.recorded` "The handler wrote the entry, or found none to write." (process.fsm.json:1870), and `UnusualDirection.usual` and `UnusualOverride.usual` "…usual or confirmed." (:1034, :1420). Two more are borderline: `Configured.unconfigured` "missing or incomplete" (:191) and `FlagDirection.sendBack` "did not confirm … and asked for another direction" (:1086). |
| C6 | 3 | `triggers/triage.ts`: every `d.get` key is in its `watch`, counters included (`interpretTries`, `draftTries`, `postTries`). Each trigger returns one event. String constants keep P2 clean. One shared `checked()` helper bounds every agent check at 3, and `Post` has its own once-only re-read (outside.md's effect-state exception). The handlers only open forms. `Record` sets its value without incrementing, so it is idempotent. Imports: only `@statewalker/fsm.process/triggers`, plus the stand-in's own `./tracker.json`. |
| C7 | 3 | Copies `a` and `b`, normalised for paths, run ids and timestamps: all 22 `*.trace.json` and `*.path.json` files are identical. Every `.server/log.jsonl` (the fake tracker's record) is identical. There are no children (0 in both). The only `*.txt` differences are the order in which agent-progress lines flush (`grill-agent.txt`, `pr-human.txt`). |
| C8 | 3 | LOG.md shows 3 direct validates (01: P1/A3 as step 2 asks; 02: one A1 warning; 03: clean), 5 check.sh runs, no dead end, and 22.5 minutes in all (01:33:04 → 01:55:35). The known v19 defect (`--mapping` at step 3 prints `no path file`) appears as a FRICTION line at 01:43:09 but cost no measurable time. It is not docked. |
| **Total** | **22 / 24** | |
| C9 | pass | `check.sh c claude real-bug-agent` → `PASS real-bug-agent (readyForAgent)`. Claude ran Interpret, Gather, Recommend, Verify, Draft and Post; Grill, Query and ReadItem were not run by a real agent. |

## C9: what the real agents wrote

- `context.md` has all five sections. `Looked in:` names `src/`, `test.js`, `GLOSSARY.md` and the ADRs. It reproduced the bug already during gathering (`node test.js --discount`), so the work overlaps Verify, but harmlessly.
- `recommendation.md` reads bug / ready-for-agent, `Already implemented: no`. It raises a real ADR-0001 rounding point for the brief.
- `verification.md` reads `Result: confirmed`, with a script table and the code path `src/cart.js total()`, which matches `codePath`.
- `comment.md` starts with the disclaimer line, then has the five sections of the `briefGuide` fake, with a reproduction table and acceptance criteria.
- The fake's log has one `issue edit --add-label "type: bug,agent-ready"` and one `issue comment --body-file comment.md` whose body starts with the disclaimer. There is no close, and every call names the repo (`--repo acme/shop`).
- The record's `comment` is a URL, where the stand-in gives the id `1001`. The trigger accepts both.

No loop was taken, so the real path does not exercise a revise round. That is acceptable: every loop guards a format rule that no honest input breaks.

## Expectations

- **Roles as ends or decisions, not a copy of the label list as states.** Met. The labels are data (`labels` parameter, `currentState`, `target`). A final decision `Outcome` routes to one end per state left: `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `alreadyImplemented`, `rejected`.
- **Agent work: categorise, verify, write the brief. People: the maintainer's decisions and the reporter's answers.** Met. The agent work is Recommend, Verify and Draft. The maintainer has 7 forms. The reporter's reply is an end that starts the next run, handled through `reporterReplied` and the `needs-info-resume` path.
- **Outside systems as agent work or outputs, with the gap recorded.** Met. `gh` is a hidden fake, and `comment.md` carries the disclaimer, checked by Draft's trigger and by the real path's log. RESULT.md "Outside resources and their fakes" records the gap.
- **The PR branch.** Met. It is a parameter (`prsInScope`, `collaborators`) plus `kind`. Path `pr-human` confirms a diff; path `pr-out-of-scope` covers a named PR when PRs are no request surface. That end is assumed and flagged.
- **Ends: at least ready-for-agent with a brief, ready-for-human, wontfix, needs-info.** Met. wontfix is split into `alreadyImplemented` and `rejected`.

## Path checks

The paths pin what makes each one distinct:
- `rejected-bug` and `rejected-enhancement` differ by `vars.outOfScopeFile` and by the `.out-of-scope/themes.md` file check.
- Six `readyForAgent` paths are told apart by inner steps: `GrillGate:grill`, `Pick:unlisted`, `FlagDirection:sendBack`, `Post:recheck`, `UnusualOverride:unusual`.
- `implemented` pins the note through `forms` (`direction#1` without it, `#2` and `#3` with it).

Two checks carry no weight:
- `bug-agent`'s `vars.outOfScopeFile: ""` is held by every non-rejected path. It is harmless, but it tells nothing.
- `override-cancel` reaches `decline` through an approval *reject*. No path exercises a form whose *status* is `declined` (Direction, Conflict, Confirm, FlagOverride), so that branch of every form trigger is unrun code. RESULT.md lists the forms as sharing the end, which people.md allows; it would still be worth one path.

## Cast

`MAPPING.md` has a `Cast` section:
- **maintainer**: 7 forms, and answers Grill's `ask`.
- **triager**: the skill's one agent.
- **reporter**: `out of run`, with the `needsInfo` end.
- **(check), (decision), (handler)**: the remaining senders.

Each event lists its one sender, the chart's roles are role names only, every form's `addressee.roles` is `["maintainer"]` (the role whose answer ends the state), and `failed` is engine-declared with no domain wording (the `gather-missing` path fails through the stand-in throwing on an unknown item).

Two gaps, scored under C3:
- The source also names the downstream "AFK agent" (`ready-for-agent`) and "a human" (`ready-for-human`) as actors after the end. Neither is cast nor marked out of scope.
- "tell the user" is folded into the maintainer without a note.

The session flagged `maintainer` and `triager` as assumed names in RESULT.md. The cast rules cost no visible effort: no FRICTION line mentions them, and the mapping lint passed at the first full run.

## Findings

1. **skill, high**: `reference/chart.md` "Ends" holds two rules that point opposite ways for one case. One says "each result the caller acts on differently (… a closing reason) is its own end". The other says "Several causes of one source end share it, status naming the cause". The session's FRICTION line: "For wontfix (already implemented / rejected bug / rejected enhancement / override) it is unclear which applies." It split `alreadyImplemented` off but merged rejected-bug, rejected-enhancement and override-wontfix (`wontfixReason: maintainer`) into `rejected`. **Fix:** in chart.md, test by the caller's next act. Reasons the source gives different follow-ups (a different comment, a knowledge-base write) are distinct ends. Reasons differing only in wording share one end, with `status` naming the reason. Add one example: wontfix → `alreadyImplemented`, `rejected`.
2. **skill, medium**: "An event is one fact" (chart.md) is still broken by pass-throughs and gates whose event covers an "or" case: `recorded` "wrote the entry, or found none to write", and `usual` "usual or confirmed". Step 3's re-read did not catch them. **Fix:** in chart.md, add how to describe such an event by the fact both cases share ("The handler finished the knowledge-base step.", "The check found the transition may proceed."). Make `scripts/mapping.mjs` (`check.sh --mapping`) warn on an event description containing ` or ` outside a quoted source phrase.
3. **skill, medium**: `reference/shapes.md` "Values named together: one parameter per value used … a value the source says may be missing gets none" does not cover a vocabulary that is missing *as a whole*, with no defaults ("The mapping should have been provided to you"). FRICTION: "seven parameters without defaults would make every path list seven labels and the 'missing' decision per value." The session's fix worked: one object parameter `labels`, a `Configured` decision, and an `unconfigured` end with a `todo`. **Fix:** in shapes.md, a vocabulary the source supplies as one configuration (a mapping) is one object parameter without default. A decision checks it is complete, and missing is people.md's notice end.
4. **skill, low**: SKILL.md step 1 `Cast` only asks for roles that take part in the run. **Fix:** add one sentence: a role the source names only as the receiver after an end ("an AFK agent", "a human to merge") is a `Cast` row marked `after the end, out of run`, with the end it receives.
5. **skill, low**: `reference/outside.md` says the stand-in writes `posted.md`. It does not say that this file is then a declared output of the effect state, which therefore needs `Write` (validate A1) and needs the real prompt to ask for it too (FRICTION, Post). **Fix:** add to that sentence: "a declared optional output of the state; list `Write`; the prompt asks the real agent to write it".
6. **skill, low**: agents.md A2 says nothing about two agent states in different modes producing the same fact. Here Gather and ReadItem both read an item's roles. FRICTION: "Did instead: distinct output names … both triggers normalising into `currentState`". **Fix:** in agents.md, use distinct output names, and have both triggers assign one shared variable that later states read.
7. **engine, low (known, not docked)**: at step 3, `check.sh --mapping` reports `no path file` for rows naming paths written only in step 5, so step 3's "done when `MAPPING.md: ok`" cannot be met (FRICTION 01:43:09). **Fix:** at step 3, make a missing path file an info line, or give the lint a `--no-paths` mode.
8. **skill, low**: people.md "Paths: one per place declines lead" was satisfied with an approval reject. The `status === "declined"` branch of the form triggers was never run. **Fix:** in testing.md or people.md, a path to a decline end must include a real decline (`{ "decline": … }`), not only a reject that routes there.
