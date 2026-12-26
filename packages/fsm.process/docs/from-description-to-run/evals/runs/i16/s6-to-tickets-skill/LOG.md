# LOG: eval i16 s6-to-tickets-skill

- 00:26:31 start. `pnpm install` at repo root. Result: done in 13.4s (two bin-link warnings for the vscode app, unrelated).
- 00:26:35 read SKILL.md and source.md (`cat`). Result: source is an agent skill (to-tickets): branches people, agents, children, outside, shapes apply.
- 00:27:30 read reference/chart.md, code.md, testing.md, people.md, agents.md, children.md, outside.md, shapes.md, waits.md (`cat reference/*.md`). Result: read.
- 00:28:40 read example/ (MAPPING.md, Talk, Notes, Programme, paths, setup.sh, check.sh head). Result: read.
- 00:29:24 made work folder, `.gitignore` with `.home/`. Result: ok.
- FRICTION: no example of a fake CLI (`fixtures/bin/gh`) or a fake tracker anywhere in the skill or `examples/`; outside.md describes it only in prose. Wrote my own fake `gh` (node script under `.server/`).
- 00:30:00 wrote MAPPING.md (stages, moved sentences, ends, cast, goals). Result: ok.
- 00:30:16 wrote processes/ToTickets/process.json and process.fsm.json (one process, 12 leaves). Result: ok.
- 00:30:57 validate #1 (`$FSM validate processes`, logs/01-validate.txt). Result: only P1 and A3, as step 2 expects.
- FRICTION: agents.md says a skill source's "tell the user" is "an output or a notice", while people.md's notice pattern ends a missing start value in a form whose decline ends `unconfigured`. Both fit "tell the user to run /setup-…"; chose the people.md pattern (a form with the notice as message, asking for the tracker).
- FRICTION: the source has one agent doing everything; the Cast rule "each event's one sender" made me split it into roles researcher / planner / publisher, all `(assumed)`.
- 00:31:06 added `readyLabel` output to Configure (the form asks for the label vocabulary too). Result: ok.
- 00:32:37 wrote triggers/to-tickets.ts (12 triggers; breakdown and record checks as helpers returning problem arrays). Result: ok.
- 00:32:50 wrote handlers/main/to-tickets.ts (Configure, Quiz forms; WriteTickets, RenderIssues code). Result: ok.
- 00:33:12 wrote prompts Gather, Explore, Draft, PostIssues. Result: ok.
- 00:33:50 wrote scripted/world.json (fake source and stand-in judgments) and scripted/to-tickets.ts (4 stand-ins). Result: ok.
- 00:34:05 Draft gets `ticketList` as an optional input (its previous breakdown) so a repeated "merge" can follow it again. Result: ok.
- 00:34:20 wrote fixtures/setup.sh, bin/gh, .server/gh.mjs; tried the fake in .home/try (view --comments, create, api id, blocked_by native and refused, -R refused). Result: all behave as intended.
- FRICTION: outside.md says to hide the fake's switches under `.server/`, but a stand-in's "record slip" (acme/flaky, acme/broken) is the agent's mistake, not the fake's; no reference shows how to key such a wrong-once record honestly. Keyed it on the tracker repository name in world.json `standIn.recordSlips`, listed untested by the real agent.
- 00:34:41 validate #2 (`$FSM validate processes`, logs/02-validate.txt). Result: `valid: ToTickets`, no warnings.
- 00:35:00 wrote 11 path files (local-spec, github-native, github-text, unconfigured, configure-retry, wide-refactor, draft-bound, quiz-cancelled, post-recheck, post-failed, gather-failed).
- 00:35:43 check.sh #1 (`check.sh <work>`, logs/03-check.txt). Result: 11/11 PASS, no AMBIGUOUS, no MAPPING.md lacks.
- FRICTION: validate accepted WriteTickets writing `.scratch/…` files that the chart declares nowhere (only the `ticketFiles` variable); code.md says to declare a variable listing the paths, so I did, but nothing tells whether the files should also be declared as an output pattern.
- 00:36:10 check.sh #2 dry run (`check.sh <work> scripted real-github`, logs/04-check-dryrun-real-github.txt). Result: FAIL only on the fake's log (create, label, sub_issue), which the stand-in does not touch: as agents.md expects.
- 00:36:20 check.sh #3 real agent (`check.sh <work> claude real-github`, background; logs/05-check-claude-real-github.txt, logs/check/real-github.txt). Result: PASS (published), all four agent states run by claude in about 2.5 minutes, no loop taken.
- 00:39:00 read the real run's context.md, exploration.md, posted.md, the fake tracker's log.jsonl. Result: meets the outcomes (native links, sub-issues of #12, label, parent untouched); 6 tickets with 3 prefactorings.
- FRICTION: testing.md says real paths check `fixtures/<path>`, but the fake's own log lives under `.server/` (outside.md says mechanics stay there); checked `fixtures/.server/log.jsonl` and it worked, though no example shows a hidden-folder path in a `files` check.
- FRICTION: SKILL.md step 3 asks for a "re-read changes nothing" check, and step 4's "each fact of an agent state's outcome is asked by its prompt, produced by its stand-in and checked by its trigger" — there is no tool for either; done by reading (Draft's "sized to fit a context window" is in the prompt only, so it is not in the outcome).
- 00:39:39 wrote RESULT.md. Result: ok.

## Totals

- validate attempts: 2 by hand (logs/01, logs/02), plus 3 inside check.sh.
- check.sh attempts: 3 (scripted all: 11/11 PASS on the first try; scripted dry run of real-github: FAIL only on the fake's log, as expected; claude real-github: PASS).
- wall time: 00:26:31 to 00:39:39 (13 min 08 s).
