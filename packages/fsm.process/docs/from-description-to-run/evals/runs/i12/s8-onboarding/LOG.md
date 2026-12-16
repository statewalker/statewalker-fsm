# LOG: eval i12 s8-onboarding

Start: 13:08:16

| time | action | command | result |
| --- | --- | --- | --- |
| 13:08:16 | Installed dependencies | `pnpm install` | done in 4.1s; two WARN about missing dist bins of apps (harmless) |
| 13:08:20 | Read the skill and its four reference files | `cat SKILL.md reference/*.md scripts/check.sh` | read |
| 13:08:30 | Read the source | `cat evals/scenarios/s8-onboarding/source.md` | 6 numbered steps, parallel teams, escalation, survey |
| 13:09:00 | Created work folder, `.gitignore` with `.home/` | `mkdir -p logs` | ok |
| 13:10:00 | Read examples Trip, Travel, Summarize, example/paths | `cat …` | read |
| 13:11:21 | Checked engine semantics of re-spawning a key (needed for 'moves the start date and the process continues') | `sed src/core/jobs.ts` | same key + same input returns the done job; cancelled pending job restarts |
| 13:11:30 | Wrote MAPPING.md (stages, ends, otherwise, loops, people, resources, goals) | Write | 24 stage rows, 5 ends, 9 loops |
| 13:13:32 | Wrote charts of Onboarding, It, Facilities, Payroll; validate #1 | `$FSM validate processes` → logs/01-validate.txt | only P1 errors (no triggers yet): step 2 done |
| 13:15:26 | Wrote triggers, handlers, Draft prompt and stand-in; validate #2 | `$FSM validate processes` → logs/02-validate.txt | valid: Facilities, It, Onboarding, Payroll (no warnings) |
| 13:16:10 | Wrote 14 path files (paths/*.json) by a small node generator | node - | happy, request-incomplete, it-other-model, escalation-move, escalation-cancel, withdraw-during-teams, withdraw-before-send, review-changes, review-limit, draft-wrong-once, draft-check-failed, decline-review, team-declined, survey-declined |
| 13:16:29 | check.sh #1, all paths | `CHECK_LIMIT=90 check.sh .` → logs/03-check.txt | 13 PASS, 1 FAIL: review-limit (my path used `"!outbox/welcome.md": "<text>"`; a `!` key takes no text) |
| 13:20:10 | Fixed review-limit: absent text as `"outbox/welcome.md": ["Bring your ID.", "!Add the dress code."]` | node edit | – |
| 13:19:59 | check.sh #2, all paths | `check.sh .` → logs/04-check.txt | 14/14 PASS, no AMBIGUOUS |
| 13:23:30 | Added paths revise-wrong-once (testing.md: a check only a later visit fails, after a person's revision) and real-review-changes (step 5b) | node generator | – |
| 13:23:40 | check.sh #3, revise-wrong-once | `check.sh . revise-wrong-once` → logs/05-check-revise-wrong-once.txt | hung (NOT ENDED pending, 300 s limit): my generator sliced the happy path's answers wrong (an approve played before the changes); stopped it |
| 13:28:50 | Rebuilt the answers of both new paths from the right slices | node edit | – |
| 13:28:58 | check.sh #4, revise-wrong-once | `CHECK_LIMIT=90 check.sh . revise-wrong-once` → logs/06-check-revise-wrong-once.txt | PASS |
| 13:29:25 | check.sh #5, real agent on real-review-changes (background) | `CHECK_LIMIT=900 check.sh . claude real-review-changes` → logs/07-check-real-review-changes.txt | PASS (completed); Draft run twice by claude, both passed the check first time; email has the parking-garage change |
| 13:30:00 | Pinned visits of the looping states (Request, Prepare, Escalate, Draft, Review, Survey) on every completed path, from the previous run's `visits:` lines | node edit | 8 paths updated |
| 13:30:50 | check.sh #6, all paths (final) | `check.sh .` → logs/08-check.txt | 15/15 PASS, no AMBIGUOUS, exit 0 |
| 13:34:50 | Read the real agent's sent email against Draft's outcome | `cat .home/real-review-changes/…/outbox/welcome.md` | all four parts + the requested change; no test mechanics |
| 13:35:10 | Wrote RESULT.md | Write | – |

## FRICTION

- FRICTION: patterns.md says a re-entered spawning state "spawns again only the children not yet done", but not that this holds only when the spawn has the SAME parameters (core/jobs.ts: a different input under a key supersedes the job). Read the engine source to confirm; kept the children's parameters free of the start date, which the escalation changes.
- FRICTION: the skill has no way to give a date in a form or a path. The form schema takes no date type (chart.md), and `"$NOW+<ms>"` only becomes a number, so a relative start date in an answer must be an integer. Made `startDate` an integer (epoch ms) in the request form, which a real hiring manager would not type.
- FRICTION: "working days" (five before, three before, the next working day) has no engine support and no pattern; patterns.md "A wait or a deadline" covers only fixed windows and absolute dates. Wrote a helper in the triggers file counting Mon–Fri when `dayMs` is one day, plain multiples of a shorter test `dayMs` otherwise; weekends are therefore never exercised by a path.
- FRICTION: patterns.md "Cancel at any point" puts a withdraw form on every waiting leaf but is silent on the ask ids: answers go "to the next open request it names", so one id on several states is ambiguous in a path. Used distinct ids (`withdrawPrep`, `withdrawSend`, `withdrawStart`).
- FRICTION: testing.md asks for a `childFailed` path "where the child's stand-in fails", which assumes the child has an agent. These children have only forms and code: no honest way to fail them. Routed `childFailed` and listed it untested in RESULT.md.
- FRICTION: chart.md says a `questions` schema takes `minimum` (a rating's top checked by the trigger) but does not say whether `maximum` is refused or ignored; assumed unsupported and added an asked-again loop for a rating above 5 (one more loop and path).
- FRICTION: Declines rule: "a later decline gets one new end" for a source limited in time; it was unclear whether this also applies to a person's step that is not a decline in spirit (a buddy rejecting the "met" acknowledgement). Folded the reject of `MeetBuddy` into `abandoned` too.
- FRICTION: testing.md "Pin a looping state on every path ending like a path where it loops" is easy to miss and not enforced by check.sh (no AMBIGUOUS without it); added the pins after the first full PASS, from the run logs.
- FRICTION (mine, not the skill's): two path-file mistakes cost two check.sh runs: a `!` key with text (testing.md says it takes none) and answers in the wrong order, which shows only as a 300 s hang (NOT ENDED). A hint in check.sh's per-answer log of which open request an answer waits for would have shown it at once.

## Totals

- validate attempts: 2 explicit (01: P1 only, 02: valid) + 6 inside check.sh (all ok).
- check.sh attempts: 6 (5 scripted, 1 with the real agent); first all-PASS on attempt 2; final 15/15 + real 1/1.
- Wall time: 13:08:16 → 13:35:20 (about 27 minutes).

End: 13:35:20
