# LOG — eval i15b s7-followup-skill (skill variant b)

Start: 23:25:48

| time | action | command | result |
| --- | --- | --- | --- |
| 23:25:48 | install deps | `pnpm install` | Done in 11.8s (2 bin-link warnings for vscode app, harmless) |
| 23:26:10 | read skill SKILL.md + all 9 reference files + check.sh | `cat .claude/skill-variants/b/...` | source is an agent skill with people, agents, children, outside systems, waits → all branch files apply |
| 23:26:40 | read source | `cat .../s7-followup-skill/source.md` | 6 steps + "Along the way"; links 4 docs + LANE-BRIEF/REVIEWER-BRIEF I lack |
| 23:27:30 | read example/ and engine examples Triage, TeamPoll | `cat` | shapes for agent + ask, fan-out/join |
| 23:30:21 | step 1: wrote MAPPING.md (stages, moved sentences, contents, done-when, ends, loops, outside, Cast, Goals) | Write | 2 processes: Followup + Lane child |
| 23:32:40 | step 2: wrote charts Followup (5 leaves) + Lane (10 leaves, Gate composite) | Write | — |
| 23:32:52 | validate #1 | `$FSM validate processes` → logs/01-validate.txt | only P1 + A3 (expected before code) |
| 23:32:52 | step 3: goals re-read; root outcome made conditional on collect passing / no lane failure | sed | Goals in MAPPING.md |
| 23:34:08 | read engine src/agents/prompt.ts (how previousReason / enteredReason reach a prompt) | sed | reason under '## How the previous visit ended' |
| 23:34:08 | FRICTION: a grep over packages/ for the prompt heading printed 3 lines from other eval runs under evals/runs/ (not opened further) | grep | scoped later greps to src/ |
| 23:37:58 | step 4: wrote lib, triggers, handlers, stand-ins (+ tracker.json, lane.json) | Write | — |
| 23:37:58 | validate #2 | `$FSM validate processes` → logs/02-validate.txt | only A3 (prompts missing) |
| 23:38:47 | wrote 10 prompts | Write | — |
| 23:38:47 | validate #3 | `$FSM validate processes` → logs/03-validate.txt | valid: Followup, Lane (no warnings) |
| 23:38:54 | step 5: wrote fixtures/docs (6 fake docs) + 11 paths | Write | — |
| 23:39:46 | check.sh #1 (all paths) | `CHECK_LIMIT=90 check.sh .` → logs/04-check.txt | 6/11 PASS; Judge on version PR: verdict named 'undefined release' (Judge lacked input repo) |
| 23:39:46 | fix chart: Judge inputs + repo | node edit | — |
| 23:40:32 | check.sh #2 | → logs/05-check.txt | 9/11; main: critical fixed in pass 1 lost from row (only last pass's judged read); wrong-once visits forgot the version PR gate |
| 23:40:32 | fix: Judge trigger accumulates gateFixes over passes (reset by Pick), Land reads it; path visits 3 | edit | — |
| 23:41:29 | check.sh #3 | → logs/06-check.txt | 11/11 PASS, no AMBIGUOUS |
| 23:43:52 | step 5b: built fake host (fixtures/bin/gh, npm; host/gh.cjs, npm-view.cjs; setup.sh from tracker.json + lane.json; src/acme-core repo); tried it by hand in a scratch copy | sh setup.sh; gh …; npm view … | issue view/list/comment/edit, pr create/checks/merge (--match-head-commit refused on a wrong SHA), npm 404 all behave |
| 23:43:52 | wrote paths/real-core.json (main chain, one lane) | Write | — |
| 23:44:15 | dry run of real-core with stand-ins | `check.sh . scripted real-core` → logs/07-check-scripted-real-core.txt | route passes; only the fake-record checks fail (stand-ins do not touch fakes), as agents.md allows |
| 23:44:15 | real agent run started (background) | `check.sh . claude real-core` → logs/08-check-claude-real-core.txt | … |
| 23:44:44 | FRICTION: outside.md "a check after an effect fails at once" vs agents.md "a wrong value goes back with a reason when another try can do better" + "each loop with no person reaches its bound on a path": the skill does not say which wins for a state whose work *is* the effect (Work opens the PR, Land merges) | — | I made every effectful state's check fail at once (`failed`), and gave send-back loops (with bound paths) only to read-only states: Collect, Prepare, Review, Judge |
| 23:44:44 | FRICTION: a stand-in reading an input the chart does not declare gets `undefined` silently (Judge had no `repo` input; its verdict said "undefined release"); `validate` does not look at stand-ins and the skill does not warn | — | found by check.sh #1; added `repo` to Judge's inputs |
| 23:44:44 | FRICTION: agents.md "re-visited, it answers by the reason or round" — Review's pass number is neither (a reverify comes in through Work, so Review sees no reason); the skill is silent on how a stand-in tells pass 2 of the same subject from the first pass of the next item | — | stand-ins read verdict.md's first line (`Verdict: <subject> @ <sha>`): same subject = a later pass |
| 23:44:44 | FRICTION: agents.md says to clear an agent reviewer's outputs when new work goes to it (`assign: { verdict: undefined }`) and that an agent state's trigger keeps its counters undeclared (A2); silent on whether an agent state's trigger may assign *another* state's declared outputs (Work clearing Review's findings) | — | did it; validate accepted it |
| 23:44:44 | FRICTION: the source links LANE-BRIEF.md and REVIEWER-BRIEF.md; agents.md says a linked document a step works from is a start parameter with a short fake, but these are the subagents' prompts themselves | — | treated them as the Work/Review prompts (MAPPING "moved"), listed in RESULT.md |
| 23:44:44 | FRICTION: children.md's `Job` type lists `pending, done, failed`; a held lane is a domain end, not a job status, and the skill does not say a child's own "blocked" end should be one exit event plus shared data | — | Lane has one exit `laneOver`; the hold, release and stop are in shared lanes/<key>.json, read by Sort |
| 23:44:44 | FRICTION: rule 4 + chart.md ("failed says only that the work failed") vs outside.md ("after a partial effect the end says what the system already holds"): an effectful agent failing its check after posting ends on a bare `failed` with no record of what it posted | — | the failing check's `facts.reason` names what is wrong; the host's log is the record; listed in RESULT.md |
| 23:48:00 | real agent run #1 | `check.sh . claude real-core` → logs/08-check-claude-real-core.txt | PASS real-core (handedOff); 11 agent jobs by claude; not run by a real agent: Hold |
| 23:48:00 | read the real run's files and the fake's log against MAPPING outcomes | cat, jq | fix merged (git log), issue closed, record posted, #12 filed, version PR #14 merged, npm 1.3.1, Progress comment on meta#2. Found: (1) the fake repo lacked the publish.yml PUBLISHING.md names (reviewer flagged it: fake mechanics leaking); (2) the version PR's out-of-scope findings were filed by nobody (Publish does not file): a gap in the chart; (3) the lane opened a stray PR #13 (head main) and commented it was a mistake |
| 23:49:07 | fixes: publish.yml added to the fake repo; fake gh refuses a PR with no commits ahead (as GitHub does); Publish now files the version PR's out-of-scope findings (description, outcome, prompt, trigger checks release.filed, Report merges it, stand-in returns it, acme/app version PR gets an out-of-scope finding, main path checks acme/app#200) | edit | — |
| 23:49:07 | validate #4 | → logs/09-validate.txt | valid: Followup, Lane |
| 23:49:07 | check.sh #4 (all scripted) | → logs/10-check.txt | 11/11 PASS, no AMBIGUOUS |
| 23:49:07 | real agent run #2 started (code it went through changed) | `check.sh . claude real-core` → logs/11-check-claude-real-core.txt | … |
| 23:53:27 | real agent run #2 | `check.sh . claude real-core` → logs/11-check-claude-real-core.txt | PASS real-core (handedOff); 11 agent jobs by claude; Publish filed #14–#16; not run by a real agent: Hold |
| 23:53:27 | FRICTION: an agent ran `gh issue create`/`close` without `-R`; its run folder sits inside this repository's git checkout, so the fake took the repository from `git remote` (statewalker/statewalker-fsm) — a real `gh` would have written to the real repository. The skill says the agent works in an empty folder (agents.md) and is silent that the folder is inside the caller's checkout | — | fake only recorded it; listed in RESULT.md; not fixed (engine) |
| 23:53:27 | FRICTION: agents.md estimates "about five minutes per agent state" for a real run; 11 agent jobs took ~3–4 minutes in all here, so CHECK_LIMIT's default (600 + 300 per prompt = 3600 s) was far above need | — | none needed |
| 23:53:27 | updated MAPPING.md (row 20, Goals) and wrote RESULT.md | Write | — |

## Totals

- validate attempts: 4 standalone (01, 02, 03, 09), plus the one inside each check.sh run
- check.sh attempts: 7 (4 over all scripted paths: 6/11, 9/11, 11/11, 11/11; 1 scripted dry run of real-core; 2 real-agent runs of real-core, both PASS)
- paths: 11 scripted, all PASS, no AMBIGUOUS; 1 real-agent path PASS (handedOff)
- wall time: 23:25:48 → 23:53:27 (~27 min)
