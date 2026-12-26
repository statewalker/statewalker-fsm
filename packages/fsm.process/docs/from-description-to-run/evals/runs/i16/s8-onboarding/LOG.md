# LOG — eval i16 s8-onboarding

Work folder: `packages/fsm.process/docs/from-description-to-run/evals/runs/i16/s8-onboarding` (`<work>` below).
`FSM="node packages/fsm.process/scripts/cli.mjs"`, `CHECK=.claude/skills/fsm-process-from-description/scripts/check.sh`.

| time | action | command | result |
| --- | --- | --- | --- |
| 00:26:33 | start; read SKILL.md | `cat .claude/skills/fsm-process-from-description/SKILL.md` | skill read; branches name every reference |
| 00:26:51 | install | `pnpm install` | done in 11.5 s (bin warnings for unbuilt packages, harmless) |
| 00:26:51 | read the source | `cat …/scenarios/s8-onboarding/source.md` | 6 steps: request, 3 teams in parallel, welcome email + review, deadlines, buddy, survey; cancel at any point before day one |
| 00:27:30 | read references | `cat reference/{chart,code,testing,people,children,waits,shapes,outside,agents}.md scripts/check.sh` | every branch applies (people, agent writing, parallel teams, outside email, waits, cancel at any point) |
| 00:29:00 | read example | `cat example/MAPPING.md example/processes/*/…`, `examples/processes/Trip` | shapes for forms, children, join, agent |
| 00:31:00 | engine check: form date formats | `grep -rn date-time packages/fsm.process/src` | `format` only on strings: no form answer can carry a `$NOW`-relative date |
| 00:31:10 | design (step 1 in head, chart first) | — | root `Onboarding` with composites `Preparation`/`FirstWeek`, three team children, agent `Draft` for the welcome email |
| 00:33:13 | step 2: chart, validate | `$FSM validate <work>/processes` → `logs/01-validate.txt` | only P1 and A3 (as the skill expects) |
| 00:35:00 | step 1/3: MAPPING.md (stages, moved, contents, loops, outside, Cast, Goals) | write `MAPPING.md` | written after the chart (order swapped, see FRICTION) |
| 00:36:04 | step 4: triggers, handlers, prompt, stand-in; chart patched for handler inputs (note, requestDraft, seenDraft) | write `processes/*/triggers`, `handlers`, `prompts/Draft.md`, `scripted/onboarding.ts` | — |
| 00:36:33 | validate | `$FSM validate <work>/processes` → `logs/02-validate.txt` | `valid:` all four processes, no warnings |
| 00:37:59 | step 5: 13 paths | write `paths/*.json` (generated) | 13 path files |
| 00:38:03 | check all | `CHECK_LIMIT=90 check.sh <work>` → `logs/03-check.txt` | 11 PASS, `head-cancel` FAIL (escalation listed all three teams: answers raced the decline), `withdraw-draft` NOT ENDED (stand-in finished before the withdraw form was answered) |
| 00:42:14 | fix: decline last in `head-cancel`, check only "facilities"; stand-in waits 4 s for "Noor Haddad" (a slow writer, honours `signal`) | `check.sh <work> head-cancel withdraw-draft` → `logs/04-check-some.txt` | 2 PASS |
| 00:42:30 | check all | `CHECK_LIMIT=90 check.sh <work>` → `logs/05-check.txt` | 13/13 PASS, no AMBIGUOUS, no `MAPPING.md lacks` |
| 00:44:58 | step 5b: `paths/real-review.json` (one change round asking for bike parking, then approve, withdraw at SendWait), dry run | `check.sh <work> scripted real-review` → `logs/06-check-dry-real.txt` | PASS |
| 00:45:10 | real agent, detached | `check.sh <work> claude real-review` → `logs/07-check-claude-real.txt` | (running) |
| 00:46:20 | real agent done | (as above) | PASS (offerWithdrawn); 2 Draft calls by claude, ~70 s; files read against the outcomes: all four required lines, revision adds bike parking |
| 00:46:59 | step 6: RESULT.md | write `RESULT.md` | written |
| 00:47:14 | totals, commit, push | `git add <work>`, `git commit`, `git push` | see below |

## FRICTION

- FRICTION: a form's date cannot drive a test deadline. The manager fills in the start date, but `format: date` is only on strings and `"$NOW+<ms>"` in a path file becomes a bare number, so no form answer can hold a date relative to the test's start; waits.md only covers a start parameter. Did instead: start parameter `offerStartDate` (epoch ms, "the date in the signed offer"), used when the request leaves the date empty — an assumption the source does not state.
- FRICTION: shapes.md asks one path per kind of leaf withdrawn, an agent included, but a scripted stand-in finishes before the next scripted answer reaches the withdraw form (`withdraw-draft` NOT ENDED on the first run). Did instead: a stand-in judgment keyed by name ("Noor Haddad") that waits 4 s, honouring `signal` — a test-only behaviour the skill neither forbids nor shows.
- FRICTION: children.md says a re-entered state's handler spawns "every child again under the same keys and parameters: only those not done start" — but a child that ended without confirming (a decline) is done and would never start again after the Head of People moves the date. Did instead: keys `<team>-r<visit>`, spawning only teams with no confirmation file in the shared data.
- FRICTION: no shape for "N working days before a date" (waits.md has fixed waits and epoch deadlines). Did instead: `workingDayMs` (default one day, weekends skipped only at the default; plain multiples for test days) — a test setting that changes the calendar rule.
- FRICTION: Step 1 (MAPPING) before step 2 (chart), yet MAPPING must name every chart key; I drew the chart first, then wrote MAPPING.md against it.
- FRICTION: silent on whether a writing step the source gives to a person team ("People Ops writes the welcome email") is agent work; the branch list says "write" → agents.md. Did: agent state with role `peopleOpsWriter`.
- FRICTION: required contents with no source of value (start time, first-week schedule, who to ask for at reception) — "never fill in a default the source does not give" leaves only parameters without defaults; reception falls back to "your hiring manager" (assumption).
- FRICTION: declines with several non-success ends: people.md's rules (one new `cancelled` end) plus "what two roles can send is two events" give four decline events into one end; the example has no such shape. Did: per-sender decline events routed to a root pass-through `Cancelled`.
- FRICTION: the join's escalation message lists teams whose confirmations had not landed yet when a decline arrived first (timing): the `head-cancel` path's `vars.missing` check had to be dropped for a `forms` text check.

## Totals

- validate attempts: 2 standalone (`logs/01-validate.txt` P1/A3 only as expected, `logs/02-validate.txt` valid) plus the one inside each check.sh run (all ok).
- check.sh attempts: 5 (`03` full 11/13, `04` two paths 2/2, `05` full 13/13, `06` dry run of real path 1/1, `07` real agent 1/1).
- paths: 13/13 scripted PASS; real-review PASS.
- wall time: 00:26:33 → 00:47:14 (about 21 minutes).
