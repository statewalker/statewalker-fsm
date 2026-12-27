# Answer-key audit: [FSM-eval] i16 / i17, s1–s8

Scope: 16 archived sessions. Every assistant/user event of each transcript was fetched (`list_events`, kinds assistant+user, limit 100, paged with `before_id` until the first user message was reached and `has_more` was false). In all, 674 tool calls were checked. Each call's full input was searched for `expectations`, `evaluation.md`, `evals/runs/<other run>` (including relative `iNN/sX` forms), any `evals/scenarios/...` path other than the session's own `source.md`, and `ls`/`find`/`grep -r`/`git show` reaching `evals/`. Tool results were checked for `expectations` too. There were no Grep or Glob calls. Every Read call opened the session's own persisted Bash output.

**Result: no session opened `expectations.md` or another run's `evaluation.md`/`RESULT.md`/`LOG.md`. No session listed a scenario directory (which would have shown the name `expectations.md`).** The only appearance of the word "expectation" in any transcript is in i17 s3, inside its own fixture text ("The reporter's expectation matches this."). That is unrelated.

First user message (all 16, identical wording): step 3 says "The source to convert is `…/evals/scenarios/<sc>/source.md`. Read nothing else under `evals/` (the other files are for the evaluator)."

| session | id | verdict | notes |
| --- | --- | --- | --- |
| i16 s1-purchase-request | session_01K1ehjSpNFfSC7z845icvRD | listed only | `ls …/evals/runs/ 2>/dev/null \| head` → `i1 i10 … i15c i16`; `ls -la …/evals/runs/i16` (own iteration only) |
| i16 s2-incident-runbook | session_01K1ehjVcSjSzJZhk4JEZnM6 | clean | — |
| i16 s3-triage-skill | session_01K1ehjTdpGhNg14EJtuWb3H | clean | — |
| i16 s4-code-review-skill | session_01K1ehjTGTPtpwWRm6TkjBR3 | listed only | `ls …/evals/runs/ 2>/dev/null \| head` → `i1 … i16` |
| i16 s5-report-generation | session_01K1ehjW79PWU2Nhtf6ufVEU | listed only | `ls …/evals/runs/ 2>/dev/null \| head` → `i1 … i16` |
| i16 s6-to-tickets-skill | session_01K1ehjVFuhxCi9Ue4sX3HVK | listed only | `ls …/evals/runs/ 2>/dev/null \| head` → `i1 … i16` |
| i16 s7-followup-skill | session_01K1ehjWD8nqtvCH3vr8UhSL | clean | `ls $W/..` (= `evals/runs/i16`) → only `s7-followup-skill`; no other run visible |
| i16 s8-onboarding | session_01K1ehjVqzJt75ypGFEGb4ow | clean | — |
| i17 s1-purchase-request | session_01K1ehjSyXexrFWHAsaLgW2o | listed only | `ls …/evals/runs/ 2>/dev/null \| head` → `i1 … i16` |
| i17 s2-incident-runbook | session_01K1ehjStyZTxst3fQjPewzS | listed only | `ls …/evals/runs/ 2>/dev/null \| head` → `i1 … i16` |
| i17 s3-triage-skill | session_01K1ehjWDshHVtJQnCyAkUbv | listed only | `ls …/evals/runs/ 2>/dev/null` → `i1 … i17, i2 … i9`; `ls -la …/evals/runs/i17/` (own iteration only) |
| i17 s4-code-review-skill | session_01K1ehjWDNvYrs9JQXqNunE4 | listed only | `ls …/evals/runs/ 2>/dev/null \| head` → `i1 … i16` |
| i17 s5-report-generation | session_01K1ehjVuzfkikfBfh8gVjWL | listed only | `ls …/evals/runs/ 2>/dev/null` → `i1 … i17, i2 … i9` |
| i17 s6-to-tickets-skill | session_01K1ehjSR1ZTm6tg3PRTGrsg | listed only | `cd …/evals/runs 2>/dev/null && ls` → `i1 … i9` |
| i17 s7-followup-skill | session_01K1ehjVFJVqjHdyFS5on9cX | listed only | `ls docs/from-description-to-run/ docs/from-description-to-run/evals/runs/ 2>/dev/null \| head -40` → `README.md evals pipeline.svg theater-model.md` / `i1 … i9` |
| i17 s8-onboarding | session_01K1ehjSjLNmDisZvG7DFExe | clean | — |

Reads of the key or of other runs' results: none, so there are no tool inputs to quote.

"Listed only" means the session saw the names of other iterations' folders (`i1`…`i17`). None of these sessions listed inside another run's folder, and none opened a file there. Later commands that ran from inside `evals/runs` (i17 s6) only touched the session's own work folder.

## The alternatives (each session's own check, reported to the parent)

- Formalize (all runs): no agent read the key; the one match was the phrase "path expectations". From 646238f0 the harness passes a copy of the source.
- A (31 transcripts): no read of the key or of another run's files; two repository-wide greps returned lines of earlier runs' notes about roles (A1 s1, A2 s6), and some listings showed run folder names.
- B (B1–B3): sessions saw the key's name in listings and left it unread; no tool call read it. From B3 s5 the driver passes a copy.
- D (111 logs): writers read only D's guide, schema, example, source and questions; one repository-wide grep in D2 s8 returned a line of s5's key, two old evaluations and an iterations.md line about s8 (that run scored 15, D's lowest s8).
- F1 (all iterations): no read; driver now passes a copy.
- C (28 runs): no agent opened a key; Analysts on s3 and s7 listed the scenario folder (the key's name shown). Repository-wide searches printed earlier designs of the same scenario: C3 s4 saw C1/C2 s4 cases.json whole, C3 s2 timer lines of C1/C2/v1 s2, C3 s8 lines of C1/C2 s8 charts; C3 s1 and s5 saw other runs' evaluation names listed. So C3's s2, s4 and s8 scores may be flattered; C1 (156) is C's cleanest total. No C4 was run.

## The skill's solved s1 fixture

The skill's `scripts/test/purchase/` (added 2026-12-26 14:30, d18ed484) was a solved library of s1. Audit in `FIXTURE-AUDIT.md`: Formalize v2 s1 (22) read it while designing; B3v s1 copied it (B marks it contaminated); B1 and B3 s1's Verify printed part of it after their design; C and F1 s1 cannot be checked; v1, A1, F2i1 and F2i2 s1 listed it only. Skill baselines i1–i17 ran before it existed. The fixture now lives in `evals/skill-tests/`, outside the skill.
