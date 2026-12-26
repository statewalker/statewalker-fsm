# LOG: A3b, s5-report-generation

Times are `date` readings. I worked in batches of tool calls and took one reading per batch, so a time marked `≤` is the reading at the end of the batch that held the action, not the action's own time. The entries up to 19:47:59 were written together at that point, from those readings.

| time | what | command | result |
| --- | --- | --- | --- |
| 19:39:43 | start; read SKILL.md, the source | Read | five stages, two ends |
| ≤19:41:37 | read the references (chart, tables, testing, people, agents, children, shapes), `example/`, Newsletter and NewsSection, `docs/data-scopes.md`, `docs/authoring.md` 100–429, `check.sh`, `mapping.mjs`, `ask-owner.sh` | Read, cat | outside.md and waits.md not read: the source has no outside system and no wait |
| 19:41:37 | asked the owner two questions | `ask-owner.sh <work> logs/owner-1.md` | section-lost: a (`incomplete`); brief-cancelled: a (`abandoned`) |
| ≤19:43:44 | wrote both charts and manifests | Write | |
| ≤19:43:44 | validate 1 | `cli.mjs validate --strict` → logs/01-validate.txt | A3 and E1 for the missing prompts (expected), and 5 E1: no overload `split(string, string)` |
| ≤19:45:00 | fixed `split`; wrote prompts, stand-ins, cases, MAPPING.md | Edit, Write, cp | |
| ≤19:45:00 | validate 2 | → logs/02-validate.txt | `valid: ReportSection, TechnicalReport` |
| ≤19:45:00 | check 1 | `check.sh --static` → logs/03-check-static.txt | 2 rule findings on `Sections`; proof 3/6 for the root |
| ≤19:46:07 | added cases for `Outline` and `Sections`; check 2 | `check.sh` → logs/04-check.txt | smoke PASS (approved), 10 generated paths PASS, `gen-incomplete-1` NOT ENDED; several `cases.json` cases refused |
| ≤19:47:40 | wrote paths/real-main.json; check 3, its dry run | `check.sh <work> scripted real-main` → logs/05-check-dry-real.txt | PASS (approved); proof now 6/6 |
| ≤19:47:40 | moved the agents' case outputs into `vars`; check 4 | `check.sh` → logs/06-check.txt | smoke PASS, same 10 PASS, `gen-incomplete-1` NOT ENDED |
| ≤19:47:40 | check 5 | `check.sh --mapping` → logs/07-check-mapping.txt | `MAPPING.md: ok` |
| ≤19:47:59 | took `gen-incomplete-1` over; check 6 | `check.sh <work> scripted gen-incomplete-1 real-main` → logs/08-check-two-paths.txt | both PASS (approved) |
| 19:47:59 | check 7, real agent, in the background | `check.sh <work> claude real-main` → logs/09-check-claude-real-main.txt | FAIL: ended `incomplete`; the writer of section 3 never wrote section.md (seen 19:48:45) |
| ≤19:50:00 | made the agents' files optional outputs checked by the rule, so a missing file is sent back; two prompts, one rule case; check 8 | `check.sh` → logs/10-check.txt | smoke PASS (approved), 10 generated PASS, `gen-incomplete-1` NOT ENDED again; 4 new FLOW UNSET lines, contested |
| ≤19:50:14 | took `gen-incomplete-1` over again; check 9 | `check.sh <work> scripted gen-incomplete-1 real-main` → logs/11-check-two-paths.txt | both PASS (approved) |
| 19:50:14 | check 10, real agent, in the background | `check.sh <work> claude real-main` → logs/12-check-claude-real-main.txt | PASS (approved), finished by 19:51:41 |
| ≤19:51:56 | read the report; MAPPING row and README; validate 3; check 11 | logs/13-validate.txt, logs/14-check-mapping.txt | `valid:`, `MAPPING.md: ok` |
| after 19:51:56 | wrote RESULT.md and finished this log | Write | |

## Friction

- FRICTION: the task names skill v20; SKILL.md and testing.md say v22, and the scripts mix v20, v21 and v22. I followed the folder as it is.
- FRICTION: people.md ("A list") gives `split(forms.f.value.items, "\n")` as the way to split a list. The engine has no such function: E1 `no matching overload for 'split(string, string)'`, five errors. `split` is a method (`x.split(",")`); `lines(x)` splits lines. tables.md lists `split` among CEL's own functions without saying it is a method. I used `lines(...)` and `.split(",")`.
- FRICTION: a full `check.sh` rewrites the session's `processes/*/scripted/standins.json`: it puts rows gated by path name (`"path": { "matches": "^(gen-…)$" }`) ahead of mine and reformats the file. testing.md speaks only of paths being generated. The delivered library therefore carries test rows. I left them, since each full check adds them again.
- FRICTION: the generator gates those rows by path name and visit only, so a path that needs two children of one state to behave differently cannot be played: `gen-incomplete-1` wants the section good the first time and bad when redone, and both children play the good row. testing.md says to take such a path over or delete it, but the generator writes the same name again on each full run (its files carry no `"generated"` mark either). I overwrote it with a passing version after the last full check and say so in RESULT.md.
- FRICTION: testing.md says a case expecting no event takes `"expect": "wait"`. The checker compares with `WAIT`: `expected wait, got WAIT`. I wrote `WAIT`.
- FRICTION: testing.md says an agent's outputs in a case go in `"outputs"` (or `"vars"`). The skill's own layer reads `outputs`; the shared checker run beside it does not, and reports `CASE FAILS … event=absent`. Only `vars` satisfies both.
- FRICTION: layer 2 fills `vars.outline` with `["x"]` although the chart's `cells` give it a schema (a list of objects), then reports GAP and SET FAILS on `Sections`. A2 forbids declaring the variable on the agent leaf whose rule sets it, and nothing says where else the generator would look for its type. Contested in RESULT.md.
- FRICTION: chart.md asks for `roles` on states without showing its form (the example has none). I took a list of role names from `src/definitions/scopes.ts`.
- FRICTION: agents.md has the writer's rule clear the reviewer's output (`"set": { "notes": "null" }`); the shared checker then warns UNCHANGED OUTPUT on that very variable. Contested in RESULT.md.
- FRICTION: the 3/6 proof said a rule case "may give it"; a case for the breaking step (`Outline:outlined`) did not, because the walk keeps the brief's own questions. The proof went to 6/6 on the next run, after I had added `paths/real-main.json`; I infer that the walker takes its answers as samples (the case count tripled). The skill does not say so.
- FRICTION: the skill leads to an agent's file being a required output, and the engine then fails the state when the file is missing, before `rounds` can send the agent back. One real writer that returned `drafted` without writing cost the whole report. tables.md presents `rounds` as the send-back for bad output and does not say that a missing required file bypasses it (agents.md only says "It fails when it leaves a required output unwritten"). I made the files `"required": false` with the rule checking them.
- FRICTION: that fix then raises four `FLOW UNSET` findings, whose own advice ("`required: false` with a rule guarding it") is what the chart does: the checker does not see that the writer's success rule guards the file. Contested in RESULT.md.

## Totals

- validate attempts: 3 on their own (the first failed as expected plus 5 real errors, the others valid); 9 more inside `check.sh`, all ok
- check.sh attempts: 11 (1 static, 3 full, 3 scripted on named paths, 2 real agent, 2 mapping only)
- real-agent runs: 2 (`incomplete`, then `approved`)
- wall time: 19:39:43 to 19:52:28, 12 min 45 s
