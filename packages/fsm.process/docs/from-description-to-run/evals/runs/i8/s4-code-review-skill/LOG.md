# LOG — eval i8, s4-code-review-skill

Start: 10:10:35

| time | action | command | result |
| --- | --- | --- | --- |
| 10:10:35 | install deps | `pnpm install` | done in 3.9s (2 bin warnings for apps, harmless) |
| 10:10:40 | read the skill | `cat .claude/skills/fsm-process-from-description/SKILL.md` | 6 steps, 6 engine rules |
| 10:10:45 | read the source | `cat evals/scenarios/s4-code-review-skill/source.md` | code-review skill: pin fixed point, find spec + standards, two parallel sub-agents, aggregate |
| 10:11:00 | read references | `cat reference/{chart,code,patterns,testing}.md scripts/check.sh` | read all four |
| 10:11:30 | read examples | `cat examples/processes/{Trip,Summarize}/…`, `example/paths/*.json` | Trip = two children; Summarize = agent + send-back |
| 10:12:00 | create work folder | `mkdir -p <work>/{logs,processes,paths,fixtures}; echo .home/ > .gitignore` | ok |
| 10:12:20 | read engine output check | `sed -n 2180,2230p src/core/instance.ts; sed -n 440,485p src/agents/agents.ts` | later visits only need outputs present; an agent returning an unchanged value still counts |

FRICTION: SKILL.md rule 1 says "Required outputs change on every visit", but `checkOutputs` (src/core/instance.ts) checks change only on visit 1 and presence on later visits. I followed the skill anyway (every output of a looping state is `required: false`), which is harmless either way.
| 10:13:20 | step 1: write MAPPING.md | Write MAPPING.md | 12 stage rows + required contents, 8 ends, 4 loops, Goals |
| 10:14:00 | step 2: write charts | Write processes/{CodeReview,StandardsReview,SpecReview}/process{,.fsm}.json | 3 processes, 10 + 2 + 2 leaves |
| 10:14:26 | validate #1 | `$FSM validate processes` → logs/01-validate.txt | only P1 (no triggers): step 2 done |

FRICTION: the source names no end for a declined fixed-point form; patterns.md says a decline that fits no end goes to "the source's end that is not a success", and the only non-success ends ("a bad ref or empty diff should fail here") do not fit a user who declines. I added a `cancelled` end and recorded it.
FRICTION: "Spec sub-agent will skip" vs. AskSpec's decline: I routed the decline like "there isn't one" (Spec skipped), with `specAnswer: "declined"` telling them apart, since patterns.md allows "the outcome the source gives for going without it".
FRICTION: the stand-ins may not key on a path's spelling and cannot read the repo, so the fake needs one variant per spec-search alternative chosen by an input the real agent also reads. One repo whose tags give different ranges (`base`, `v1`, `v2`, `v3`) does it: the stand-ins key on `fixedPoint` / `commits`. The skill does not suggest this; it took some thought.
| 10:15:10 | build the fake | Write scripted/repo.json + fixtures/setup.sh; ran setup.sh in a temp copy | repo with tags base/v1/v2/v3 on main, tracker with issue #12 |
| 10:16:00 | step 4: code | triggers, handlers, prompts, stand-ins for 3 processes | 5 agent states, 5 prompts, 3 stand-in files |
| 10:16:47 | validate #2 | `$FSM validate processes` → logs/02-validate.txt | `valid: CodeReview, SpecReview, StandardsReview`, no warnings |

FRICTION: FindStandards' only real input is `repo`, so its stand-in had nothing honest to key a "wrong once" judgment on (code.md forbids keying by a path's spelling). I added `commits` as an input (the prompt uses it: a rules README in a changed folder counts), and the stand-in keys on it.
FRICTION: the source's "Spawn … in the foreground, and aggregate the reports they return" is a join; the skill's join pattern says children return only how they ended, so each child adds a publish state writing `shared/reports/<axis>.md` + `.json` (findings, worst) for the one-line summary. Not in the source; marked (engine) in MAPPING.
| 10:17:22 | step 5: write paths | node script → paths/*.json | 14 paths: every end, 4 loops, declines, same-answer-twice, wrong-once stand-ins |
| 10:18:04 | check.sh #1 | `CHECK_LIMIT=90 check.sh <work>` → logs/03-check.txt | 13 PASS, 1 FAIL: issue-spec expected 3 Standards findings, base..HEAD has all 3 commits → 5 (my path was wrong) |
| 10:18:48 | check.sh #2 | `CHECK_LIMIT=90 check.sh <work>` → logs/04-check.txt | 14/14 PASS, no AMBIGUOUS |
| 10:18:58 | step 5b: real agent | `check.sh <work> claude real-issue-spec` → logs/05-run-real.txt | PASS real-issue-spec (reported) at 10:19:56; real SHAs, real reviews (300 words each) |
| 10:20:30 | read real-agent files | `cat .home/real-issue-spec/.../review.md`, vars from logs/check/real-issue-spec.txt | outcomes met; no loop taken by the real agent |
| 10:21:45 | step 6: RESULT.md | Write RESULT.md | summary, real run, fakes, 12 ambiguities |

FRICTION: testing.md says to record "the real agent's reason for each loop it drove … from `outcome.call.summary`" in the job files; a quick `node -e` over `jobs/agent.*.json` reading `outcome.call.summary` found no such field (the job file shape is not documented in the skill). The real agent took no loop, so I read the files it wrote instead.
FRICTION: the skill gives no way to test `childFailed` here honestly (a review sub-agent fails only after three over-long reports); listed as untested in RESULT.md, as testing.md allows for "a state no honest input makes fail".
FRICTION: rule 5 asks for `timedOut` routes on every agent leaf; in a child that turns a timeout into a *completed* child with no report rather than a failed one. The skill is silent on what the parent should do; Aggregate writes "The … sub-agent returned no report." for it.

## Totals

- validate attempts: 2 standalone (`logs/01-validate.txt`, `logs/02-validate.txt`), plus the one inside each of the 3 `check.sh` runs
- check.sh attempts: 3 (2 scripted: 13/14 then 14/14; 1 real agent: 1/1)
- wall time: 10:10:35 → 10:22:30, about 12 minutes
