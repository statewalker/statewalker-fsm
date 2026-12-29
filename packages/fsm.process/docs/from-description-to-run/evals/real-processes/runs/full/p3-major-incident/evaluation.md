# Evaluation: p3-major-incident (Formalize3)

Total **17 / 24**. C9: not applicable, the library has no agent states.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes` and `--strict` both print `valid: MajorIncident, StandDown, Task`, with no warning. `check.sh` prints `validate: ok; build: ok`, `routes: ok`, `cases: ok`. |
| C2 | 1 | All 58 generated paths pass on both copies once the deadline paths have shortened timers (41 + 17). Of the 10 minimum paths, 4 are fully played (1, 2, 8, 9), and 3 and 6 in part. 4, 5, 7 and 10 are not: no path answers `unsure` or `recovering`, posts after an escalation, gives a cause other than `unknown`, or refuses a suggestion. End e2 (still recovering) is never reached. |
| C3 | 1 | Roles, paging, the repair catalogue, the public decision, closing, follow-ups and both ends are there, quoted in MAPPING.md. Lost: the standing duties beside the work (p3, p4, p6, p10) and with them the source's one explicit deadline, the 30-minute summary, which is only a line in InformInternal's message (declared as a departure); and the service owners as participants (not declared). |
| C4 | 2 | People are `asks`; experts and sub-teams are children run at once, whose results come back through `reports/` and `stops/`; deadlines are timers. The 8 composites each have one purpose, a description, an outcome and declared `outputs`. Minus: simultaneous duties are a sequence, no timer for the 30 minutes, and seven IC forms with no deadline. No agent states, so no tier, effort or prompt context to judge. |
| C5 | 2 | Imperative descriptions, checkable outcomes, and a goal table with proofs. Minus: three events join two facts (`Join.icPresent`, `Join.icMissing`, `OpenRoom.roomReady`); Clear's outcome, 'openWork is empty, or the IC waits for it', hardly can be false; decision rows repeat their outcome as goal. |
| C6 | 3 | CEL tables only, no handwritten code. Spawn keys are fixed by slug and visit, files are named by round and task, joins cover childFailed. Loops made only of deadlines stop at PageIc, a person's form with no deadline. |
| C7 | 3 | 58 traces compared between the two copies (states, visits, children, files, variables, forms; ids and times masked): 0 differ. |
| C8 | 2 | 4 Compile and 3 Check runs, 938 s machine time without the expert's wait, $5.75, 11 agent calls, 2 question rounds, 2 fixes, no dead end. The 4th Compile is what keeps this from a 3. |

## What was rerun

- Plain `check.sh` with the library's real timers. Copy `a`: 46 PASS, 12 NOT ENDED. Copy `b`: 46 PASS, 12 NOT ENDED, the same paths.
- The same check on the compiler's shortened copies (`short.ts`, `waits` and `deadlines`): 41 + 17 PASS on `a`, and again on `b`. This is how the session tested them, and RESULT.md says so.
- Nine paths written by the evaluator, all ending `incidentOver`, their routes read in the traces: minimum paths 3, 4, 5, 6, 7 and 10; calling off work that cannot stop; reassigning a task (one StandDown, then the new Task); a problem that returns after the closing message. They are not in the work folder and do not count for C2. Path 6 ran three summary rounds, not an hour of clock time.

## Path checks

Every path pins route, visits, forms, files and variables; `check.sh` prints no `AMBIGUOUS` line. Weak spots: nearly every `forms` check includes the incident's name, which any path passes; several `-sets` pairs differ only by an optional comment or proxy; six `-both-late` paths pair deadlines while the storylines above have none.

## Expectations not met

- p3, p4, p6, p10, d1: turns after a round, not duties beside it. p5: the bot is only an instruction to the scribe.
- i11, i12: service owners only in a message.
- e2 is modelled (`recovering`) but no path takes it.
- Handled well: g1, g3, g4, g8, x1, x2, x5 to x12, x14, and o1 to o7 from the expert's answers.

## What the model could not express

- Declared: duties running beside the IC's steps; a form for one named person (it goes to the role).
- Declared, but not a limit of the library: several kinds of children at once. The skill's `reference/children.md` describes them.
- Not declared: service owners; a time limit on the IC's other steps.
- A real limit of the library: 'a child gives its parent only how it ended' (`reference/children.md`), so a deputy running as a child cannot interrupt the IC's open form directly.

## Top three changes

1. In packages/fsm.process/docs/from-description-to-run/formalize3/model.schema.json ($defs/spawn), compiler/children.ts and compiler/chart.ts, let one step start several kinds of children, with a timed repeating duty that ends when the parent's work ends. In writer/GUIDE.md (**spawn**), tell the writer to use it for standing duties ('monitor', 'every 30 minutes').
2. In packages/fsm.process/docs/from-description-to-run/formalize3/compiler/routes.ts, give each fixed-list form choice a path that plays every value (pairs can share a path). Add a `storylines` list (answers and end) to model.schema.json and ask for it in writer/GUIDE.md; the compiler writes one path per storyline.
3. In packages/fsm.process/docs/from-description-to-run/formalize3/compiler/completeness.ts, add a finding: a role that has a deadline and a silence route on one form needs one on each of its other forms, or a stated reason. In writer/GUIDE.md (**form**), say the same.

## Findings

- **high** (skill): The deputy's watch, the executive summary and the scribe's notes run as a sequential phase (Support: Watch, InformInternal, TakeNotes) after a round of work, a page, a hold or a public review the IC asked for. The source has them beside the response, with a summary roughly every 30 minutes. MAPPING.md's departure says this is 'not expressible' because 'one spawn starts one kind of child for a list'. The skill's reference/children.md allows two kinds at once (example Trip) and children that wait on shared facts, so the limit is the model's schema, not the library's.
  - Fix: In packages/fsm.process/docs/from-description-to-run/formalize3/model.schema.json ($defs/spawn), compiler/children.ts and compiler/chart.ts, let one step start several kinds of children, with a timed repeating duty that ends when the parent's work ends. In writer/GUIDE.md (**spawn**), tell the writer to use it for standing duties ('monitor', 'every 30 minutes').
- **high** (skill): The generated paths follow edges, not the source's storylines. `sample()` (compiler/routes.ts:86) takes the first enum value unless the field has an example, so no path answers `unsure`, `recovering`, `objecting`, `unable`, `kind: repair`, `callOff` or any cause but `unknown`. Only 4 of the 10 minimum paths are fully played. The evaluator's own paths for the others all end as expected, so the library was right but unproven.
  - Fix: In packages/fsm.process/docs/from-description-to-run/formalize3/compiler/routes.ts, give each fixed-list form choice a path that plays every value (pairs can share a path). Add a `storylines` list (answers and end) to model.schema.json and ask for it in writer/GUIDE.md; the compiler writes one path per storyline.
- **high** (skill): Nine forms have no deadline, seven of them the IC's (Announce, DecidePublic, Delegate, SettleOpen, DeclareOver, FollowUpPublic, ConfirmEnd). Only Command and TakeCommand time an IC out, so an IC who falls silent on any of the seven stops the response for good and the deputy is never asked. The session's own review listed this and it was left open.
  - Fix: In packages/fsm.process/docs/from-description-to-run/formalize3/compiler/completeness.ts, add a finding: a role that has a deadline and a silence route on one form needs one on each of its other forms, or a stated reason. In writer/GUIDE.md (**form**), say the same.
- **medium** (skill): StopOpen, NoteSettled, the whole StandDown process, FollowUpPublic and ReturnCheck:returnedAfterClosing run on no generated path (COVER lines), and they were passed on as notes with the end `formalized`. The paths `stand-down-confirm-confirmed-later` and `-3` spawn no StandDown (`children: {StandDown: 0}`), though MAPPING.md says they cover one. A path already reaches SettleOpen through workOpen, so the generator only needed to vary the answer there.
  - Fix: In packages/fsm.process/docs/from-description-to-run/formalize3/compiler/routes.ts, extend a kept path that reaches the form with each of its other answers. In compiler/simulate.ts, drop a child-targeted path whose child never starts. In compiler/findings.ts, make a COVER on a whole untested process a finding, not a note.
- **medium** (skill): A declined DecidePublic sends `postAsked`: the customer liaison is told to post although no IC decided or was unsure. A decline of Command, SettleOpen, DeclareOver, FollowUpPublic or ConfirmEnd means the IC left and goes to TakeOver. The review reported it three times; it was left open.
  - Fix: In packages/fsm.process/docs/from-description-to-run/formalize3/compiler/completeness.ts, report one role whose decline means 'left' on some forms and a decision on another.
- **medium** (skill): Service owners appear only as words in Delegate's message ('Confer with the service owners'): no role, no Cast row, no departure. i11 and i12 are missing from MAPPING.md.
  - Fix: In packages/fsm.process/docs/from-description-to-run/formalize3/writer/GUIDE.md (roles), require every participant the source names to be a role, an out-of-scope row or a departure; check it in compiler/completeness.ts.
- **low** (skill): OpenRoom sends `roomReady` ('posted the roles and started the bot') on any answer, an empty one too, since its only field is an optional note. The lint also flags this event and two Join events as joining two facts.
  - Fix: In packages/fsm.process/docs/from-description-to-run/formalize3/compiler/completeness.ts, make the lint's 'joins two facts' line a finding, and flag an outcome no field of its form can show false.
- **low** (skill): The skill's check.sh on the work folder as delivered gives 46 PASS and 12 NOT ENDED: the 12 wait for real 5 to 30 minute deadlines. RESULT.md says so, but reproducing the claim takes the compiler's short.ts.
  - Fix: Have packages/fsm.process/docs/from-description-to-run/formalize3/compiler/compile.ts mark each deadline path in its file, and have the skill's scripts/check.sh report such a path as needing shortened timers, or run it that way.

There are no `FRICTION:` lines to quote: LOG.md is written by the driver.
