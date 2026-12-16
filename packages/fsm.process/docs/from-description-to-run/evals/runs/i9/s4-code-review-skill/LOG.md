# LOG: eval i9 / s4-code-review-skill

Start: 10:52:08

| time | action | command | result |
| --- | --- | --- | --- |
| 10:52:08 | install deps | `pnpm install` | done in 4.6s (2 bin-link warnings for unbuilt apps) |
| 10:52:10 | read skill + source | `cat SKILL.md source.md` | code-review skill: tracker check, pin, spec search, standards search, 2 parallel sub-agents, aggregate |
| 10:53:00 | read references | `cat reference/{chart,patterns,code,testing}.md` | read |
| 10:54:00 | read examples | `cat examples/processes/{Summarize,Trip}` | agent+stand-in shape, parallel children shape |
| 10:54:32 | create work folder | `mkdir -p <work>/logs; .gitignore` | ok |
| 10:55:11 | step 1: wrote MAPPING.md | Write | 24 rows, 7 ends, 5 loops, Goals |
| 10:55:59 | step 2: charts for CodeReview, StandardsReview, SpecReview; validate #1 | `$FSM validate processes` → logs/01-validate.txt | only P1 errors (14 leaves without triggers): step 2 done |
| 10:55:59 | step 3: Goals section in MAPPING.md | Write | every fact has a child, every child serves a fact |
| 10:57:16 | fakes: scripted/repo.json (7 repo cases + tracker), fixtures/setup.sh + build.mjs | trial build in scratchpad | 7 git repos + tracker built; moved '#12' to the commit subject so --oneline shows it |
| 10:58:25 | step 4: triggers, handlers, prompts, stand-ins (3 processes); validate #2 | `$FSM validate processes` → logs/02-validate.txt | 3× P2 (trigger returns failed undeclared), 2× A2 (trigger assigns agent output findings) |
| 10:59:03 | validate #3 after fixes | `$FSM validate processes` → logs/03-validate.txt | valid: CodeReview, SpecReview, StandardsReview (no warnings) |
| 10:59:03 | step 5: wrote 17 path files | node generator | 17 paths |
| 10:59:48 | check.sh #1 (scripted, all paths) | `CHECK_LIMIT=90 check.sh <work>` → logs/04-check.txt | 17/17 PASS, no AMBIGUOUS |
| 11:00:02 | step 5b: wrote paths/real-issue-spec.json; checked claude CLI | `claude -p` | CLI answers |

| 11:04:31 | check.sh #2 (real claude agent, real-issue-spec) | `check.sh <work> claude real-issue-spec` → logs/05-check-real.txt | PASS (reported) |
| 11:05:03 | step 6: RESULT.md | Write | summary, real run review, counts, fakes, decisions, untested |
| 11:05:10 | commit + push work folder | `git add <work>; git commit; git push` | pushed 2363c07 to claude/fsm-eval-i9-s4-code-review-skill (109 files) |

## FRICTION

- FRICTION (testing.md, fakes): "one JSON per variant of the fake, chosen by a parameter the real agent also gets, never by the spelling of a path". Here the variant *is* the repository: the diff is always `<fixedPoint>...HEAD`, so each case needs its own HEAD, i.e. its own repository folder, and the only parameter naming it is the path `repo`. Did instead: one repo per case under `fixtures/repos/<case>`, all built from one `scripted/repo.json`; the stand-ins key on the last segment of `repo` (the case folder name). The real agent reads the same folder.
- FRICTION (patterns.md, declines): a declined `AskFixedPoint` "goes to the source's end that is not a success"; the source has three (`notConfigured`, `badRef`, `emptyDiff`), and "with two, the one that hands the work on" does not decide between them (none hands on). Did instead: `badRef` (no fixed point resolves), with `pinError: "withdrawn"` telling it from a real bad ref; recorded in RESULT.md.
- FRICTION (SKILL.md rule 1 / code.md): silent on whether an agent that returns the same variable values on a revisit counts as "writes none of its outputs" (only "a file rewritten with the same text" is named). `FindSpec` is revisited with the same `specSource: none` and the same `searched` sentence (path `ask-spec-bad-path-twice`). Did: kept it and tested it: it passes, so a re-submitted variable counts as written.
- FRICTION (code.md, stand-ins read only inputs): the source looks for issue references in "the commit messages", but the stand-in only sees `commits` (`git log --oneline`, subjects only). A `Closes #12` in a commit body is invisible to it. Did: moved the reference into the subject in the fake (`Add login form (closes #12)`); the prompt still tells the real agent to read the full messages. A body-only reference is untested by the stand-in.
- FRICTION (SKILL.md step 4, "each fact … checked by its trigger"): `FindStandards`' outcome "CODING_STANDARDS.md and CONTRIBUTING.md included when they exist" cannot be checked by a trigger (it cannot see the repository). Did: the trigger checks the shape (relative paths, non-empty); the inclusion is checked by reading the real agent's output (RESULT.md).
- FRICTION (chart.md, "Validator findings"): A2 (a trigger assigning a variable the agent state declares as output) is not in the list of findings; code.md's last trigger bullet covers it only indirectly. Did: the child triggers no longer assign `findings`; the Publish handler normalises it with `Number(...)`.
- FRICTION (my miss, documented in chart.md): P2 for `failed` returned by a trigger; the rule is in chart.md ("declares it in its leaf's events too"), I missed it on the first write. Fixed in one round.
- FRICTION (source runtime): "Issue both sub-agent calls together, in the foreground" and "Start every sub-agent with a fresh context window" are runtime instructions with no pattern of their own. Did: two child processes spawned by one leaf (`Review`) that waits on the join (the "foreground"); each child is a new agent run (a fresh context). Mapped in MAPPING.md rows 14–16.
- FRICTION (testing.md, "a rule no honest input breaks"): the 400-word limit is a check a real reviewer of a 9-line diff will not break, so the review loop is driven only by the stand-in (`standards-wordy-once`, `spec-wordy-once`, `standards-bound`); the real path cannot be forced through it honestly.
- FRICTION (minor, my tooling): reading agent job files with `node -e require(<relative path>)` failed (require resolves relative to the module, not the cwd); not needed in the end, the outputs are in the run log vars.

## Totals

- validate attempts: 3 by hand (logs/01-03: P1 only; 3x P2 + 2x A2; valid) + 2 inside check.sh = 5
- check.sh attempts: 2 (scripted all 17 paths: 17/17 PASS first time; real claude on real-issue-spec: PASS)
- paths: 17/17 scripted PASS, 1/1 real PASS
- wall time: 10:52:08 to 11:05:10 (13 min)
