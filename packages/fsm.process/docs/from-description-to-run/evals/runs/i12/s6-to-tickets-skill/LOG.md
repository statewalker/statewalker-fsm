# LOG: eval i12 s6-to-tickets-skill

Start: 13:08:58

| time | action | command | result |
| --- | --- | --- | --- |
| 13:08:58 | Installed deps, read SKILL.md | `pnpm install`; `cat SKILL.md` | Done in 3.6s (2 bin WARNs for unbuilt apps) |
| 13:09:10 | Read source.md, reference/chart.md, patterns.md, code.md, testing.md, check.sh, example/ | `cat` | read |
| 13:09:40 | Read examples/processes/Summarize (agent state, prompt, stand-in shape) | `cat` | read |
| 13:10:57 | Checked real agent CLI | `which claude` | claude 2.1.348 present |
| 13:10:57 | Created work folder, .gitignore (.home/) | `mkdir -p` | ok |
| 13:11:30 | Wrote MAPPING.md (stages, moved sentences, lists, done-when, otherwise, ends, loops, people, resources, Goals) | Write | ok |
| 13:12:50 | Wrote process.json + process.fsm.json (9 leaves, flat root); validate #1 | `$FSM validate processes` → logs/01-validate.txt | only P1 errors (no triggers yet): step 2 done |
| 13:13:30 | Wrote fake: scripted/fake.json (repos app/legacy/bare, tracker #7), fixtures/tracker.mjs, fixtures/setup.sh; tried in .home/fake-try | `sh setup.sh`; `node tracker.mjs view/create` | fake builds; view, create, --parent, --blocked-by, locked rate-limit all work |
| 13:13:30 | Note: corrected hand-estimated times of rows 3-5 against `date` | — | fixed |
| 13:15:43 | Wrote triggers, handlers, 4 prompts, stand-ins (scripted/to-tickets.ts importing fake.json); validate #2 | `$FSM validate processes` → logs/02-validate.txt | `valid: ToTickets`, no warnings |
| 13:15:47 | Wrote 14 scripted path files | Write | all valid JSON |
| 13:16:27 | check.sh #1 (CHECK_LIMIT=90) | `check.sh .` → logs/03-check.txt | 13 PASS, 1 FAIL: github-issue (Draft stand-in keyed on `request` only, not on context.md where the issue's text is) |
| 13:16:27 | Fixed Draft stand-in: reads context.md (a declared input) besides request | Edit | — |
| 13:17:08 | check.sh #2 (CHECK_LIMIT=90) | `check.sh .` → logs/04-check.txt | 14/14 PASS, no AMBIGUOUS |
| 13:17:16 | Wrote paths/real-github-revise.json (issue #7, explore, revise round adding a named ticket, publish to fake tracker) | Write | — |
| 13:20:10 | check.sh real agent (claude) on real-github-revise | `check.sh . claude real-github-revise` → logs/05-check-real.txt | PASS (published); Gather, Explore, Draft×2, PublishIssues all ran with claude; ~4 min |
| 13:21:57 | Read the real agent's files and the fake tracker (log.jsonl, issues.json) | `cat`, `node -e` | 4 creates, all parent 7, label ready-for-agent, native blockedBy; #7 unchanged (open, needs-triage); no close/edit/label/comment on #7; revise round added "Document the CSV export for finance" blocked by 1,2,3 |
| 13:22:18 | Wrote RESULT.md | Write | done |

## FRICTION

- FRICTION (testing.md, "Fakes"): it suggests "one small script on `PATH`" for a git host / tracker CLI, but nothing in the skill says how to put a script on the agent's PATH from the work folder (check.sh runs the CLI with the caller's PATH, and the agent gets an empty folder). Instead: the tracker's command line is a start parameter `trackerCli` (`$FIXTURES/tracker/tracker.mjs`) the prompts tell the agent to run with `node`.
- FRICTION (code.md, "Stand-in"): it stresses deciding from `call.inputs` (declared input variables) and shows `call.files.read` only for a previous output; it does not say that a declared input *file* (here `context.md`, where the gathered issue text lives) must be read the same way. My Draft stand-in keyed on `request` only and the github path failed once (check.sh #1). Instead: the stand-in reads `/context.md` through `call.files.read`.
- FRICTION (SKILL.md step 1 vs patterns.md "A notice…"): the source's "should have been provided to you. If not, tell the user to run /setup-…" sits at the top of the skill; patterns.md says to put the check "right before the first step that needs the value", i.e. after the user approved the breakdown. The skill is silent on whether a setup check the source puts first should stay first. Instead: followed patterns.md (`CheckTracker` after `Quiz`), noted in RESULT.md.
- FRICTION (source refers to undefined docs): "make each ticket its sub-issue (tracker doc's operation)" points to a tracker doc the source does not give; SKILL.md says a linked document a step works from is a start parameter with a short fake, but here only an operation is meant. Instead: the fake tracker has a `--parent` option and the prompt names it; RESULT.md lists it.
- FRICTION (testing.md): "`import tracker from "./tracker.json"`" in a stand-in is recommended, but no example process does it, so I could not see whether the bundler supports it before trying. It worked (validate + build ok).
- FRICTION (SKILL.md step 6): it names `logs/check/summary-claude.txt`, but check.sh with a path name writes `summary-claude-<path>.txt` (here `summary-claude-real-github-revise.txt`). Instead: quoted that file in RESULT.md.
- FRICTION (validator silent): `WriteLocal`'s handler reads `ticketList`, which its state does not declare as an input; validate did not warn (it warns P9 only for stand-ins). Left as is (the chart lists `featureSlug` and `readyLabel`).
- FRICTION (patterns.md, loops): every check loop with no person needs a wrong-once and a bound path, and testing.md also asks for a wrong-once path per check; with a multi-rule check (Draft: numbering, blockers, prefactor-first, expand–contract, titles in breakdown, slug) it is unclear whether each *rule* is "a check". Instead: one Draft check (two wrong-once paths on two rules, one bound path), the other rules listed untested in RESULT.md.

## Totals

- validate attempts: 5 (2 direct: logs/01-validate.txt [P1 only], logs/02-validate.txt [valid]; 3 inside check.sh)
- check.sh attempts: 3 (logs/03-check.txt 13/14, logs/04-check.txt 14/14, logs/05-check-real.txt real agent PASS)
- wall time: 13:08:58 → 13:22:18 (13 min 20 s)
