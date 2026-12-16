# LOG: eval i8, s6-to-tickets-skill

Start: 10:10:39

| time | action | command | result |
| --- | --- | --- | --- |
| 10:10:39 | Start; install deps; read SKILL.md | `pnpm install`; `cat SKILL.md` | install done (2 bin-link warnings for unbuilt apps, harmless) |
| 10:12:29 | Read the source and all four reference files + check.sh | `cat source.md reference/*.md scripts/check.sh` | read |
| 10:12:29 | Created work folder, `.gitignore` (`.home/`), `logs/` | `mkdir -p …; printf '.home/\n' > .gitignore` | ok |
| 10:12:29 | Read example process Summarize (agent + send-back) for code shape | `cat examples/processes/Summarize/...` | ok |
| 10:12:29 | Checked real CLI agent is usable | `claude -p "say ok"` | `ok` |
| 10:13:00 | Wrote MAPPING.md (stages, ends, loops, people, resources, goals) | Write | ok |
| 10:13:40 | Wrote process.json + process.fsm.json; validate #1 | `$FSM validate processes` → logs/01-validate.txt | only P1 (no triggers yet): step 2 done |
| 10:14:30 | Wrote fakes: `scripted/fake.json` (source), `fixtures/setup.sh`, `fixtures/tracker/{build.mjs,tracker.mjs,README.md}`; tried them in a scratch copy | `sh setup.sh; node tracker.mjs view 1; create…; list` | repo built, issue #1 shown with comments, create with parent/blocked-by/label works |
| 10:15:00 | Wrote triggers, handlers; added `failed` to Gather/Explore events (their triggers fail on an output outside the outcome) | Write; python edit of chart | ok |
| 10:16:00 | Wrote 4 prompts + scripted stand-ins; validate #2 | `$FSM validate processes` → logs/02-validate.txt | `valid: ToTickets`, no warnings: step 4 done |
| 10:16:28 | Wrote 13 path files (every end, every loop, same-answer loop, declines, draft check wrong once, draft bound, missing reference) | Write | ok |
| 10:17:00 | check.sh #1 (CHECK_LIMIT=90) | `check.sh <work>` → logs/03-check.txt | 13/13 PASS, no AMBIGUOUS: step 5 done |
| 10:17:13 | Wrote paths/real-tracker-issue.json (github fake, reference #1, one revise then approve) | Write | ok |
| 10:17:20 | check.sh #2 with the real agent | `check.sh <work> claude real-tracker-issue` → logs/04-check-claude.txt | PASS (published), ~2.5 min |
| 10:20:30 | Read the real agent's files and the fake tracker | `cat context.md exploration.md breakdown.md; tracker.mjs list; log.jsonl` | 7 sub-issues of #1, native links, label; #1 untouched; revise followed |
| 10:22:08 | Wrote RESULT.md | Write | ok |

## FRICTION

- FRICTION (chart.md wrong): chart.md says "A `default` in the schema is documentation only: a parameter not given is `undefined`". In every run, `readyLabel` (not given) still held `ready-for-agent` from the schema default (see `vars:` in logs/check/local-approve.txt). What I did: kept the code fallback `|| "ready-for-agent"`, which is harmless either way.
- FRICTION (testing.md unclear/impossible): "When the real agent changes a fake … the stand-in makes the same change through a file the run's fixtures copy holds". A stand-in's `call.files` is the agent's own folder, and nothing says how to reach the fixtures copy from it. What I did: took the other option it offers ("only the real run checks it") and said so in RESULT.md.
- FRICTION (skill silent): SKILL step 5 asks for "one [path] per agent check that the stand-in gets wrong once". code.md allows a check to "fail" instead of sending back, and a publish step must not be sent back (risk of duplicate posts). The skill does not say whether a check that goes to `failed` still needs a wrong-once path. What I did: gave wrong-once paths only to the send-back loop (Draft). I listed the Gather, Explore and PublishIssues fail checks as untested, because they share the root `failed` end with tested paths.
- FRICTION (skill silent): an agent skill whose input is "the conversation" has no conversation in a run, and the skill does not say what to do when no plan is given. What I did: a `plan` parameter, plus an `AskPlan` form (engine row) whose decline goes to a new `cancelled` end. The source names only a success end, so patterns.md's rule ("only a source that names no end at all gets one new `cancelled` end") does not quite fit. I used `cancelled` anyway.
- FRICTION (minor, unclear): patterns.md says a loop with no person "sends `failed` … after three". It is unclear whether that means three visits or three failed checks. What I did: 3 visits in total (the third invalid draft fails); `draft-limit` pins `Draft: 3`.
- FRICTION (minor, skill silent): the skill does not say how a real agent sets output *variables* (prompts just say "Set `x` to …", as in the examples). It worked: the claude adapter returned `tickets` as a JSON object. The trigger still parses a string, to be safe.
- FRICTION (minor): the `testing.md` hint to read `outcome.call.summary` from a job file found no `summary` key with the claude adapter (keys: call, adapter, prompt, events, outputs, usage). What I did: read `outcome.call.outputs` instead.

## Totals

- validate attempts: 2 direct (logs/01-validate.txt: only P1; logs/02-validate.txt: valid), plus 2 inside check.sh.
- check.sh attempts: 2 (1 scripted: 13/13 PASS on the first run; 1 real agent: PASS).
- Wall time: 10:10:39 → 10:22:30, about 12 minutes.
