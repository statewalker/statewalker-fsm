# Evaluation: p1-party-wall (Formalize3, tag `plain`)

Rerun on two fresh copies with a frozen copy of the skill's scripts. **Total 20 / 24. C9: not applicable** (no agent states).

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh` on both copies: `validate: ok; build: ok`. The session's strict run: `valid: AppealRight, NeighbourMatter, PartyWall`, no validator warnings. `routes: ok`, `cases: ok` (25141 cases). The layers do warn that no case holds for `DraftAward:awardDrafted` and `SetTerms:awardChanged`; paths take both. |
| C2 | 2 | All 7 ends (e1–e7) and the loops have a passing path. Plain `check.sh`: 47 of 56 PASS; the 9 `*-late` paths print `NOT ENDED` (each waits on the form whose deadline should pass). In copies made with `formalize3/compiler/short.ts … deadlines`, 9 of 9 PASS, twice. RESULT.md line 120 says this openly. Of the 10 minimum paths, 1, 2, 3, 6 and 8 are shown whole; 4, 5, 7 and 9 are partial and 10 is missing, see "Paths". |
| C3 | 2 | Every stage, person and dispute route is there, and eight open questions were put to the expert and carried into the chart. Gaps: the owner never answers, or sees before the award, a counter notice served during the dispute; a minor change and work in Scotland still demand neighbours' names. Surveyor replacement and the damage dispute are not inventions: the expert's answers `awardBars` and `damageLeft` ask for them. |
| C4 | 2 | People are forms by role, neighbours and the two appeal rights are spawned children, results come back through shared files and joins, decisions are tables. But the waits before the start and before access are date comparisons, not timers, and two clocks of one notice start from different moments. |
| C5 | 2 | Imperative descriptions, one-fact events, goals and acceptance per stage. But some composite outcomes are false on some exits, the generated `*Late` texts name state keys, and one acceptance proof is wrong. |
| C6 | 3 | No handler code: CEL tables, `write` and `spawn`. Rules read declared cells, each event is one rule, the last branch of a decision is `true`. Appeal children are keyed by party, award number and visit; my probe with two awards made four separate children. `awardNumber + 1` and the appended `repairs` are in event `set`s, not handlers. Every loop goes through a person. |
| C7 | 3 | Copy a against copy b: same end, children and file contents on 56 of 56 paths (the 9 deadline paths stop at the same open form); shortened copies: 9 of 9. The paths do expire, see finding 1. |
| C8 | 3 | `LOG.md`: 3 `Compile`, 2 `Check`, 1 `Fix`, 1 question round, 3 agent calls, 1312 s without the expert's wait, $3.97. No dead end. |
| C9 | n/a | "Agent states: None." There is therefore no tier or effort to list and no "Where this state sits" prompt to quote. |

## Hierarchy (C4)

The composites `Notice`, `Response`, `Agreement`, `Surveyors`, `Award`, `Court`, `Begin`, `Replacement`, `Damage` and `DamageDecision` are real phases with one purpose, each with a description, outcome and `outputs` its leaves write. Ten top-level leaves sit beside them: four routing decisions (`Matter`, `Settled`, `Stopping`, `Standing`), `Works`, `AppealWindow` and four `Close*`. `Response` does not list `counterReply`, which its leaves write.

## Paths

Probes I wrote and ran on a separate copy:

| Probe | Result | Meaning |
| --- | --- | --- |
| emergency access the same day, damage, repair | PASS (done) | x6 and minimum path 10 work, but no generated path has `emergency: true` |
| the same without an emergency | form asked again | the 14 days are enforced |
| access refused after an award | PASS, `ServeAward` twice, `OwnerSurveyor` once | `HaveSurveyors:surveyorsStand` works; RESULT.md reports it as covered by no path |
| neighbour pays 900 of 4000 for additional works | PASS, 900 in the record | works, but no generated path has a cost above 0 |
| minor change with no neighbour named | `refused: invalid: value.neighbours must have at least 1 characters` | the defect under C3 |
| counter notice, notice dated 2026-10-05 | NOT ENDED at `OwnerSurveyor`: "The neighbour did not consent and served no counter notice within a month." | the neighbour's month is over on arrival |

Minimum paths not shown whole:

- **4**: silence is only ever followed by a settlement; no path goes from `AnswerLate:silent` to an award. The on-behalf appointment and award are in another path.
- **5**: the additional works cost 0, so the record reads "Bo Marsh pays 0 of 4000 (for: the additional works that benefit them)."
- **7**: the barring award comes from a joint surveyor, not from two.
- **9**: after a refusal the owner gives up only once surveyors have been appointed (`neighbour-matter-on-behalf-owner-stopped-elsewhere-given-up`), never straight after the refusal.
- **10**: no emergency path.

Most paths pin their route, zero visits of states not taken, children and file lines, so they are distinct. Weaker checks: `forms` needles such as `"work"`, `"none"` and `"refuse"` match almost any text, and `paths-needed` lists 31 of 61 crossings that no path checks. `check.sh` printed no `AMBIGUOUS` line on either copy, nor on the shortened ones.

## Findings

1. **engine (compiler), high: the generated paths expire.** The examples hold fixed dates (`noticeDate: 2027-01-04`), and `counterDue` is computed from them and compared with the real clock. 27 of 56 paths pin an answer given before `counterDue`, which passes at 2027-02-05 00:00 UTC. With dates three months earlier, the counter-notice path does not end, and the joint-surveyor path takes `LateCounter -counterWindowClosed->` where the original pins `lateCounterServed`. I tested two paths this way; the rest follows from the routes they pin. *Fix:* `formalize3/compiler/artifacts.ts` (`formAnswers`) writes dates relative to the run day; the skill's `scripts/check.sh` and `scripts/batch.mjs` expand a date token beside `$NOW`, which today gives only epoch milliseconds.
2. **engine (compiler and guide), high: dates are compared, never waited for.** On path `done` the works are reported finished with "Started on 2027-04-05" in a run on 2026-12-29. `BeginWorks` goes straight to `Works`; no timer reads `startDate` or the access date. `Answer` counts 14 days from the form opening, while `counterDue` counts from the typed `noticeDate`, and a past `noticeDate` is accepted. *Fix:* in `formalize3/writer/GUIDE.md`, a day before which the next step may not happen is a `wait` with `at`; a typed date a deadline is computed from is checked against `state.enteredAt`. In `compiler/completeness.ts`, report a date that is compared and that no timer reads.
3. **engine (compiler), medium: conditions inside a rule are not covered.** Nothing plays the emergency exception, a repair share or paid additional works. *Fix:* `compiler/routes.ts` and `compiler/artifacts.ts`: one path per value of a boolean field read in a ternary or an `||`, and a non-zero value for an amount a `set` adds up.
4. **engine (compiler), medium: `settleDeadlines` damages texts and proofs.** `compiler/model.ts:1123` writes "Record that nobody answered Answer in time." It also moves the event off the form, so the model's `Answer.silent` prints as proof "Answer sends no silent" (MAPPING.md:335), and `findings.json` has no `acceptance-unknown` for it. *Fix:* point `by` at the new step in `settleDeadlines`, and word the text from the form's description and role.
5. **engine (model), medium: the late counter notice skips the owner.** `LateCounter:lateCounterServed` goes to `DraftAward`. The source says "you must do the same with any counter notice". *Fix:* in GUIDE.md, a duty to answer holds on every route on which the request can come.
6. **engine (model), low: composite outcomes that some exits break.** `Damage` promises "damage is empty, or damageClaim holds what the neighbour takes to the surveyors"; on `damageLeft` damage is set and the claim is empty. `Surveyors` promises names on `settling` and `ownerStopped` too. *Fix:* a review question in GUIDE.md: does the outcome hold on every event that leaves the phase?
7. **engine (model), low: `Plan` requires neighbours for work nobody need be told about.** *Fix:* make the field optional and require it on `planned` only.
8. **skill, medium: `scripts/check.sh` cannot run a deadline path.** Nine paths print NOT ENDED, and those on a `counterDue` form use the whole 300 s limit. *Fix:* let a path name the deadlines it expects to pass and shorten those in a copy, as `short.ts` does, or skip them with a line saying so.

There are no `FRICTION:` lines: this work folder has no session log of the skill's kind.

## What the model could not express

- Declared departure: a run addresses roles, not named persons. With two neighbours, both `Answer` forms go to the role `neighbour`; only the message tells them apart.
- Not declared: a run-relative or "not before today" date in the examples and rules.
- Not declared: waiting until the agreed start and until the access date. The schema has `wait`; the writer did not use it.
- Not declared: the owner's answer to a counter notice served during the dispute.

## Top three changes to the compiler, schema or guide

1. `formalize3/compiler/artifacts.ts` (with the skill's `check.sh` and `batch.mjs`): run-relative dates in generated paths (finding 1).
2. `formalize3/writer/GUIDE.md` and `compiler/completeness.ts`: a date is waited for, and checked against the clock (finding 2; C4).
3. `formalize3/compiler/routes.ts`: paths for conditions inside a rule, and the source's own combinations such as silence followed by an award (finding 3; C2).
