# LOG: eval i9 s6-to-tickets-skill

Start: 10:52:15 · End: 11:10:00

| time | action | command | result |
| --- | --- | --- | --- |
| 10:52:15 | install deps | `pnpm install` | done in 5.5s; 4 WARN about missing bins of unbuilt apps (harmless) |
| 10:52:15 | read skill | `cat SKILL.md` | 6 steps, 4 reference files |
| 10:52:15 | read source | `cat evals/scenarios/s6-to-tickets-skill/source.md` | to-tickets skill: gather, explore, draft slices, quiz user, publish (local files / tracker) |
| 10:52:40 | read references | `cat reference/{chart,patterns,code,testing}.md` | read whole |
| 10:53:00 | read check.sh + Summarize example | `cat scripts/check.sh; examples/processes/Summarize/*` | ok |
| 10:53:00 | created work folder + .gitignore | `mkdir -p $W/logs; echo .home/ > $W/.gitignore` | ok |
| 10:53:39 | read skill example Talk (paths, triggers) | `cat example/paths/*.json example/processes/Talk/triggers/talk.ts` | ok |
| 10:54:30 | wrote MAPPING.md (step 1): 1 process, 10 leaves, 4 ends, 4 loops | Write | ok |
| 10:55:26 | wrote process.json + process.fsm.json (step 2); validate #1 | `$FSM validate processes` → logs/01-validate.txt | 10 × P1 only (no triggers yet): step 2 done |
| 10:56:30 | wrote triggers + handlers (step 4) | Write | — |
| 10:57:00 | added `failed` to Gather/Explore events (their triggers return it, P2); wrote 4 prompts | python/heredoc | — |
| 10:57:55 | wrote scripted/fake.json + scripted/to-tickets.ts; validate #2 | `$FSM validate processes` → logs/02-validate.txt | `valid: ToTickets`, no warnings |
| 10:58:20 | wrote fixtures/setup.sh + fixtures/tracker/tracker; tried them on a scratch copy | `sh setup.sh; tracker view 7; create; block` | fake works, log.jsonl records ops |
| 10:58:50 | wrote 15 scripted paths | python | — |
| 10:58:54 | check.sh #1 (CHECK_LIMIT=90), all scripted paths | `check.sh <work>` → logs/03-check.txt | 15/15 PASS, no AMBIGUOUS |
| 10:59:44 | sanity: temporary path zz-negative with two wrong checks (removed after) | `check.sh <work> zz-negative` → logs/04-check-negative.txt | FAIL as intended (files + vars mismatch): the checks bite |
| 11:00:00 | wrote paths/real-github-issue.json (step 5b) | Write | — |
| 11:00:01 | check.sh real #1 (claude) on real-github-issue, CHECK_LIMIT=2700 | `check.sh <work> claude real-github-issue` → logs/05-check-real.txt | PASS (published) in ~3.5 min; route Draft -retry-> Draft: the check "breakdown.md shows every title" failed because the agent wrote `customerId` in backticks in breakdown.md but not in `tickets` |
| 11:03:50 | read the real agent's files (context.md, exploration.md, breakdown.md, published.md, tracker log, issue bodies) | cat / node | outcomes met: 8 tickets, 4 prefactors first, native block links, sub-issues of #7, label on all, #7 untouched (no edit/close/comment); bodies have ## Parent, ## What to build, ## Acceptance criteria, no Blocked by |
| 11:04:10 | fixed Draft trigger: compare titles without Markdown marks / curly quotes (a too-literal check of mine, not the source's) | python edit of triggers/to-tickets.ts | — |
| 11:04:15 | validate #3 after the trigger fix | `$FSM validate processes` → logs/06-validate.txt | `valid: ToTickets` |
| 11:04:16 | check.sh #2 (scripted, all paths) | `check.sh <work>` → logs/07-check.txt | 15/15 PASS, no AMBIGUOUS |
| 11:04:57 | check.sh real #2 (claude) on real-github-issue after the fix | `check.sh <work> claude real-github-issue` → logs/08-check-real.txt | PASS (published) in ~4 min; Draft -retry-> once more, this time a genuine rule ("prefactoring is done first": prefactors after an expand–contract rename) |
| 11:09:23 | read run 2's files (breakdown, tracker log, published.md) | grep / cat | 12 tickets, 4 prefactors first, expand–migrate–contract, 4 slices; 12 create + block + sub #7 + label; #7 untouched |
| 11:09:40 | wrote RESULT.md (step 6) | Write | — |

## FRICTION

- FRICTION: SKILL.md step 1 says nothing about a step made optional by the agent's own memory ("If you have not already explored the codebase"). Did: a start parameter `codebaseNotes` (what the caller already knows) and a data decision `ExploreNeeded` (given → skip).
- FRICTION: patterns.md "A notice that does not stop the work" covers one missing value; the source names two ("the issue tracker and triage label vocabulary should have been provided"), and the second has the source's own default elsewhere ("`ready-for-agent` unless instructed otherwise"). Silent on which of the two to ask for. Did: ask only for the tracker; `readyLabel` is a parameter with the source's default.
- FRICTION: code.md's advice on normalising agent values ("a trigger normalises what it compares") speaks only of ids. A check comparing two of the agent's own outputs (a title in `tickets` vs in `breakdown.md`) broke on Markdown formatting (backticks) in the first real run, sending a correct draft back. Did: compare titles without Markdown marks / curly quotes / spacing; reran scripted + real.
- FRICTION: chart.md says to give an unrouted-by-source `timedOut` "its own transition to where `failed` goes"; where `failed` goes is the root end, so the run ends on a `timedOut` event the source never names, and testing.md says it needs no path. Did: routed `timedOut` to the root end of each agent state, listed untested in RESULT.md.
- FRICTION: SKILL.md says files an agent skill writes into the user's project are "output files under the same relative paths", but `.scratch/<feature-slug>/issues/<NN>-<slug>.md` is computed, so the chart cannot list them (code.md: a variable listing the paths). Silent on whether a hidden folder (`.scratch/`) is fine as an instance path. Did: `WriteFiles` (code) writes them and declares `written`; it worked.
- FRICTION: the source's `<slug>` in `<NN>-<slug>.md` is not defined (the feature's slug again, or the ticket's?). Did: the ticket title in kebab-case.
- FRICTION: SKILL.md step 5 asks for one path "per agent check that the stand-in gets wrong once", but Gather's and Explore's checks have no honest input to break them and they fail at once. Did: listed them untested in RESULT.md, as testing.md allows.
- FRICTION (mine, not the skill's): a `cd $_/../../..` after a brace-expanded `mkdir` put `process.json` in the work folder root; moved it. And several LOG times were first written ahead of the clock and corrected afterwards to the real `date` output.

## Totals

- validate attempts: 3 standalone (`logs/01`, `02`, `06`: P1-only, valid, valid) + 1 inside each check.sh run.
- check.sh attempts: 5 (`logs/03` scripted 15/15, `04` negative sanity FAIL as intended, `05` real PASS, `07` scripted 15/15, `08` real PASS).
- paths: 15/15 scripted PASS, 1/1 real PASS.
- wall time: 10:52:15 → 11:10:00, about 18 minutes.
| 11:10:00 | committed the work folder and pushed | `git add <work>; git commit; git push` | see git |
