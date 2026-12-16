# LOG: eval i11 s6-to-tickets-skill

Start: 12:08:56

| time | action | command | result |
| --- | --- | --- | --- |
| 12:08:56 | Install dependencies | `pnpm install` | done in 5.3s; two warnings about missing `fsm-process` bins in apps (dist not built) |
| 12:09:10 | Read SKILL.md, reference/chart.md, patterns.md, code.md, testing.md, check.sh, source.md | `cat` | read |
| 12:10:30 | Read example Summarize process (agent + send-back) | `cat examples/processes/Summarize/*` | read |
| 12:11:30 | Wrote MAPPING.md (stages, resources, ends, loops, done-when, people, Goals) | Write | 25 rows, 5 ends, 3 loops |
| 12:12:08 | Wrote process.json + process.fsm.json; validate (expect P1 only) | `$FSM validate processes` → logs/01-validate.txt | 10 × P1 (no triggers), nothing else |
| 12:13:26 | Wrote triggers/to-tickets.ts and handlers/main/to-tickets.ts; validate | `$FSM validate processes` → logs/02-validate.txt | `valid: ToTickets` (prompts and stand-ins not written yet) |
| 12:14:20 | Wrote scripted/repo.json, scripted/tracker.json (single source of the fakes), fixtures/setup.sh, fixtures/tracker/tracker.sh + tracker.cjs; tried them in a fresh copy | `cp -r fixtures .home/try/fixtures && WORK=… sh setup.sh && sh tracker/tracker.sh view 7; create …` | repo built + git init; view/create/refusal logged in log.jsonl |
| 12:15:07 | Wrote prompts (Gather, Explore, Draft, PostIssues) and scripted/to-tickets.ts; validate | `$FSM validate processes` → logs/03-validate.txt | `valid: ToTickets`, no warnings |
| 12:15:53 | Wrote 11 path files (local-csv, github-refactor, ask-tracker-revise-twice, unconfigured, quiz-cancel, unusable-feedback, draft-wrong-once, draft-bound, revise-then-check, gather-failed, post-refused) | Write | all valid JSON |
| 12:16:34 | check.sh run 1 | `CHECK_LIMIT=90 check.sh .` → logs/04-check.txt | 9 PASS, 2 FAIL (posted.md texts in my path files missed the backtick before `→`) |
| 12:16:50 | Fixed the two path files' expected posted.md lines | `sed -i` | - |
| 12:17:20 | check.sh run 2 | `CHECK_LIMIT=90 check.sh .` → logs/05-check.txt | 11/11 PASS, no AMBIGUOUS |
| 12:18:10 | Wrote paths/real-github-refactor.json (issue #7 → wide refactor, one revise round, tracker log checks); started the real agent | `CHECK_LIMIT=1800 check.sh . claude real-github-refactor` → logs/06-real.txt | running |

## FRICTION

- FRICTION: Step 4's gate ("`$FSM validate` reports `valid:` with no warnings") already passed before any `prompts/` or `scripted/` file existed (logs/02-validate.txt): an agent state is only an agent state once its prompt exists, so validate cannot tell a missing prompt from a code state with no handler. Did instead: wrote every prompt and stand-in, then validated again (logs/03-validate.txt).
- FRICTION: patterns.md says a bounded agent loop sends `checkFailed` "routed to the end the source gives for that failure, else to the root's `failed`". It is unclear whether that means a transition `["Draft","checkFailed",""]` (the root then ends on `checkFailed`) or a leaf that returns the engine's `failed`. Did instead: `["Draft","checkFailed",""]`, root ends on `checkFailed`, path `draft-bound` expects `checkFailed`.
- FRICTION: code.md asks a trigger that needs a revision to read an unchanged output as "no revision" and send it back; patterns.md also asks for a path where the person gives *exactly the same* revise feedback twice. With the same feedback, a correct agent returns the same breakdown again, so the unchanged-output check would send good work back and burn the bounded tries. The skill does not say which wins. Did instead: no unchanged-output check on Draft; the person re-reviews every revision (path `ask-tracker-revise-twice`).
- FRICTION: testing.md says to check an agent's file "by what its outcome promises, not the stand-in's wording", but for an outside effect it also says scripted paths can only check the description file the stand-in writes (`posted.md`). To pin issue ids and `--blocked-by` edges I had to check the stand-in's own line format, and got it wrong once (a backtick before `→`, check run 1). Did instead: fixed the expected strings in the path files.
- FRICTION: the source's stage 2 is "(optional)", "if you have not already explored". The skill says nothing about optional steps whose condition depends on the caller's earlier history. Did instead: a run always starts fresh, so `Explore` always runs (MAPPING row 5).
- FRICTION: the source names a "triage label vocabulary" next to the tracker; the notice pattern covers one missing value. Did instead: reduced the vocabulary to one parameter `readyLabel` (default `ready-for-agent`, the source's "unless instructed otherwise"), and only the tracker kind is asked when missing.
- FRICTION: the `vars` check is documented as "a dotted path"; it is not said whether array indices work (`issueDrafts.0.body`). Tried it: it works.
- FRICTION: `Gather`'s and `Explore`'s triggers check their headings and return `failed` at once; no honest input breaks them (the stand-ins always write them), so per step 4 they are listed untested in RESULT.md rather than given a path.
- FRICTION: the fakes' mechanics leak to the real agent through the path name: `check.sh` copies them to `<home>/fixtures/`, so `repo` is `…/fixtures/repo` and the real Explore agent wrote "not in this fixture" in `exploration.md`. testing.md asks to keep the fake's mechanics out of what the agent reads but the folder name is fixed by check.sh. Did instead: noted in RESULT.md; no branch depends on it.
- FRICTION: the fake repository had no orders schema, so the real agent planned an extra "locate the column" prefactor ticket; testing.md says to build fakes with the cases prompts must tell apart, but gives no guidance on making a fake codebase "complete enough" for exploratory work. Did instead: accepted and recorded it in RESULT.md (process behaved correctly).

## Steps after FRICTION

| time | action | command | result |
| --- | --- | --- | --- |
| 12:19:58 | Real agent run finished | `CHECK_LIMIT=1800 check.sh . claude real-github-refactor` → logs/06-real.txt | PASS (published); agents: Gather, Explore, Draft×2, PostIssues (all claude) |
| 12:20:10 | Read the real agent's files (context.md, exploration.md, breakdown.md, posted.md, tracker log, issues.json) | `node -e …trace.json`, `cat log.jsonl` | feedback applied (billing+shipping merged), 7 issues #10–#16 sub-issues of #7, label, native edges, no close/edit/comment |
| 12:20:35 | Wrote RESULT.md | Write | done |

## Totals

- validate attempts: 3 direct (+3 inside check.sh)
- check.sh attempts: 3 (2 scripted, 1 real agent)
- paths: 11/11 scripted PASS, 1/1 real PASS, no AMBIGUOUS
- wall time: 12:08:56 → 12:20:35 (11 min 39 s)
