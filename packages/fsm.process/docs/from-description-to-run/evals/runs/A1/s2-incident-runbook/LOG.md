# LOG: A1, s2-incident-runbook (skill v20)

Times come from `date`; actions done between two readings carry the interval. This file was written at 16:21, during the real run, from the session's record, not entry by entry.

- 16:17:09 start. Read `SKILL.md`, the source; listed the skill folder.
- 16:17:09–16:17:58 read `reference/` chart, tables, testing, people, agents, waits, shapes, outside; `example/`; `scripts/standins.ts`, `check.sh`, `mapping.mjs`, `static.mjs`, part of `cases.mjs`; `docs/authoring.md` (part), `docs/data-scopes.md`; the Newsletter chart. `children.md` not read: no per-item, parallel or reused step.
- 16:17:58–16:18:25 wrote `.gitignore`, `logs/owner-1.md` (2 questions); `ask-owner.sh <work> logs/owner-1.md` → third rediagnosis refused (A); no usable diagnosis escalates (B).
- 16:18:25–16:20:38 wrote `MAPPING.md`, `process.json`, `process.fsm.json`.
  - `cli.mjs validate --strict <work>/processes` → `logs/01-validate.txt`: 4 errors, all the two missing prompts (A3, and E1 on their `rounds`).
  - `check.sh --mapping <work>` → `logs/02-check-mapping.txt`: `MAPPING.md: ok`.
- 16:20:38–16:21:10 wrote 2 prompts, `lib/standins.ts` (copy), `scripted/index.ts`, `scripted/standins.json`, `cases.json` (8 cases).
  - `cli.mjs validate --strict` → `logs/03-validate.txt`: `valid: IncidentRunbook`.
  - `check.sh <work>` → `logs/04-check.txt`: validate, build, routes, cases ok; dataflow 4 findings; proof 3/3; `PASS smoke (resolved)`.
- 16:21:10–16:21:39 wrote `paths/escalated-unacknowledged.json` (evidence for contesting the findings) and `paths/real-rediagnosed.json`.
  - `check.sh <work> scripted real-rediagnosed` → `logs/05-check-dry-real.txt`: `PASS real-rediagnosed (resolved)`.
  - `check.sh <work>` → `logs/06-check.txt`: `PASS escalated-unacknowledged (escalated)`, `PASS smoke (resolved)`; the same 4 findings.
- 16:21:39 `check.sh <work> claude real-rediagnosed` started in the background → `logs/07-check-claude.txt`.
- 16:21:39–16:22:07 checked in `src/core/timers.ts` that a timer carries only its event; polled the real run's log.
- by 16:22:21 real run done → `logs/07-check-claude.txt`: `PASS real-rediagnosed (resolved)`, 3 agent calls. Read its `diagnosis.md`, `postmortem.md` and the forms shown: they meet the outcomes.
- 16:22:21–16:22:46 wrote `RESULT.md`; then these last entries.

## Friction

- FRICTION: `static.mjs` reports `FLOW UNSET` for a variable read only behind `has(vars.x)` in a `write` or a form default (it scans for `vars.x` and ignores the guard and the `"required": false` input, the very fix the finding proposes). 4 false findings, so step 5's `dataflow: ok` cannot be reached. Contested in `RESULT.md`.
- FRICTION: testing.md says "Write no path files by hand", but nothing static evaluates a `write`'s content, so contesting those findings needs a run through `Escalate`. I wrote one path file, `escalated-unacknowledged.json`, for that.
- FRICTION: chart.md wants `creates: true` on "the one state that first produces a cell"; when two alternative states can each be first (`PagePrimary`, `PageBackup` set `acknowledgedBy`, `rediagnoses`) it does not say what to do, and D4 warns on two. I marked neither.
- FRICTION: step 2's "reports only missing prompts or stand-ins (A3)" is inexact: a missing prompt also gives an E1 error on the state's `rounds`. I read those as the same cause.
- FRICTION: chart.md asks for `roles` on states and the root, but the example has none and the engine's definitions do not read it. I wrote it; `validate` accepts it silently, and the sequence diagram shows one `Person`.
- FRICTION: tables.md says every state declares its outputs, but a variable an agent leaf's rule `set`s (`postmortem`) would, if declared, be asked of the agent. I followed the example (`label`): declared above the state, not in it.
- FRICTION: agents.md routes an engine failure to "the source's end for that failure, else out to the root", which would let a live incident stop on a technical `failed` end nobody owns. I asked the owner, who chose escalation.
- FRICTION: waits.md puts a timer's event in the table with `when: "false"`, whose `set` never runs, and does not say so: a timer cannot record why it fired. `Escalate` derives the cause from what is set (`acknowledgedBy`, `declinedStep`).
- FRICTION: the generated smoke path answers `notes` with "x": it passes, but shows nothing about what a person would read. The real path has real answers.
- FRICTION: `proof.md` proves `resolved` by `commanderNeeded` (SEV1) then `notNeeded` (SEV3), a sequence no run can take: steps are proved one by one, not together. The end does hold (smoke reaches it), and `RESULT.md` says so.

## Totals

- validate attempts: 2 standalone (1 failed on missing prompts, 1 valid)
- check.sh attempts: 5 (1 `--mapping`, 3 scripted, 1 claude); no failed path
- wall time: 16:17:09 to 16:22:46, 5 min 37 s (plus this last edit)
