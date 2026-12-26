# LOG: A2, s1-purchase-request

Paths are relative to the work folder; `<skill>` and `<repo>` as in the session prompt. The entries were written at the end of the session, from the command outputs. Times marked `~` were not read from the clock: they lie between the neighbouring readings.

| time | action | command | result |
| --- | --- | --- | --- |
| 17:24:52 | start; read SKILL.md and the source | `date`, Read | 5 source steps, two ends |
| ~17:25 | read chart, tables, testing, people, shapes and `example/` | Read, `tail` | no agent, child, outside system or wait, so agents.md, children.md, outside.md and waits.md were not needed |
| 17:25:40 | read parts of `docs/authoring.md`, `docs/data-scopes.md`, the engine sources and the lint's header | Grep, `sed -n` | roles are strings; one user holds every role locally |
| ~17:26 | steps 1 to 3: wrote MAPPING.md, the chart, `process.json`, `cases.json`, `.gitignore` | Write | 5 leaves, 4 forms |
| ~17:26 | validate 1 | `cli.mjs validate --strict processes` (`logs/01-validate.txt`) | `valid: PurchaseRequest`, no warnings |
| 17:26:37 | mapping lint 1 | `check.sh --mapping` (`logs/02-check-mapping.txt`) | `MAPPING.md: ok` |
| 17:27:17 | full check 1 finished | `check.sh <work>` (`logs/03-check.txt`) | all layers ok, 10 of 10 PASS |
| ~17:27 | read the transcripts of `smoke` and `gen-ordered-4` | `cat logs/check/smoke.txt` | the manager's question is missing on the reopened request form |
| ~17:27 | found the cause | `sed -n` on `src/core/instance.ts` | table leaves append only a re-ask's reason |
| ~17:28 | fixed the chart and MAPPING.md: `question` set by `sentBack`, shown in both forms | Edit | |
| ~17:28 | validate 2 | `cli.mjs validate --strict processes` (`logs/04-validate.txt`) | `valid: PurchaseRequest` |
| ~17:28 | mapping lint 2 | `check.sh --mapping` (`logs/05-check-mapping.txt`) | `MAPPING.md: ok` |
| ~17:28 | full check 2 | `check.sh <work>` (`logs/06-check.txt`) | all layers ok, 10 of 10 PASS |
| 17:28:34 | read the transcripts again | `grep` on `logs/check/*.txt` | the question shows on both forms; `status` is right at every end |
| 17:28:54 | wrote RESULT.md; no real run (no agent states) | Write | |

## Friction

- FRICTION: chart.md ("Loops", "Sent back") says the engine appends a send-back's reason to the message of a form reopened in the state it enters, and that it should not be shown a second time. For a table leaf that is wrong: `packages/fsm.process/src/core/instance.ts:2037` appends only a re-ask's reason. Followed as written, the requester never sees the manager's question. Instead: `sentBack` sets `question` and the form shows `${vars.question}`.
- FRICTION: `check.sh` passed 10 of 10 paths and every layer with that question missing. The generated paths check route and end, not what a form shows, and SKILL.md step 5 does not ask for the transcripts to be read. Instead: read `logs/check/smoke.txt` by hand.
- FRICTION: the smoke path does not go through `FinanceReview`, though testing.md describes it as the route "through the most states"; it favours the send-back loop at 999 euros. Instead: relied on `gen-ordered-1`, which orders through finance.
- FRICTION: `FinanceReview:reask` is reported as `unproved` and `not generated`, though the generator itself says no answer the form allows takes it. An unreachable engine transition reads as a gap. Instead: contested in RESULT.md.
- FRICTION: version labels disagree: the task says v20, SKILL.md's title v21, testing.md's title v20 with v21 content. Instead: followed the files as they are.
- FRICTION: the skill does not say how to write a form's `defaults` for a first visit, when the variables do not exist yet (a failing default fails the visit). Instead: `has(vars.item) ? dyn(vars.item) : dyn(null)`, after reading `evaluateEntry` in `src/definitions/event-tables.ts`.
- FRICTION: a re-ask shows the message of the first rule that tests the form, so a rule without a `message` listed first would show its raw CEL. That is in `docs/authoring.md`, not in the skill. Instead: listed `sentBack`, which has the message, before `approved`.
- FRICTION: step 6 asks for `logs/check/summary-claude-<path>.txt` without saying it does not exist when there are no agent states. Instead: noted in RESULT.md.
- FRICTION (own): the log was not kept entry by entry as asked; it was written at the end.

## Totals

- validate attempts: 2 (both valid)
- check.sh attempts: 2 full (both all PASS), plus 2 `--mapping`
- wall time: 17:24:52 to 17:29:11 (4 min 19 s)
